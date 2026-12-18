import type { MetadataRoute } from "next";
import { getBlogPosts } from "../lib/blog";

const SITE = "https://dann.my";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getBlogPosts();
  const latest = posts[0] ? new Date(posts[0].metadata.date) : undefined;

  return [
    { url: SITE, changeFrequency: "weekly", priority: 1 },
    {
      url: `${SITE}/blog`,
      lastModified: latest,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...posts.map((post) => ({
      url: `${SITE}/blog/${post.slug}`,
      lastModified: new Date(post.metadata.date),
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];
}
