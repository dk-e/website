import { createHash } from "node:crypto";
import { getBlogPost } from "../../../../lib/blog";
import { redis } from "../../../../lib/redis";

// Each post's likes are a Redis set of hashed visitor IPs, so one visitor counts
// once, can take it back, and no address is stored. The count is the set's size.
const key = (slug: string) => `likes:${slug}`;

function visitor(request: Request, slug: string) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return createHash("sha256")
    .update(`${process.env.LIKES_SALT ?? "dann.my"}:${slug}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}

async function respond(request: Request, ctx: RouteContext<"/api/likes/[slug]">, change?: "SADD" | "SREM") {
  const { slug } = await ctx.params;
  // Only posts that exist, so Redis can't be filled with junk slugs.
  if (!(await getBlogPost(slug))) return Response.json({ likes: null, liked: false }, { status: 404 });

  const me = visitor(request, slug);
  try {
    if (change) await redis([change, key(slug), me]);
    const [likes, liked] = await Promise.all([redis(["SCARD", key(slug)]), redis(["SISMEMBER", key(slug), me])]);
    return Response.json(
      { likes: Number(likes ?? 0), liked: Number(liked) === 1 || liked === true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    // Redis is down or not configured: the button hides itself.
    return Response.json({ likes: null, liked: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function GET(request: Request, ctx: RouteContext<"/api/likes/[slug]">) {
  return respond(request, ctx);
}

export async function POST(request: Request, ctx: RouteContext<"/api/likes/[slug]">) {
  return respond(request, ctx, "SADD");
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/likes/[slug]">) {
  return respond(request, ctx, "SREM");
}
