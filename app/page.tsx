import type React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatDate, getBlogPosts } from "../lib/blog";
import { age } from "../lib/constants";
import Crumpet from "../components/crumpet";
import Manchester from "../components/manchester";
import ManchesterSky from "../components/sky/manchester-sky";
import Music from "../components/music";
import Presence from "../components/presence";
import Travel from "../components/travel";
import { preload } from "react-dom";

// crossOrigin must match fetch() defaults so SWR reuses the preload.
const LIVE_STATUS = ["/api/location", "/api/presence", "/api/spotify"];

export default async function Home() {
  for (const href of LIVE_STATUS)
    preload(href, { as: "fetch", crossOrigin: "anonymous" });
  const posts = (await getBlogPosts()).slice(0, 4);

  return (
    <div className="relative isolate mx-auto w-full max-w-[37rem] [&+footer]:mx-auto [&+footer]:w-full [&+footer]:max-w-[37rem] [&+footer]:pt-12">
      <ManchesterSky />
      <header className="home-reveal mt-6 sm:mt-9">
        <h1 className="text-[1.375rem] font-semibold tracking-tight">
          {/* hover, focus or tap and "Dan" spells itself out as "Daniel" */}
          <span
            className="group/name cursor-default outline-none"
            tabIndex={0}
            aria-label="Dan Keenan"
          >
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
      </header>

      <div className="home-reveal mt-3 leading-relaxed text-zinc-300 sm:leading-[1.65] [--home-delay:80ms]">
        <p className="max-sm:text-pretty">
          <span className="sm:mb-2 sm:block sm:text-balance">
            I’m a {age} year old cyber security student &amp; developer based in{" "}
            <Manchester />.
          </span>{" "}
          I’m usually building something at <Crumpet />.{" "}
          <span className="sm:inline-block">
            Some of it makes&nbsp;it&nbsp;
            <Link
              href="/projects"
              aria-label="online projects"
              className="underline decoration-zinc-600 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent focus-visible:text-accent focus-visible:decoration-accent"
            >
              online
            </Link>
            .
          </span>
        </p>
        <div className="mt-5 grid gap-1.5 leading-5 motion-safe:[&_p]:animate-[home-fade_240ms_ease-out]">
          <Presence />
          <Music />
        </div>
      </div>

      <section className="mt-10 sm:mt-12">
        <h2 className="home-reveal mb-2 text-xs font-medium tracking-wide text-[#929292] uppercase [--home-delay:160ms]">
          <Link
            href="/blog"
            className="group -my-2 inline-flex items-center gap-1 py-2 transition-colors hover:text-accent focus-visible:text-accent"
          >
            Blog
            <ArrowUpRight
              aria-hidden
              className="size-3 opacity-75 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
            />
          </Link>
        </h2>
        <ul>
          {posts.map((post, i) => (
            <li
              key={post.slug}
              className="home-reveal"
              style={
                { "--home-delay": `${200 + i * 40}ms` } as React.CSSProperties
              }
            >
              <Link
                href={`/blog/${post.slug}`}
                className="flex items-baseline justify-between gap-4 py-2 text-zinc-200 transition-colors hover:text-accent focus-visible:text-accent"
              >
                {post.metadata.title}
                <span className="shrink-0 text-xs tabular-nums text-zinc-500">
                  {formatDate(post.metadata.date)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Travel />
    </div>
  );
}
