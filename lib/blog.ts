import fs from "node:fs";
import path from "node:path";

export type Post = {
  slug: string;
  content: string;
  metadata: { title: string; description: string; date: string };
};

const dir = path.join(process.cwd(), "posts");

function parse(file: string): Post {
  const raw = fs.readFileSync(path.join(dir, file), "utf-8");
  const match = /^---\s*([\s\S]*?)\s*---/.exec(raw);
  if (!match?.[1]) throw new Error(`Missing front matter in posts/${file}`);

  const metadata: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const [key, ...rest] = line.split(": ");
    const value = rest.join(": ").trim().replace(/^['"](.*)['"]$/, "$1");
    if (key && value) metadata[key.trim()] = value;
  }

  return {
    slug: path.basename(file, ".mdx"),
    content: raw.slice(match[0].length).trim(),
    metadata: metadata as Post["metadata"],
  };
}

/** All posts, newest first. */
export function getBlogPosts(): Post[] {
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".mdx"))
    .map(parse)
    .sort((a, b) => Date.parse(b.metadata.date) - Date.parse(a.metadata.date));
}

export function getBlogPost(slug: string): Post | undefined {
  return getBlogPosts().find((post) => post.slug === slug);
}

export function formatDate(date: string, month: "short" | "long" = "short") {
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month, year: "numeric" });
}
