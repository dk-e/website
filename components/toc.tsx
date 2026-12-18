"use client";

import { useEffect, useState } from "react";

export type TocHeading = { id: string; text: string; level: number };

// Which heading the reader is in: the last one to have scrolled past this line.
const READING_LINE = 120;

function activeHeading(ids: string[]) {
  const doc = document.documentElement;
  // At the very bottom the last short sections can never reach the line: count them as read.
  if (
    doc.scrollTop > 0 &&
    doc.scrollTop + doc.clientHeight >= doc.scrollHeight - 2
  )
    return ids.length - 1;

  return ids.findLastIndex(
    (id) =>
      (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <=
      READING_LINE,
  );
}

function List({ headings }: { headings: TocHeading[] }) {
  const top = Math.min(...headings.map((h) => h.level));
  return (
    <ol className="space-y-1.5 text-sm">
      {headings.map((h) => (
        <li key={h.id} style={{ paddingLeft: `${(h.level - top) * 0.75}rem` }}>
          <a
            href={`#${h.id}`}
            className="block leading-snug text-zinc-500 transition-colors hover:text-zinc-200"
          >
            {h.text}
          </a>
        </li>
      ))}
    </ol>
  );
}

function DesktopContents({ headings }: { headings: TocHeading[] }) {
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const ids = headings.map((h) => h.id);
    let frame = 0;
    const update = () => {
      frame = 0;
      setActive(activeHeading(ids));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [headings]);

  return (
    <ol className="mt-3 space-y-3 text-sm">
      {headings.map((h, i) => (
        <li key={h.id}>
          <a
            href={`#${h.id}`}
            aria-current={i === active ? "location" : undefined}
            className="block text-zinc-500 transition-colors hover:text-zinc-200 aria-[current=location]:text-accent"
          >
            {h.text}
          </a>
        </li>
      ))}
    </ol>
  );
}

// "On this page": pinned beside the post on wide screens, marking the section being
// read; folded away above the post on narrower ones.
export default function Toc({ headings }: { headings: TocHeading[] }) {
  if (headings.length < 2) return null;

  return (
    <>
      <details className="group rounded-lg border border-zinc-800 px-4 py-2.5 xl:hidden">
        <summary className="section-kicker cursor-pointer list-none select-none py-0.5 marker:hidden">
          <span className="inline-block transition-transform group-open:rotate-90">
            ›
          </span>{" "}
          On this page
        </summary>
        <nav aria-label="On this page" className="pb-1 pt-3">
          <List headings={headings} />
        </nav>
      </details>

      {/* the column is max-w-3xl; at xl there's a 16rem gutter to its right */}
      <aside className="absolute inset-y-0 left-full ml-10 hidden w-48 xl:block">
        <nav aria-label="On this page" className="sticky top-24">
          <p className="section-kicker">On this page</p>
          <DesktopContents headings={headings} />
        </nav>
      </aside>
    </>
  );
}
