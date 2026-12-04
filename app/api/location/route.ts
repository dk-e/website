import { z } from "zod";
import { redis } from "../../../lib/redis";

// An iOS Shortcut POSTs my phone's location here. The visitor-facing GET only
// ever sees the rounded copy stored below.

const KEY = "location";
const RETAIN_SECONDS = 365 * 24 * 60 * 60;
// Stop claiming "currently in" once the last update is this old.
const STALE_AFTER_MS = 30 * 24 * 60 * 60_000;
const CACHE_MS = 60_000;
// Coordinates are rounded to one decimal place before they are stored, so the
// site never holds anything finer than ~11 km north–south (~7 km east–west in
// the UK). Raising this reveals more than "which city".
const DECIMALS = 1;

const HIDDEN = { location: null };

export type Location = {
  city: string | null;
  country: string | null;
  latitude: number;
  longitude: number;
  at: number;
};

// Shortcuts can send numbers as text, and in some regions with a decimal comma.
const coordinate = (min: number, max: number) =>
  z
    .union([z.number(), z.string().transform((value) => Number(value.trim().replace(",", ".")))])
    .pipe(z.number().finite().min(min).max(max));

const place = z
  .string()
  .trim()
  .max(80)
  .transform((value) => value || null)
  .nullish();

const update = z.object({
  latitude: coordinate(-90, 90),
  longitude: coordinate(-180, 180),
  city: place,
  country: place,
});

const round = (value: number) => Number(value.toFixed(DECIMALS));

// Updates sent from near home are published as this place instead. Home itself
// is LOCATION_HOME ("lat,lng") in the environment, never in the repo.
const HOME_AS = { city: "Leeds", country: "United Kingdom", latitude: 53.8, longitude: -1.55 };
const HOME_RADIUS_KM = Number(process.env.LOCATION_HOME_RADIUS_KM) || 20;

function home() {
  const [latitude = NaN, longitude = NaN] = (process.env.LOCATION_HOME ?? "").split(",").map(Number);
  return Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
}

function distanceKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLng = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

let cached: { body: unknown; expiresAt: number } | null = null;

async function readLocation() {
  const raw = await redis(["GET", KEY]).catch(() => null);
  if (typeof raw !== "string") return HIDDEN;

  const location = JSON.parse(raw) as Location;
  if (Date.now() - location.at > STALE_AFTER_MS) return HIDDEN;
  return { location };
}

function authorised(request: Request) {
  const secret = process.env.LOCATION_SECRET;
  return Boolean(secret) && request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET() {
  if (!cached || Date.now() >= cached.expiresAt) {
    cached = { body: await readLocation().catch(() => HIDDEN), expiresAt: Date.now() + CACHE_MS };
  }
  return Response.json(cached.body);
}

export async function POST(request: Request) {
  if (!authorised(request)) return Response.json({ ok: false }, { status: 401 });

  const parsed = update.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { ok: false, error: "Send latitude, longitude, and optionally city and country." },
      { status: 400 },
    );
  }

  const { latitude, longitude, city, country } = parsed.data;
  const homeCentre = home();
  const location: Location =
    homeCentre && distanceKm(homeCentre, { latitude, longitude }) <= HOME_RADIUS_KM
      ? { ...HOME_AS, at: Date.now() }
      : {
          city: city ?? null,
          country: country ?? null,
          latitude: round(latitude),
          longitude: round(longitude),
          at: Date.now(),
        };

  try {
    await redis(["SET", KEY, JSON.stringify(location), "EX", RETAIN_SECONDS]);
  } catch {
    return Response.json({ ok: false, error: "Storage is unavailable." }, { status: 503 });
  }
  cached = null;

  return Response.json({ ok: true, location });
}

// Hides the location from the site until the next POST.
export async function DELETE(request: Request) {
  if (!authorised(request)) return Response.json({ ok: false }, { status: 401 });

  try {
    await redis(["DEL", KEY]);
  } catch {
    return Response.json({ ok: false, error: "Storage is unavailable." }, { status: 503 });
  }
  cached = null;

  return Response.json({ ok: true });
}
