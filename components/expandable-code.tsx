"use client";

import { ChevronDown } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { play } from "../lib/sound";

/** A long code block, folded to its first lines until asked for. */
export default function ExpandableCode({
  lines,
  children,
}: {
  lines: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  function toggle() {
    // Folding from far down the block would otherwise leave the reader somewhere below it.
    const figure = root.current?.closest("figure");
    if (open && figure && figure.getBoundingClientRect().top < 0)
      figure.scrollIntoView();
    play(open ? "close" : "open");
    setOpen(!open);
  }

  return (
    <div ref={root}>
      <div
        className={
          open ? undefined : "max-h-72 overflow-hidden mask-b-from-50%"
        }
      >
        {children}
      </div>
      <button
        type="button"
        aria-expanded={open}
        onClick={toggle}
        className="flex w-full items-center justify-center gap-1.5 border-t border-zinc-800 py-2 text-xs text-zinc-400 transition-colors hover:bg-zinc-800/50 hover:text-accent focus-visible:text-accent focus-visible:outline-none"
      >
        {open ? "Show less" : `Show all ${lines} lines`}
        <ChevronDown
          aria-hidden="true"
          className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
    </div>
  );
}
