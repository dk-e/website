import type { Metadata } from "next";
import Link from "next/link";
import BackLink from "../../components/back-link";
import { formatDate, getBlogPosts } from "../../lib/blog";

export const metadata: Metadata = {
  title: "Blog",
  description: "Writing on security, the web, and related work.",
};

export default async function BlogPage() {
  const posts = await getBlogPosts();

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <BackLink href="/" />
        <h1 className="page-title">
          Blog
        </h1>
      </section>

      <section className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {posts.map((post) => (
          <Link key={post.slug} href={`/blog/${post.slug}`} className="group block py-5 first:pt-0">
            <div className="flex flex-col gap-y-1.5">
              <p className="text-base text-zinc-900 transition-colors group-hover:text-zinc-600 dark:text-zinc-100 dark:group-hover:text-accent">
                {post.metadata.title}
              </p>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {post.metadata.description}
              </p>
              <p className="text-xs tabular-nums text-zinc-500">{formatDate(post.metadata.date)}</p>
            </div>
          </Link>
        ))}
      </section>
    </div>
  );
}
