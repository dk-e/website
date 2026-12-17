import type { Metadata } from "next";
import BackLink from "../../components/back-link";
import BlogLine from "../../components/blog-line";
import { experiments } from "../../lib/experiments";
import { formatDate, getBlogPosts, readingTime } from "../../lib/blog";

export const metadata: Metadata = {
  title: "Blog",
  description: "Writing on security, the web, and related work.",
};

export default async function BlogPage() {
  const posts = await getBlogPosts();

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <BackLink href="/" />
        <h1 className="page-title">Blog</h1>
      </section>

      <BlogLine
        experiments={experiments}
        posts={posts.map(({ slug, content, metadata: { title, description, date } }) => ({
          slug,
          title,
          description,
          published: date,
          date: formatDate(date),
          minutes: readingTime(content),
        }))}
      />
    </div>
  );
}
