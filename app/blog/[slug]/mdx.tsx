import { Children, createElement, isValidElement } from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { MDXRemote } from "next-mdx-remote/rsc";
import { Link } from "next-view-transitions";
import { codeToHtml } from "shiki";

function Anchor({ href = "", ...props }: ComponentProps<"a">) {
  if (href.startsWith("/")) return <Link href={href} className="link-underline">{props.children}</Link>;
  if (href.startsWith("#")) return <a href={href} className="link-underline" {...props} />;
  return <a href={href} target="_blank" rel="noopener noreferrer" className="link-underline" {...props} />;
}

function Image(props: ComponentProps<"img">) {
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img className="rounded-lg" {...props} />;
}

async function Pre({ children, ...props }: ComponentProps<"pre">) {
  const code = Children.toArray(children).find(
    (child): child is ReactElement<{ className?: string; children?: ReactNode }> =>
      isValidElement(child) && child.type === "code",
  );
  const lang = code?.props.className?.match(/language-(\S+)/)?.[1];
  if (!code || !lang) return <pre {...props}>{children}</pre>;

  const html = await codeToHtml(String(code.props.children), {
    lang,
    themes: { light: "catppuccin-frappe", dark: "catppuccin-mocha" },
  });
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/&/g, "-and-")
    .replace(/[^\w-]+/g, "")
    .replace(/-{2,}/g, "-");

function heading(level: number) {
  function Heading({ children }: { children?: ReactNode }) {
    const id = slugify(Children.toArray(children).join(""));
    return createElement(`h${level}`, { id }, <a href={`#${id}`} className="anchor">{children}</a>);
  }
  Heading.displayName = `H${level}`;
  return Heading;
}

const components = {
  a: Anchor,
  img: Image,
  pre: Pre,
  h1: heading(1),
  h2: heading(2),
  h3: heading(3),
  h4: heading(4),
};

export function MDX({ source }: { source: string }) {
  return <MDXRemote source={source} components={components} />;
}
