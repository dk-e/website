import { Link } from "next-view-transitions";
import { formatDate, getBlogPosts } from "../lib/blog";
import { age } from "../lib/constants";
import Manchester from "../components/manchester";
import Music from "../components/music";
import { ArrowUpRight } from "lucide-react";
import Presence from "../components/presence";
import CurrentLocation from "../components/location";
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

export default function Home() {
  for (const href of LIVE_STATUS) preload(href, { as: "fetch", crossOrigin: "anonymous" });
  const posts = getBlogPosts().slice(0, 4);

  return (
    <div className="homepage">
      <section className="relative isolate">
        <h1 className="home-reveal">Hi, I’m Dan.</h1>
        <div className="space-y-3">
          <p className="intro-copy home-reveal home-reveal-first-line">
            I’m a {age} y/o cyber security student @{" "}
            <a className="link-underline" href="https://www.mmu.ac.uk/">
              MMU
            </a>
            , based in <Manchester />.
          </p>
          <p className="intro-copy home-reveal home-reveal-second-line">
            I’m interested in how the internet works behind the scenes. Sometimes it’s cybercrime that
            catches my interest, sometimes it’s just a site that does something
            clever. Away from the computer, I love to travel.
          </p>
          <div className="home-live-status grid gap-1.5 pt-2">
            <CurrentLocation />
            <div className="min-h-5"><Presence /></div>
            {/* Last, so its reserved line is never a gap between the others. */}
            <div className="min-h-5"><Music /></div>
          </div>
        </div>
      </section>

      <section className="home-writing space-y-3">
        <h2 className="section-kicker home-reveal">Writing</h2>

        <div className="home-writing-list">
          {posts.map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}`} className="home-reveal block">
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
          className="home-reveal home-writing-more group inline-flex items-center gap-1 text-sm text-zinc-500 transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <span>All posts</span>
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </section>
      <section aria-label="Repositories" className="home-reveal home-repositories space-y-4">
        <h2 className="section-kicker">Repositories</h2>
        <Suspense fallback={<RepositoryListPlaceholder />}>
          <RepositoryList />
        </Suspense>
        <AllRepositoriesLink />
      </section>
      <Travel />
    </div>
  );
}
