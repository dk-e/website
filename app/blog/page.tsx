import type { Metadata } from "next";
import Link from "next/link";
import BackLink from "../../components/back-link";
import PostMeta from "../../components/post-meta";
import { formatDate, getBlogPosts } from "../../lib/blog";

export const metadata: Metadata = {
  title: "Blog",
  description: "Writing on security, the web, and related work.",
};

export default async function BlogPage() {
  const posts = await getBlogPosts();
  const latest = posts[0];

  // Newest year first; posts arrive sorted, so each year's list is too.
  const years = Map.groupBy(posts, (post) => new Date(post.metadata.date).getFullYear());

  return (
    <div className="space-y-10 [--rule:color-mix(in_srgb,currentColor_24%,transparent)]">
      <section className="space-y-4">
        <BackLink href="/" />
        <h1 className="page-title">Blog</h1>
      </section>

      {latest && (
        <Link
          href={`/blog/${latest.slug}`}
          className="group block rounded-xl border border-zinc-200 bg-white px-[1.375rem] py-5 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#0f0f11] dark:hover:border-zinc-700"
        >
          <p className="section-kicker dark:text-accent">Latest post</p>
          <h2 className="mt-2.5 text-[1.0625rem] font-semibold text-zinc-900 transition-colors group-hover:text-zinc-600 dark:text-zinc-50 dark:group-hover:text-accent">
            {latest.metadata.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {latest.metadata.description}
          </p>
          <div className="mt-3.5">
            <PostMeta slug={latest.slug} date={latest.metadata.date} content={latest.content} />
          </div>
        </Link>
      )}

      <div className="space-y-7">
        {[...years].map(([year, yearPosts]) => (
          <section key={year} aria-label={String(year)} className="grid grid-cols-[4rem_minmax(0,1fr)] items-baseline">
            <h2 className="text-sm font-medium tabular-nums tracking-[0.04em] text-zinc-500">{year}</h2>
            <div>
              {yearPosts.map((post) => (
                <Link key={post.slug} href={`/blog/${post.slug}`} className="block">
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
          </section>
        ))}
      </div>
    </div>
  );
}
