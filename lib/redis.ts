// Minimal Upstash REST client, shared by presence and the travel store.

export function redisConfigured() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

export async function redis(command: (string | number)[]): Promise<unknown> {
  if (!redisConfigured()) throw new Error("Redis is not configured.");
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
