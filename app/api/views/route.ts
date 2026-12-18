import { getBlogPosts } from "../../../lib/blog";
import { cdnCache } from "../../../lib/cache";
import { redis } from "../../../lib/redis";

// Every post's view count at once, for the list on /blog: { [slug]: views }.
export async function GET() {
  const [posts, all] = await Promise.all([
    getBlogPosts(),
    redis(["HGETALL", "views"]).catch(() => null),
  ]);
  if (all === null)
    return Response.json(
      { views: null },
      { headers: { "Cache-Control": "no-store" } },
    );

  // Bun's client gives an object; Upstash's REST API a flat [field, value, …] list.
  const stored = new Map<string, number>();
  if (Array.isArray(all)) {
    for (let i = 0; i < all.length; i += 2)
      stored.set(String(all[i]), Number(all[i + 1]));
  } else if (all && typeof all === "object") {
    for (const [slug, count] of Object.entries(all))
      stored.set(slug, Number(count));
  }

  const views = Object.fromEntries(
    posts.map(({ slug }) => [slug, stored.get(slug) ?? 0]),
  );
  return Response.json({ views }, { headers: cdnCache(60_000) });
}
