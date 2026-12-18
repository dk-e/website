import type { RedisClient } from "bun";

// Bun's TCP client is the fast path; Upstash's REST API is the fallback if
// TCP fails. Upstash's REST token is also the TCP password.

export function redisConfigured() {
  return Boolean(
    process.env.REDIS_URL ||
    (process.env.UPSTASH_REDIS_REST_URL &&
      process.env.UPSTASH_REDIS_REST_TOKEN),
  );
}

function tcpUrl() {
  if (process.env.REDIS_URL) return process.env.REDIS_URL;
  const { hostname } = new URL(process.env.UPSTASH_REDIS_REST_URL!);
  const token = encodeURIComponent(process.env.UPSTASH_REDIS_REST_TOKEN!);
  return `rediss://default:${token}@${hostname}:6379`;
}

const TCP_RETRY_MS = 60_000;

let client: Promise<RedisClient> | null = null;
// After a TCP failure, use REST until this time rather than wait on TCP again.
let tcpDownUntil = 0;

function restConfigured() {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN,
  );
}

// Bun's auto-reconnect would hold commands until the timeout when Redis is
// unreachable, so connect explicitly and make a fresh client after a drop.
function tcpClient() {
  if (!client) {
    const redis = new Bun.RedisClient(tcpUrl(), {
      connectionTimeout: 5_000,
      autoReconnect: false,
    });
    const connecting = redis.connect().then(() => redis);
    redis.onclose = () => {
      if (client === connecting) client = null;
    };
    client = connecting;
  }
  return client;
}

async function viaRest(command: (string | number)[]) {
  const response = await fetch(process.env.UPSTASH_REDIS_REST_URL!, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Redis is unavailable.");
  const body = await response.json();
  if (body.error) throw new Error("Redis rejected the request.");
  return body.result;
}

function timeout(ms: number) {
  return new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("Redis is unavailable.")), ms),
  );
}

export async function redis(command: (string | number)[]): Promise<unknown> {
  if (!redisConfigured()) throw new Error("Redis is not configured.");

  if (restConfigured() && Date.now() < tcpDownUntil) return viaRest(command);

  const [name, ...args] = command;
  try {
    return await Promise.race([
      tcpClient().then((tcp) => tcp.send(String(name), args.map(String))),
      timeout(8000),
    ]);
  } catch (error) {
    if (!restConfigured()) throw new Error("Redis is unavailable.");
    console.warn("Redis TCP failed; falling back to REST.", error);
    tcpDownUntil = Date.now() + TCP_RETRY_MS;
    client?.then(
      (tcp) => tcp.close(),
      () => {},
    );
    client = null;
    return viaRest(command);
  }
}
