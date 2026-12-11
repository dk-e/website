
type Post = {
  slug: string;
  content: string;
  metadata: { title: string; description: string; date: string };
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

  return {
    slug: file.slice(0, -".mdx".length),
    content: raw.slice(match[0].length).trim(),
    metadata: metadata as Post["metadata"],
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

export function formatDate(date: string, month: "short" | "long" = "short") {
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month, year: "numeric" });
}

// Minutes to read at about 200 words a minute, counting code blocks as words too.
export function readingTime(content: string) {
  const words = content.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
