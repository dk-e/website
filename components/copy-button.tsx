"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { play, readySound } from "../lib/sound";

// Copies a code block's source. The tick stays for a moment so it's clear it worked.
export default function CopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = () => {
    readySound();
    navigator.clipboard.writeText(code).then(
      () => {
        setCopied(true);
        play("success", { emphasis: "subtle" });
      },
      () => {},
    );
  };

  const Icon = copied ? Check : Copy;
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Copied" : "Copy code"}
      className="inline-flex size-7 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200 focus-visible:text-accent"
    >
      <Icon
        aria-hidden="true"
        className={`size-3.5 ${copied ? "text-accent" : ""}`}
      />
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </button>
  );
}
