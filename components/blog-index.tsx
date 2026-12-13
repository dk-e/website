"use client";

import { Eye } from "lucide-react";
import Link from "next/link";
import useSWR from "swr";

export type IndexPost = { slug: string; title: string; date: string; year: number };

const fetcher = (url: string) =>
  fetch(url).then((r) => r.json() as Promise<{ views: Record<string, number> | null }>);

const compact = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });

function ViewCount({ views }: { views: number | undefined }) {
  if (views === undefined) return null;
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 text-xs tabular-nums text-zinc-600 motion-safe:animate-[home-fade_240ms_ease-out]"
      title={`${views.toLocaleString("en-GB")} ${views === 1 ? "view" : "views"}`}
    >
      <Eye aria-hidden="true" className="size-3" />
      <span className="sr-only">Views:</span>
      {compact.format(views)}
    </span>
  );
}

function Row({ post, views }: { post: IndexPost; views: number | undefined }) {
  return (
    <Link href={`/blog/${post.slug}`} className="block">
      <div className="index-row">
        <p className="index-title">{post.title}</p>
        <span className="index-leader" aria-hidden="true" />
        <ViewCount views={views} />
        <p className="shrink-0 text-xs tabular-nums text-zinc-500">{post.date}</p>
      </div>
    </Link>
  );
}

// The list on /blog: the most read posts, then every post by year, with view counts.
export default function BlogIndex({ posts }: { posts: IndexPost[] }) {
  const { data } = useSWR("/api/views", fetcher, { revalidateOnFocus: false });
  const views = data?.views ?? undefined;
  const years = Map.groupBy(posts, (post) => post.year);

  // With only a few posts the top three would be the whole list again.
  const showMostRead = posts.length > 3 && data?.views !== null;
  const mostRead = views
    ? [...posts].sort((a, b) => (views[b.slug] ?? 0) - (views[a.slug] ?? 0)).slice(0, 3)
    : [];

  return (
    <div className="space-y-10">

      {showMostRead && (
        <section aria-label="Most read" className="grid grid-cols-[4rem_minmax(0,1fr)] items-baseline">
          <h2 className="text-sm font-medium tracking-[0.04em] text-zinc-500">Top</h2>
          <div>
            {views
              ? mostRead.map((post) => <Row key={post.slug} post={post} views={views[post.slug]} />)
              : [0, 1, 2].map((i) => (
                  <div key={i} className="index-row" aria-hidden="true">
                    <span className="my-1.5 h-2.5 w-2/5 rounded-full bg-zinc-800 motion-safe:animate-pulse" />
                  </div>
                ))}
          </div>
        </section>
      )}

      <div className="space-y-7">
        {[...years].map(([year, yearPosts]) => (
          <section key={year} aria-label={String(year)} className="grid grid-cols-[4rem_minmax(0,1fr)] items-baseline">
            <h2 className="text-sm font-medium tabular-nums tracking-[0.04em] text-zinc-500">{year}</h2>
            <div>
              {yearPosts.map((post) => (
                <Row key={post.slug} post={post} views={views?.[post.slug]} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
