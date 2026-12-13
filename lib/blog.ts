
export type Post = {
  slug: string;
  content: string;
  metadata: { title: string; description: string; date: string };
  // From a front matter line like `tags: linux, setup`.
  tags: string[];
};

const dir = `${process.cwd()}/posts`;

async function parse(file: string): Promise<Post> {
  const raw = await Bun.file(`${dir}/${file}`).text();
  const match = /^---\s*([\s\S]*?)\s*---/.exec(raw);
  if (!match?.[1]) throw new Error(`Missing front matter in posts/${file}`);

  const metadata: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const [key, ...rest] = line.split(": ");
    const value = rest.join(": ").trim().replace(/^['"](.*)['"]$/, "$1");
    if (key && value) metadata[key.trim()] = value;
  }

  const { tags = "", ...rest } = metadata;
  return {
    slug: file.slice(0, -".mdx".length),
    content: raw.slice(match[0].length).trim(),
    metadata: rest as Post["metadata"],
    tags: tags
      .replace(/^\[|\]$/g, "")
      .split(",")
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean),
  };
}

export async function getBlogPosts(): Promise<Post[]> {
  const files = await Array.fromAsync(new Bun.Glob("*.mdx").scan(dir));
  const posts = await Promise.all(files.map(parse));
  return posts.sort((a, b) => Date.parse(b.metadata.date) - Date.parse(a.metadata.date));
}

export async function getBlogPost(slug: string): Promise<Post | undefined> {
  return (await getBlogPosts()).find((post) => post.slug === slug);
}

// The posts either side of this one: `newer` above it on /blog, `older` below.
export async function getAdjacentPosts(slug: string) {
  const posts = await getBlogPosts();
  const i = posts.findIndex((post) => post.slug === slug);
  return { newer: i > 0 ? posts[i - 1] : undefined, older: i >= 0 ? posts[i + 1] : undefined };
}

// A heading's id: shared by the headings themselves and anything that links to them.
export const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/&/g, "-and-")
    .replace(/[^\w-]+/g, "")
    .replace(/-{2,}/g, "-");

// A heading's text without its inline markdown, as the rendered heading reads.
export const plainText = (markdown: string) =>
  markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_~]/g, "")
    .trim();

// The post's ## and ### headings, for the table of contents. Skips fenced code,
// where a line starting with # is a comment rather than a heading.
export function getHeadings(content: string) {
  const headings: { id: string; text: string; level: number }[] = [];
  let fence: string | null = null;
  for (const line of content.split("\n")) {
    const marker = /^\s*(```+|~~~+)/.exec(line)?.[1];
    if (marker && (!fence || marker.startsWith(fence))) fence = fence ? null : marker;
    if (fence) continue;
    const match = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!match) continue;
    const text = plainText(match[2]!);
    headings.push({ id: slugify(text), text, level: match[1]!.length });
  }
  return headings;
}

export function formatDate(date: string, month: "short" | "long" = "short") {
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month, year: "numeric" });
}

// Minutes to read at about 200 words a minute, counting code blocks as words too.
export function readingTime(content: string) {
  const words = content.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
