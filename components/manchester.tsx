"use client";

import { useEffect, useId, useRef, useState } from "react";
import { clockTime, relativeToReader, zoneName } from "../lib/sky";

// The time there, to the second, while it's showing.
function LocalTime({ id }: { id: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <>
      {/* on phones it's a sheet from the bottom, over a dimmed page */}
      <span aria-hidden="true" className="glass-scrim" />
      <span id={id} role="tooltip" className="glass-tip">
        <span className="glass-place">Manchester, England</span>
        <span className="glass-clock">
          {clockTime(now)} {zoneName(now)}
        </span>
        <span className="glass-relative">{relativeToReader(now)}</span>
      </span>
    </>
  );
}

/** "Manchester, UK": hover, focus or tap it for the time there. */
export default function Manchester() {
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
      className="relative cursor-help underline decoration-current/45 decoration-dotted underline-offset-4 outline-none transition-colors hover:text-accent hover:decoration-current focus-visible:text-accent focus-visible:decoration-current aria-expanded:text-accent aria-expanded:decoration-current"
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
      Manchester
      {open && <LocalTime id={tipId} />}
    </span>
  );
}
