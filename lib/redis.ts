import type { RedisClient } from "bun";

// Upstash's REST token is also the TCP password.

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

function tcpClient() {
  client ??= new Bun.RedisClient(tcpUrl(), {
    connectionTimeout: 5_000,
    enableOfflineQueue: true,
  });
  return client;
}

function timeout(ms: number) {
  return new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("Redis is unavailable.")), ms),
  );
}

export async function redis(command: (string | number)[]): Promise<unknown> {
  if (!redisConfigured()) throw new Error("Redis is not configured.");

  const [name, ...args] = command;
  try {
    return await Promise.race([
      tcpClient().send(String(name), args.map(String)),
      timeout(8000),
    ]);
  } catch {
    throw new Error("Redis is unavailable.");
  }
}
