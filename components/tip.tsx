"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";

const MARGIN = 8;

// Keeps the tip inside the window: nudged off the sides, and under the word if there's no room above.
function place(tip: HTMLSpanElement | null) {
  const word = tip?.parentElement?.getBoundingClientRect();
  if (!tip || !word) return;
  const left = word.left + word.width / 2 - tip.offsetWidth / 2;
  const furthest =
    document.documentElement.clientWidth - tip.offsetWidth - MARGIN;
  tip.style.setProperty(
    "--shift",
    `${Math.max(MARGIN, Math.min(left, furthest)) - left}px`,
  );
  tip.toggleAttribute("data-below", word.top < tip.offsetHeight + MARGIN * 2);
}

/** A dotted word: hover, focus or tap it for a glass tip, which is a sheet on phones. */
export default function Tip({
  children,
  tip,
  compact = false,
}: {
  children: ReactNode;
  tip: ReactNode;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const tipId = useId();
  const swipeFrom = useRef<number | null>(null);

  // A tap elsewhere, or Escape, closes it.
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const key = (event: KeyboardEvent) =>
      event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <span
      ref={ref}
      role="button"
      tabIndex={0}
      aria-expanded={open}
      aria-describedby={open ? tipId : undefined}
      className="relative cursor-help whitespace-nowrap underline decoration-current/45 decoration-dotted underline-offset-4 outline-none transition-colors hover:text-accent hover:decoration-current focus-visible:text-accent focus-visible:decoration-current aria-expanded:text-accent aria-expanded:decoration-current"
      onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(event) =>
        event.pointerType === "mouse" && setOpen(false)
      }
      onClick={() => setOpen((was) => !was)}
      // keyboard focus only: a tap focuses too, and its click toggles
      onFocus={(event) =>
        event.currentTarget.matches(":focus-visible") && setOpen(true)
      }
      onBlur={() => setOpen(false)}
      // on the sheet, a swipe down puts it away
      onTouchStart={(event) =>
        (swipeFrom.current = event.touches[0]?.clientY ?? null)
      }
      onTouchMove={(event) => {
        const from = swipeFrom.current;
        const y = event.touches[0]?.clientY;
        if (from !== null && y !== undefined && y - from > 40) {
          swipeFrom.current = null;
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        setOpen((was) => !was);
      }}
    >
      {children}
      {open && (
        <>
          {/* on phones it's a sheet from the bottom, over a dimmed page */}
          {!compact && <span aria-hidden="true" className="glass-scrim" />}
          <span
            ref={place}
            id={tipId}
            role="tooltip"
            className="glass-tip"
            data-compact={compact || undefined}
          >
            {tip}
          </span>
        </>
      )}
    </span>
  );
}
