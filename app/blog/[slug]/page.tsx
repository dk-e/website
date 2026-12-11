import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BackLink from "../../../components/back-link";
import PostMeta from "../../../components/post-meta";
import ReadingProgress from "../../../components/reading-progress";
import { getBlogPost, getBlogPosts } from "../../../lib/blog";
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
  };
}

export default async function Post({ params }: Props) {
  const post = await getBlogPost((await params).slug);
  if (!post) notFound();
  const { title, description, date } = post.metadata;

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

      <article className="prose prose-zinc max-w-none dark:prose-invert">
        <MDX source={post.content} />
      </article>
    </div>
  );
}
