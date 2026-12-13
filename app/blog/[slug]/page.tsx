import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BackLink from "../../../components/back-link";
import PostMeta from "../../../components/post-meta";
import PostNav from "../../../components/post-nav";
import ReadingProgress from "../../../components/reading-progress";
import Toc from "../../../components/toc";
import { getAdjacentPosts, getBlogPost, getBlogPosts, getHeadings } from "../../../lib/blog";
import { MDX } from "./mdx";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getBlogPosts()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getBlogPost((await params).slug);
  if (!post) return {};
  const { title, description, date } = post.metadata;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: new Date(date).toISOString(),
      url: `/blog/${post.slug}`,
    },
    // The card with the big preview image (opengraph-image.tsx) when shared on X.
    twitter: { card: "summary_large_image", title, description, creator: "@lootings" },
  };
}

export default async function Post({ params }: Props) {
  const post = await getBlogPost((await params).slug);
  if (!post) notFound();
  const { title, description, date } = post.metadata;
  const { older, newer } = await getAdjacentPosts(post.slug);

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: title,
            datePublished: date,
            description,
            url: `https://dann.my/blog/${post.slug}`,
            author: { "@type": "Person", name: "Dan Keenan" },
          }),
        }}
      />

      <ReadingProgress />

      <BackLink href="/blog" />

      <section className="space-y-3">
        <h1 className="page-title">
          {title}
        </h1>
        <PostMeta slug={post.slug} date={date} content={post.content} month="long" count />
      </section>

      <div className="relative space-y-8">
        <Toc headings={getHeadings(post.content)} />
        <article className="prose prose-zinc max-w-none dark:prose-invert">
          <MDX source={post.content} />
        </article>
      </div>

      <footer className="border-t border-zinc-800/80 pt-8">
        <PostNav older={older} newer={newer} />
      </footer>
    </div>
  );
}
