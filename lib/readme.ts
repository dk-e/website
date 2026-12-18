import { codeToHtml } from "shiki";
import { githubUsername, type Repository } from "./github";

// GitHub's highlight-source-* scopes, as Shiki names them (most already match).
const languageAliases: Record<string, string> = {
  shell: "bash",
  "shell-session": "bash",
  js: "javascript",
  ts: "typescript",
  tsx: "tsx",
  "json-with-comments": "jsonc",
  "dotnet-cs": "csharp",
  "c++": "cpp",
  "objc++": "cpp",
  python: "python",
  yaml: "yaml",
  toml: "toml",
  swift: "swift",
  go: "go",
};

const decode = (text: string) =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&");

async function highlight(code: string, scope: string | undefined) {
  const lang = scope ? (languageAliases[scope] ?? scope) : "text";
  const themes = {
    light: "catppuccin-frappe",
    dark: "catppuccin-mocha",
  } as const;
  try {
    return await codeToHtml(code, { lang, themes });
  } catch {
    return codeToHtml(code, { lang: "text", themes });
  }
}

/**
 * Takes the README HTML GitHub renders for a repository and makes it fit the site:
 * relative links and images point back at the repository, headings take the blog's
 * anchor style, and code blocks are highlighted with Shiki like posts are.
 */
export async function prepareReadme(html: string, repo: Repository) {
  const readmePath = /data-path="([^"]*)"/.exec(html)?.[1] ?? "README.md";
  const readmeDir = readmePath.includes("/")
    ? readmePath.slice(0, readmePath.lastIndexOf("/") + 1)
    : "";
  const branch = encodeURIComponent(repo.default_branch);
  const base = `${githubUsername}/${encodeURIComponent(repo.name)}`;
  const rawBase = `https://raw.githubusercontent.com/${base}/${branch}/${readmeDir}`;
  const blobBase = `https://github.com/${base}/blob/${branch}/${readmeDir}`;

  const resolve = (url: string, against: string) => {
    if (
      !url ||
      url.startsWith("#") ||
      /^[a-z][a-z\d+.-]*:/i.test(url) ||
      url.startsWith("//")
    )
      return url;
    try {
      return new URL(url, against).href;
    } catch {
      return url;
    }
  };

  // Headings: GitHub wraps each in a div with a separate permalink icon.
  html = html.replace(
    /<div class="markdown-heading"[^>]*>\s*<(h[1-6])[^>]*>([\s\S]*?)<\/\1>\s*<a id="user-content-([^"]+)"[^>]*>[\s\S]*?<\/a>\s*<\/div>/g,
    (_, tag: string, text: string, id: string) =>
      `<${tag} id="${id}"><a href="#${id}" class="anchor">${text}</a></${tag}>`,
  );

  // The page already shows the repository's name, so drop a first heading that repeats it.
  html = html.replace(
    /<h1 id="[^"]*"><a [^>]*>([\s\S]*?)<\/a><\/h1>/,
    (heading, text: string) =>
      text
        .replace(/<[^>]+>/g, "")
        .trim()
        .toLowerCase() === repo.name.toLowerCase()
        ? ""
        : heading,
  );

  // Footnotes and other in-page targets: GitHub prefixes ids and lets its own JS resolve "#x".
  html = html.replace(/\bid="user-content-/g, 'id="');

  // Code blocks: GitHub keeps the plain source in a copy-button attribute.
  const blocks: Promise<string>[] = [];
  html = html.replace(
    /<div class="highlight(?: highlight-source-([\w+.-]+))?[^"]*"[^>]*data-snippet-clipboard-copy-content="([^"]*)"[^>]*>\s*<pre[\s\S]*?<\/pre>\s*<\/div>/g,
    (_, scope: string | undefined, code: string) => {
      blocks.push(highlight(decode(code), scope));
      return `<!--code:${blocks.length - 1}-->`;
    },
  );
  // Plain blocks with no language: <div class="snippet-clipboard-content ..."><pre><code>…
  html = html.replace(
    /<div class="snippet-clipboard-content[^"]*"[^>]*>\s*<pre[^>]*><code>([\s\S]*?)<\/code><\/pre>\s*<\/div>/g,
    (_, code: string) => {
      blocks.push(highlight(decode(code), undefined));
      return `<!--code:${blocks.length - 1}-->`;
    },
  );
  const highlighted = await Promise.all(blocks);
  html = html.replace(
    /<!--code:(\d+)-->/g,
    (_, i: string) => highlighted[Number(i)]!,
  );

  // Relative images load from the repository's raw files, relative links open it on GitHub.
  html = html.replace(
    /(<(?:img|source)\b[^>]*?\s)(src|srcset)="([^"]*)"/g,
    (_, start: string, attr: string, url: string) =>
      `${start}${attr}="${resolve(url, rawBase)}"`,
  );
  html = html.replace(
    /<a\b([^>]*?)\shref="([^"]*)"([^>]*)>/g,
    (_, before: string, href: string, after: string) => {
      if (href.startsWith("#")) return `<a${before} href="${href}"${after}>`;
      // A link wrapping a relative image points at the same file.
      const resolved = resolve(
        href,
        /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(href) ? rawBase : blobBase,
      );
      const rest = `${before}${after}`.replace(/\s(target|rel)="[^"]*"/g, "");
      return `<a${rest} href="${resolved}" target="_blank" rel="noopener noreferrer">`;
    },
  );

  // Unwrap GitHub's article container; the page provides its own.
  return html
    .replace(/^\s*<div id="readme"[^>]*>\s*<article[^>]*>/, "")
    .replace(/<\/article>\s*<\/div>\s*$/, "");
}
