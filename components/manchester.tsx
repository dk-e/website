"use client";

import { useEffect, useId, useRef, useState } from "react";
import useSWR from "swr";
import { useClock } from "./sky/use-clock";
import { formatHour, localHour, type Weather, zoneName } from "../lib/sky";

const fetcher = (url: string) => fetch(url).then((response) => response.json());

/** "Manchester, UK": hover, focus or tap it for the time there and the weather. */
export default function Manchester() {
  const now = useClock();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const tipId = useId();
  // Shares the sky's request.
  const { data: weather } = useSWR<Weather>("/api/weather", fetcher, {
    refreshInterval: 15 * 60_000,
    revalidateOnFocus: false,
  });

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
      {open && now && (
        <span
          id={tipId}
          role="tooltip"
          className="place-tip flex items-center gap-1.5 rounded-lg bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 shadow-lg shadow-black/20 ring-1 ring-white/10 dark:bg-zinc-800"
        >
          <span className="relative flex size-1.5">
            <span className="absolute inset-0 animate-ping rounded-full bg-red-500 opacity-60 motion-reduce:animate-none" />
            <span className="relative size-1.5 rounded-full bg-red-500" />
          </span>
          <span className="font-medium tabular-nums text-zinc-50">{formatHour(localHour(now))}</span>
          {zoneName(now)}
          {weather?.label && <span className="text-zinc-400">· {weather.label}</span>}
        </span>
      )}
    </span>
  );
}
