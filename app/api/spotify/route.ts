import { cdnCache } from "../../../lib/cache";

const BASIC = new TextEncoder()
  .encode(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`,
  )
  .toBase64();

const NOT_PLAYING = { isPlaying: false };
const CACHE_MS = 5_000;

// Refreshing per request hit Spotify's rate limit.
let token: { value: string; expiresAt: number } | null = null;

async function getAccessToken() {
  if (token && Date.now() < token.expiresAt) return token.value;

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${BASIC}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: process.env.SPOTIFY_REFRESH_TOKEN!,
    }),
    cache: "no-store",
  });

  if (!res.ok) return null;

  const json = await res.json();
  if (!json.access_token) return null;

  token = {
    value: json.access_token,
    expiresAt: Date.now() + (json.expires_in - 60) * 1000,
  };
  return token.value;
}

let cached: { body: unknown; expiresAt: number } | null = null;

async function getNowPlaying() {
  const accessToken = await getAccessToken();
  if (!accessToken) return NOT_PLAYING;

  const res = await fetch(
    "https://api.spotify.com/v1/me/player/currently-playing?market=US",
    { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" },
  );

  if (res.status === 401) token = null;

  // 204 = nothing playing.
  if (!res.ok || res.status === 204) return NOT_PLAYING;

  const data = await res.json().catch(() => null);

  if (!data?.item) return NOT_PLAYING;

  const item = data.item;

  const artist = Array.isArray(item.artists)
    ? item.artists.map((a: { name: string }) => a.name).join(", ")
    : (item.show?.name ?? "");

  // Spotify lists covers largest first; the last one (64px) is plenty for a 16px thumbnail.
  const images: { url: string }[] =
    item.album?.images ?? item.images ?? item.show?.images ?? [];

  return {
    isPlaying: data.is_playing,
    albumArt: images.at(-1)?.url ?? null,
    title: item.name,
    artist,
    trackUrl: item.external_urls?.spotify ?? null,
  };
}

export async function GET() {
  if (cached && Date.now() < cached.expiresAt) {
    return Response.json(cached.body, { headers: cdnCache(CACHE_MS) });
  }

  try {
    const body = await getNowPlaying();
    cached = { body, expiresAt: Date.now() + CACHE_MS };
    return Response.json(body, { headers: cdnCache(CACHE_MS) });
  } catch {
    // No 500: SWR error retries would worsen rate limiting.
    return Response.json(NOT_PLAYING);
  }
}
