import { Children, createElement, isValidElement } from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import {
  Info,
  Lightbulb,
  MessageSquareWarning,
  OctagonAlert,
  TriangleAlert,
} from "lucide-react";
import { MDXRemote } from "next-mdx-remote/rsc";
import Link from "next/link";
import remarkGfm from "remark-gfm";
import { codeToHtml } from "shiki";
import CopyButton from "../../../components/copy-button";
import ExpandableCode from "../../../components/expandable-code";
import HyperKey from "../../../components/hyper-key";
import ZoomImage from "../../../components/zoom-image";
import { plainText, slugify } from "../../../lib/blog";
import rehypePost, { CALLOUTS, type CalloutKind } from "../../../lib/rehype";

function Anchor({ href = "", ...props }: ComponentProps<"a">) {
  if (href.startsWith("/"))
    return (
      <Link href={href} className="link-underline">
        {props.children}
      </Link>
    );
  if (href.startsWith("#"))
    return <a href={href} className="link-underline" {...props} />;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="link-underline"
      {...props}
    />
  );
}

// Code blocks longer than this start folded.
const FOLD_LINES = 25;

type CodeProps = {
  className?: string;
  children?: ReactNode;
  "data-title"?: string;
};

// A code block in a frame: its filename (or language) and a copy button above, Shiki below.
async function Pre({ children, ...props }: ComponentProps<"pre">) {
  const code = Children.toArray(children).find(
    (child): child is ReactElement<CodeProps> =>
      isValidElement(child) && child.type === "code",
  );
  if (!code) return <pre {...props}>{children}</pre>;

  const source = String(code.props.children).replace(/\n$/, "");
  const lang = code.props.className?.match(/language-(\S+)/)?.[1];
  const title = code.props["data-title"];

  const themes = { light: "catppuccin-frappe", dark: "catppuccin-mocha" };
  // A language Shiki doesn't know is shown plain rather than failing the page.
  const html = await codeToHtml(source, { lang: lang ?? "text", themes }).catch(
    () => codeToHtml(source, { lang: "text", themes }),
  );

  const highlighted = <div dangerouslySetInnerHTML={{ __html: html }} />;
  const lines = source.split("\n").length;

  return (
    <figure className="code-block">
      <figcaption>
        <span
          className={
            title
              ? "font-mono normal-case tracking-normal text-zinc-400"
              : undefined
          }
        >
          {title ?? lang ?? "text"}
        </span>
        <CopyButton code={source} />
      </figcaption>
      {lines > FOLD_LINES ? (
        <ExpandableCode lines={lines}>{highlighted}</ExpandableCode>
      ) : (
        highlighted
      )}
    </figure>
  );
}

const calloutStyle: Record<
  CalloutKind,
  { label: string; icon: typeof Info; tone: string }
> = {
  note: {
    label: "Note",
    icon: Info,
    tone: "text-sky-300 border-sky-400/40 bg-sky-400/[0.06]",
  },
  tip: {
    label: "Tip",
    icon: Lightbulb,
    tone: "text-emerald-300 border-emerald-400/40 bg-emerald-400/[0.06]",
  },
  important: {
    label: "Important",
    icon: MessageSquareWarning,
    tone: "text-accent border-accent/40 bg-accent/[0.06]",
  },
  warning: {
    label: "Warning",
    icon: TriangleAlert,
    tone: "text-amber-300 border-amber-400/40 bg-amber-400/[0.06]",
  },
  caution: {
    label: "Caution",
    icon: OctagonAlert,
    tone: "text-rose-300 border-rose-400/40 bg-rose-400/[0.06]",
  },
};

// A callout box. In a post, write a GitHub-style alert:
//   > [!TIP]
//   > Text of the tip.
// or use <Callout type="warning" title="Optional title">…</Callout> directly.
export function Callout({
  type = "note",
  title,
  children,
}: {
  type?: CalloutKind;
  title?: string;
  children?: ReactNode;
}) {
  const {
    label,
    icon: Icon,
    tone,
  } = calloutStyle[CALLOUTS.includes(type) ? type : "note"];
  return (
    <aside className={`callout not-italic ${tone}`}>
      <p className="callout-title">
        <Icon aria-hidden="true" className="size-4" />
        {title ?? label}
      </p>
      <div className="callout-body">{children}</div>
    </aside>
  );
}

function Blockquote({
  children,
  ...props
}: ComponentProps<"blockquote"> & { "data-callout"?: CalloutKind }) {
  const kind = props["data-callout"];
  if (kind) return <Callout type={kind}>{children}</Callout>;
  return <blockquote {...props}>{children}</blockquote>;
}

// The text of a heading, through any inline code, links or emphasis inside it.
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node))
    return textOf(node.props.children);
  return "";
}

function heading(level: number) {
  function Heading({ children, id, ...props }: ComponentProps<"h1">) {
    // Headings that come with an id (the footnotes' label) are left as they are.
    if (id) return createElement(`h${level}`, { id, ...props }, children);
    const slug = slugify(plainText(textOf(children)));
    return createElement(
      `h${level}`,
      { id: slug, ...props },
      <a href={`#${slug}`} className="anchor">
        {children}
      </a>,
    );
  }
  Heading.displayName = `H${level}`;
  return Heading;
}

const components = {
  a: Anchor,
  img: ZoomImage,
  pre: Pre,
  blockquote: Blockquote,
  Callout,
  HyperKey,
  h1: heading(1),
  h2: heading(2),
  h3: heading(3),
  h4: heading(4),
};

export function MDX({ source }: { source: string }) {
  return (
    <MDXRemote
      source={source}
      components={components}
      options={{
        mdxOptions: { remarkPlugins: [remarkGfm], rehypePlugins: [rehypePost] },
      }}
    />
  );
}
