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
    <span id={id} role="tooltip" className="glass-tip">
      <span className="block text-[0.95rem] font-medium tracking-tight">Manchester, England</span>
      <span className="mt-1 block font-mono text-[1.05rem] font-medium tabular-nums tracking-wide">
        {clockTime(now)} {zoneName(now)}
      </span>
      <span className="mt-1 block text-[0.8rem] opacity-60">{relativeToReader(now)}</span>
    </span>
  );
}

/** "Manchester, UK": hover, focus or tap it for the time there. */
export default function Manchester() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const tipId = useId();

  // A tap elsewhere, or Escape, closes it.
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const key = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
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
      className="place-trigger"
      onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setOpen(false)}
      onClick={() => setOpen((was) => !was)}
      // keyboard focus only: a tap focuses too, and its click toggles
      onFocus={(event) => event.currentTarget.matches(":focus-visible") && setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        setOpen((was) => !was);
      }}
    >
      Manchester, UK
      {open && <LocalTime id={tipId} />}
    </span>
  );
}
