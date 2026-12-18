// A small rehype plugin for posts, written against plain hast so it needs no extra packages:
//
// - A code fence's meta string (```ts title="lib/blog.ts") becomes a `data-title` on
//   the <code>, which the code block shows as a filename.
// - A GitHub-style alert (a blockquote starting `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`,
//   `[!WARNING]` or `[!CAUTION]`) gets a `data-callout` naming its kind, with the
//   marker taken out, and is drawn as a callout box.

type Node = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
  data?: { meta?: string };
};

export const CALLOUTS = [
  "note",
  "tip",
  "important",
  "warning",
  "caution",
] as const;
export type CalloutKind = (typeof CALLOUTS)[number];

function codeTitle(code: Node) {
  const meta = code.data?.meta;
  if (!meta) return;
  const title = /(?:title|filename)=(?:"([^"]+)"|'([^']+)'|(\S+))/.exec(meta);
  const value = title?.[1] ?? title?.[2] ?? title?.[3];
  if (value) code.properties = { ...code.properties, dataTitle: value };
}

function callout(quote: Node) {
  const first = quote.children?.find((child) => child.type === "element");
  if (first?.tagName !== "p") return;
  const text = first.children?.[0];
  if (text?.type !== "text" || !text.value) return;

  const match = /^\s*\[!(\w+)\][^\S\n]*\n?/.exec(text.value);
  const kind = match?.[1]?.toLowerCase() as CalloutKind | undefined;
  if (!match || !kind || !CALLOUTS.includes(kind)) return;

  text.value = text.value.slice(match[0].length);
  // `> [!NOTE]` on a line of its own leaves an empty first paragraph: drop it.
  const rest = first.children!.filter(
    (child) => child.type !== "text" || child.value?.trim(),
  );
  if (!rest.length)
    quote.children = quote.children!.filter((child) => child !== first);
  quote.properties = { ...quote.properties, dataCallout: kind };
}

function walk(node: Node) {
  if (node.type === "element" && node.tagName === "pre") {
    const code = node.children?.find((child) => child.tagName === "code");
    if (code) codeTitle(code);
  }
  if (node.type === "element" && node.tagName === "blockquote") callout(node);
  node.children?.forEach(walk);
}

export default function rehypePost() {
  return (tree: Node) => walk(tree);
}
