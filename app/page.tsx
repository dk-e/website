import type React from "react";
import Link from "next/link";
import { formatDate, getBlogPosts } from "../lib/blog";
import { age } from "../lib/constants";
import Manchester from "../components/manchester";
import ManchesterSky from "../components/sky/manchester-sky";
import Music from "../components/music";
import { ArrowUpRight } from "lucide-react";
import Presence from "../components/presence";
import Travel from "../components/travel";
import { Suspense } from "react";
import { preload } from "react-dom";
import {
  AllRepositoriesLink,
  RepositoryList,
  RepositoryListPlaceholder,
} from "../components/repositories";

// crossOrigin must match fetch() defaults so SWR reuses the preload.
const LIVE_STATUS = ["/api/location", "/api/presence", "/api/spotify"];

export default async function Home() {
  for (const href of LIVE_STATUS)
    preload(href, { as: "fetch", crossOrigin: "anonymous" });
  const posts = (await getBlogPosts()).slice(0, 4);

  return (
    <div className="relative isolate [--muted:#54544e] [--rule:color-mix(in_srgb,currentColor_24%,transparent)] dark:[--muted:var(--color-zinc-400)] [&>section+section]:mt-[clamp(2.25rem,5vw,3.6rem)] [&>section+section]:scroll-mt-6">
      <ManchesterSky>
        <h1 className="page-title home-reveal">
          {/* hover, focus or tap and "Dan" spells itself out as "Daniel" */}
          <span className="group/name cursor-default outline-none" tabIndex={0} aria-label="Dan Keenan">
            Dan
            {["i", "e", "l"].map((letter, i) => (
              <span
                key={letter}
                className="inline-block max-w-0 overflow-hidden align-bottom opacity-0 transition-[max-width,opacity] duration-[160ms,120ms] ease-[ease] [transition-delay:calc((2_-_var(--i))*45ms)] group-hover/name:max-w-[.7em] group-hover/name:opacity-100 group-hover/name:[transition-delay:calc(var(--i)*55ms)] group-focus/name:max-w-[.7em] group-focus/name:opacity-100 group-focus/name:[transition-delay:calc(var(--i)*55ms)] motion-reduce:transition-none"
                aria-hidden="true"
                style={{ "--i": i } as React.CSSProperties}
              >
                {letter}
              </span>
            ))}{" "}
            Keenan
          </span>
        </h1>
      </ManchesterSky>
      <section>
        <div className="space-y-3">
          <p className="home-reveal [--home-delay:60ms] leading-[1.65] text-[#54544e] dark:text-zinc-100">
            I’m a {age} y/o cyber security student & developer based in <Manchester />.
          </p>
          <div className="grid gap-1.5 pt-2 motion-safe:[&_p]:animate-[home-fade_240ms_ease-out]">
            <div className="min-h-5">
              <Presence />
            </div>
            <div className="min-h-5">
              <Music />
            </div>
          </div>
        </div>
      </section>

      <section
        aria-label="Building"
        className="home-reveal space-y-4 [--home-delay:180ms]"
      >
        <h2 className="section-kicker">Building</h2>
        <Suspense fallback={<RepositoryListPlaceholder />}>
          <RepositoryList />
        </Suspense>
        <AllRepositoriesLink />
      </section>
      <section className="space-y-3 [--home-delay:270ms]">
        <h2 className="section-kicker home-reveal">Blog</h2>

        <div>
          {posts.map((post, i) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="home-reveal block"
              style={{ "--home-delay": `${315 + i * 45}ms` } as React.CSSProperties}
            >
              <div className="index-row">
                <p className="index-title">{post.metadata.title}</p>
                <span className="index-leader" aria-hidden="true" />
                <p className="shrink-0 text-xs tabular-nums text-zinc-500">
                  {formatDate(post.metadata.date)}
                </p>
              </div>
            </Link>
          ))}
        </div>

        <Link
          href="/blog"
          className="more-link home-reveal group [--home-delay:495ms]"
        >
          <span>All posts</span>
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </section>
      <Travel />
    </div>
  );
}
