import { cdnCache } from "../../../lib/cache";
import { redis } from "../../../lib/redis";

const KEY = "presence";
const DEFAULT_TTL = 300;
const MIN_TTL = 30;
const MAX_TTL = 3600;
const RETAIN_SECONDS = 90 * 24 * 60 * 60;
const CACHE_MS = 30_000;
const OFFLINE = { status: "offline", app: null, lastSeen: null, call: false };

type Beat = {
  at: number;
  ttl?: number;
  afk?: boolean;
  app?: string | null;
  call?: boolean;
  off?: boolean;
};

let cached: { body: unknown; expiresAt: number } | null = null;

async function readPresence() {
  const raw = await redis(["GET", KEY]).catch(() => null);
  if (typeof raw !== "string") return OFFLINE;

  const beat = JSON.parse(raw) as Beat;
  if (beat.off || Date.now() - beat.at > (beat.ttl ?? DEFAULT_TTL) * 1000)
    return { ...OFFLINE, lastSeen: beat.at };
  return {
    status: beat.afk ? "idle" : "online",
    app: beat.afk ? null : (beat.app ?? null),
    lastSeen: null,
    call: beat.call ?? false,
  };
}

export async function GET() {
  if (!cached || Date.now() >= cached.expiresAt) {
    cached = {
      body: await readPresence().catch(() => OFFLINE),
      expiresAt: Date.now() + CACHE_MS,
    };
  }
  return Response.json(cached.body, { headers: cdnCache(CACHE_MS) });
}

export async function POST(request: Request) {
  const secret = process.env.PRESENCE_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false }, { status: 401 });
  }

  const beat = (await request.json().catch(() => null)) as {
    afk?: boolean;
    app?: string | null;
    ttl?: number;
    call?: boolean;
    offline?: boolean;
  } | null;
  if (!beat) return Response.json({ ok: false }, { status: 400 });

  // The app knows when it'll next beat, so trust its TTL, within bounds.
  const ttl = Math.min(
    Math.max(Number(beat.ttl) || DEFAULT_TTL, MIN_TTL),
    MAX_TTL,
  );
  const body: Beat = beat.offline
    ? { at: Date.now(), off: true }
    : {
        at: Date.now(),
        ttl,
        afk: !!beat.afk,
        app: beat.app ?? null,
        call: beat.call === true,
      };
  await redis(["SET", KEY, JSON.stringify(body), "EX", RETAIN_SECONDS]).catch(
    () => null,
  );
  cached = null;

  return Response.json({ ok: true });
}
