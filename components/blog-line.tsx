"use client";

import Link from "next/link";
import { useEffect, useRef, useState, ViewTransition } from "react";
import useSWR from "swr";
import PostScene, { hasScene } from "./post-scene";

export type LinePost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  minutes: number;
};

const fetcher = (url: string) =>
  fetch(url).then(
    (r) => r.json() as Promise<{ views: Record<string, number> | null }>,
  );

const compact = new Intl.NumberFormat("en-GB", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export default function BlogLine({ posts }: { posts: LinePost[] }) {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const { data } = useSWR("/api/views", fetcher, { revalidateOnFocus: false });
  const views = data?.views;

  // With only a few posts, being the most read doesn't say much.
  const mostRead =
    views && posts.length > 3
      ? posts.reduce((top, post) =>
          (views[post.slug] ?? 0) > (views[top.slug] ?? 0) ? post : top,
        ).slug
      : null;

  useEffect(() => {
    if (!window.matchMedia("(hover: none)").matches) return;
    const follow = () => {
      const { scrollTop, scrollHeight, clientHeight } =
        document.documentElement;
      const max = scrollHeight - clientHeight;
      if (max <= 0) return;
      // Sweeps from the top of the window to the bottom, so the first and last posts can both be reached.
      const target = (scrollTop / max) * clientHeight;
      const distances = [...list.current!.querySelectorAll("a")].map((link) =>
        Math.abs(link.getBoundingClientRect().top - target),
      );
      setActive(distances.indexOf(Math.min(...distances)));
    };
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, []);

  return (
    <ul ref={list}>
      {posts.map((post, i) => {
        const count = views?.[post.slug];
        return (
          <li key={post.slug} data-active={i === active || undefined}>
            <Link
              href={`/blog/${post.slug}`}
              className="group flex items-start gap-3.5 py-5 min-[481px]:min-h-33 min-[481px]:gap-5"
              onPointerEnter={(event) =>
                event.pointerType === "mouse" && setActive(i)
              }
              onFocus={() => setActive(i)}
            >
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-zinc-900 transition-colors group-hover:text-accent group-focus-visible:text-accent dark:text-zinc-50">
                  {post.title}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {post.description}
                </span>
                <span className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs tabular-nums text-zinc-500">
                  <span>{post.date}</span>
                  <span>{post.minutes} min read</span>
                  {count !== undefined && (
                    <span className="motion-safe:animate-[home-fade_240ms_ease-out]">
                      {compact.format(count)} {count === 1 ? "view" : "views"}
                    </span>
                  )}
                  {post.slug === mostRead && (
                    <span className="text-accent">Most read</span>
                  )}
                </span>
              </span>
              {hasScene(post.slug) && (
                <ViewTransition
                  name={`scene-${post.slug}`}
                  share="scene-morph"
                  default="none"
                >
                  <span className="line-scene">
                    <PostScene slug={post.slug} playing={i === active} />
                  </span>
                </ViewTransition>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
