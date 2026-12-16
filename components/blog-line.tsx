"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState, ViewTransition } from "react";
import useSWR from "swr";
import PostScene, { hasScene } from "./post-scene";
import { TramFront } from "./tram";

export type LinePost = {
  slug: string;
  title: string;
  description: string;
  published: string;
  date: string;
  minutes: number;
};

const fetcher = (url: string) =>
  fetch(url).then((r) => r.json() as Promise<{ views: Record<string, number> | null }>);

const compact = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });

function monthsBetween(from: Date, to: Date) {
  return (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth();
}

/**
 * The posts as stops on a tram line, newest first. The tram runs to whichever one is
 * hovered or focused; on touch screens it follows the scroll down the line.
 */
export default function BlogLine({ posts }: { posts: LinePost[] }) {
  const [active, setActive] = useState(0);
  const line = useRef<HTMLUListElement>(null);
  const tram = useRef<HTMLSpanElement>(null);
  const { data } = useSWR("/api/views", fetcher, { revalidateOnFocus: false });
  const views = data?.views;

  // With only a few posts, being the most read doesn't say much.
  const mostRead =
    views && posts.length > 3
      ? posts.reduce((top, post) => ((views[post.slug] ?? 0) > (views[top.slug] ?? 0) ? post : top)).slug
      : null;

  useEffect(() => {
    const list = line.current;
    if (!list) return;
    const park = () => {
      const dot = list.querySelectorAll("[data-stop]")[active]?.getBoundingClientRect();
      if (!dot || !tram.current) return;
      tram.current.style.translate = `0 ${dot.top + dot.height / 2 - list.getBoundingClientRect().top}px`;
      tram.current.dataset.running = "";
    };
    park();
    const observer = new ResizeObserver(park);
    observer.observe(list);
    return () => observer.disconnect();
  }, [active]);

  useEffect(() => {
    if (!window.matchMedia("(hover: none)").matches) return;
    const follow = () => {
      const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
      const max = scrollHeight - clientHeight;
      if (max <= 0) return;
      // Sweeps from the top of the window to the bottom, so the first and last stops can both be reached.
      const target = (scrollTop / max) * clientHeight;
      const distances = [...line.current!.querySelectorAll("[data-stop]")].map((dot) =>
        Math.abs(dot.getBoundingClientRect().top - target),
      );
      setActive(distances.indexOf(Math.min(...distances)));
    };
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, []);

  return (
    <div className="relative">
      <span ref={tram} aria-hidden="true" className="line-tram">
        <TramFront className="h-7" />
      </span>
      <ul ref={line} className="blog-line">
        {posts.map((post, i) => {
          const newer = posts[i - 1];
          const gap = newer ? monthsBetween(new Date(post.published), new Date(newer.published)) : 0;
          const count = views?.[post.slug];
          return (
            <Fragment key={post.slug}>
              {gap > 1 && <li className="line-gap">{gap} months earlier</li>}
              <li className="line-stop" data-active={i === active || undefined}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="group"
                  onPointerEnter={(event) => event.pointerType === "mouse" && setActive(i)}
                  onFocus={() => setActive(i)}
                >
                  <span className="line-dot" data-stop aria-hidden="true" />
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
                      {post.slug === mostRead && <span className="text-accent">Most read</span>}
                    </span>
                  </span>
                  {hasScene(post.slug) && (
                    <ViewTransition name={`scene-${post.slug}`} share="scene-morph" default="none">
                      <span className="line-scene">
                        <PostScene slug={post.slug} playing={i === active} />
                      </span>
                    </ViewTransition>
                  )}
                </Link>
              </li>
            </Fragment>
          );
        })}
      </ul>
    </div>
  );
}
