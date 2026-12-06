import { cdnCache } from "../../../lib/cache";
import { redis } from "../../../lib/redis";

const KEY = "presence";
const STALE_AFTER_MS = 5 * 60_000;
const RETAIN_SECONDS = 90 * 24 * 60 * 60;
const CACHE_MS = 30_000;
const OFFLINE = { status: "offline", app: null, lastSeen: null };

type Beat = { at: number; afk?: boolean; app?: string | null; off?: boolean };

let cached: { body: unknown; expiresAt: number } | null = null;

async function readPresence() {
  const raw = await redis(["GET", KEY]).catch(() => null);
  if (typeof raw !== "string") return OFFLINE;

  const beat = JSON.parse(raw) as Beat;
  if (beat.off || Date.now() - beat.at > STALE_AFTER_MS) return { ...OFFLINE, lastSeen: beat.at };
  return { status: beat.afk ? "idle" : "online", app: beat.afk ? null : (beat.app ?? null), lastSeen: null };
}

export async function GET() {
  if (!cached || Date.now() >= cached.expiresAt) {
    cached = { body: await readPresence().catch(() => OFFLINE), expiresAt: Date.now() + CACHE_MS };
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
    offline?: boolean;
  } | null;
  if (!beat) return Response.json({ ok: false }, { status: 400 });

  const body: Beat = beat.offline
    ? { at: Date.now(), off: true }
    : { at: Date.now(), afk: !!beat.afk, app: beat.app ?? null };
  await redis(["SET", KEY, JSON.stringify(body), "EX", RETAIN_SECONDS]).catch(() => null);
  cached = null;

  return Response.json({ ok: true });
}
