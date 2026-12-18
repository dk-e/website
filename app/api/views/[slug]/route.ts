import { getBlogPost } from "../../../../lib/blog";
import { redis } from "../../../../lib/redis";

// One Redis hash, post slug -> view count.
const KEY = "views";

async function respond(
  ctx: RouteContext<"/api/views/[slug]">,
  command: "HGET" | "HINCRBY",
) {
  const { slug } = await ctx.params;
  // Only count posts that exist, so the hash can't be filled with junk slugs.
  if (!(await getBlogPost(slug)))
    return Response.json({ views: null }, { status: 404 });

  const args =
    command === "HINCRBY" ? [command, KEY, slug, 1] : [command, KEY, slug];
  // A post nobody has opened yet has no field: that's 0. Only a Redis failure gives null.
  const views = await redis(args).then(
    (v) => Number(v ?? 0),
    () => null,
  );
  return Response.json({ views }, { headers: { "Cache-Control": "no-store" } });
}

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/views/[slug]">,
) {
  return respond(ctx, "HGET");
}

// Called once when a post is opened: counts the view and returns the new total.
export async function POST(
  _request: Request,
  ctx: RouteContext<"/api/views/[slug]">,
) {
  return respond(ctx, "HINCRBY");
}
