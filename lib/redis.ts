import type { RedisClient } from "bun";

// Upstash's REST token is also the TCP password. REST is the non-Bun fallback.

export function redisConfigured() {
  return Boolean(
    process.env.REDIS_URL ||
      (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
  );
}

function tcpUrl() {
  if (process.env.REDIS_URL) return process.env.REDIS_URL;
  const { hostname } = new URL(process.env.UPSTASH_REDIS_REST_URL!);
  const token = encodeURIComponent(process.env.UPSTASH_REDIS_REST_TOKEN!);
  return `rediss://default:${token}@${hostname}:6379`;
}

let client: RedisClient | null = null;

function bunClient() {
  if (typeof Bun === "undefined") return null;
  client ??= new Bun.RedisClient(tcpUrl(), {
    connectionTimeout: 5_000,
    enableOfflineQueue: true,
  });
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

  const tcp = bunClient();
  if (!tcp) return viaRest(command);

  const [name, ...args] = command;
  try {
    return await Promise.race([
      tcp.send(String(name), args.map(String)),
      timeout(8000),
    ]);
  } catch {
    throw new Error("Redis is unavailable.");
  }
}
