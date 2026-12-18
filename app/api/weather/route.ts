import { cdnCache } from "../../../lib/cache";
import { FAIR_WEATHER, MANCHESTER, type Weather } from "../../../lib/sky";

const CACHE_MS = 15 * 60_000;
const SOURCE = new URL("https://api.open-meteo.com/v1/forecast");
SOURCE.search = new URLSearchParams({
  latitude: String(MANCHESTER.latitude),
  longitude: String(MANCHESTER.longitude),
  current: "cloud_cover,precipitation,weather_code",
}).toString();

let cached: { body: Weather; expiresAt: number } | null = null;

// WMO weather codes: what it's called, and how hard it's coming down.
function describe(code: number): {
  label: string;
  rain?: number;
  snow?: number;
  fog?: number;
} {
  if (code === 0) return { label: "Clear" };
  if (code === 1) return { label: "Mostly clear" };
  if (code === 2) return { label: "Partly cloudy" };
  if (code === 3) return { label: "Overcast" };
  if (code === 45 || code === 48) return { label: "Fog", fog: 1 };
  if (code >= 51 && code <= 57)
    return { label: "Drizzle", rain: code >= 55 ? 0.5 : 0.3 };
  if (code === 61 || code === 66) return { label: "Light rain", rain: 0.45 };
  if (code === 63) return { label: "Rain", rain: 0.7 };
  if (code === 65 || code === 67) return { label: "Heavy rain", rain: 1 };
  if (code >= 71 && code <= 77)
    return { label: "Snow", snow: code === 75 ? 1 : 0.6 };
  if (code === 80) return { label: "Showers", rain: 0.55 };
  if (code === 81 || code === 82) return { label: "Heavy showers", rain: 0.9 };
  if (code === 85 || code === 86) return { label: "Snow showers", snow: 0.7 };
  if (code >= 95) return { label: "Thunderstorms", rain: 1 };
  return { label: "" };
}

async function readWeather(): Promise<Weather> {
  const response = await fetch(SOURCE, { signal: AbortSignal.timeout(4000) });
  if (!response.ok) return FAIR_WEATHER;
  const { current } = (await response.json()) as {
    current?: {
      cloud_cover?: number;
      precipitation?: number;
      weather_code?: number;
    };
  };
  if (!current) return FAIR_WEATHER;

  const {
    label,
    rain = 0,
    snow = 0,
    fog = 0,
  } = describe(current.weather_code ?? -1);
  // Heavy precipitation reads heavier than its code alone.
  const boost = Math.min(1, (current.precipitation ?? 0) / 4);
  return {
    cloud: Math.min(1, Math.max(0, (current.cloud_cover ?? 35) / 100)),
    rain: rain && Math.min(1, rain + boost * 0.3),
    snow: snow && Math.min(1, snow + boost * 0.3),
    fog,
    label,
  };
}

export async function GET() {
  if (!cached || Date.now() >= cached.expiresAt) {
    const body = await readWeather().catch(() => FAIR_WEATHER);
    // Try again sooner when the forecast couldn't be read.
    cached = {
      body,
      expiresAt: Date.now() + (body === FAIR_WEATHER ? 60_000 : CACHE_MS),
    };
  }
  return Response.json(cached.body, { headers: cdnCache(CACHE_MS) });
}
