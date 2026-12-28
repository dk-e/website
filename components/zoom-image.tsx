"use client";

import type { ComponentProps } from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { play } from "../lib/sound";

// A post image that opens full size over a dimmed page. Click anywhere or press
// Escape to close. The overlay is portalled to <body>, as images sit inside <p>.
export default function ZoomImage({
  alt = "",
  className = "",
  ...props
}: ComponentProps<"img">) {
  const [open, setOpen] = useState(false);

  function zoom(next: boolean) {
    play(next ? "open" : "close");
    setOpen(next);
  }

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) =>
      event.key === "Escape" && zoom(false);
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", close);
    return () => {
      document.documentElement.style.overflow = overflow;
      window.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => zoom(true)}
        aria-label={alt ? `Enlarge image: ${alt}` : "Enlarge image"}
        className="block w-full cursor-zoom-in rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt={alt} className={`my-0 rounded-lg ${className}`} {...props} />
      </button>
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={alt || "Image"}
            onClick={() => zoom(false)}
            className="fixed inset-0 z-[60] flex cursor-zoom-out items-center justify-center bg-zinc-950/90 p-4 backdrop-blur-sm motion-safe:animate-[home-fade_180ms_ease-out] sm:p-10"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={props.src}
              alt={alt}
              className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
            />
          </div>,
          document.body,
        )}
    </>
  );
}
