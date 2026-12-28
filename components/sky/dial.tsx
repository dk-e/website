"use client";

import { useEffect, useMemo, useRef } from "react";
import { play } from "../../lib/sound";
import {
  dateAtHour,
  formatHour,
  localHour,
  sunTimes,
  swatch,
} from "../../lib/sky";

const SIZE = 172;
const RING = 14;
const KNOB_R = SIZE / 2 - RING / 2;

// Midnight at the bottom, noon at the top.
const angle = (hour: number) => ((hour - 12) / 24) * Math.PI * 2;
const around = (hour: number, r: number) => ({
  left: SIZE / 2 + Math.sin(angle(hour)) * r,
  top: SIZE / 2 - Math.cos(angle(hour)) * r,
});

function period(hour: number, rise: number, set: number) {
  const edges: [number, string][] = [
    [rise - 1.2, "Night"],
    [rise + 0.6, "Dawn"],
    [11, "Morning"],
    [14, "Midday"],
    [set - 0.8, "Afternoon"],
    [set + 0.8, "Dusk"],
    [22, "Evening"],
  ];
  return edges.find(([until]) => hour < until)?.[1] ?? "Night";
}

/** A ring of today's sky round the clock: drag round it to change the time. */
export default function SkyDial({
  hour,
  liveHour,
  onChange,
}: {
  hour: number | null;
  liveHour: number;
  onChange: (hour: number | null) => void;
}) {
  const shown = hour ?? liveHour;
  const ref = useRef<HTMLDivElement>(null);
  const animation = useRef(0);
  useEffect(() => () => cancelAnimationFrame(animation.current), []);

  // Today's sky, every half hour, so the ring has today's day length.
  const { ring, rise, set } = useMemo(() => {
    const now = new Date();
    const stops = Array.from({ length: 49 }, (_, i) => {
      const at = (12 + i / 2) % 24;
      return `${swatch(dateAtHour(at, now))} ${((i / 48) * 360).toFixed(1)}deg`;
    });
    return { ring: `conic-gradient(${stops.join(", ")})`, ...sunTimes(now) };
  }, []);

  const set_ = (next: number) => {
    cancelAnimationFrame(animation.current);
    const wrapped = ((next % 24) + 24) % 24;
    if (Math.floor(wrapped) !== Math.floor(shown))
      play("select", {
        emphasis: "subtle",
        pitch: Math.cos(angle(wrapped)) * 7,
      });
    onChange(wrapped);
  };
  const hourAt = (event: React.PointerEvent) => {
    const box = ref.current!.getBoundingClientRect();
    const turn = Math.atan2(
      event.clientX - (box.left + box.width / 2),
      -(event.clientY - (box.top + box.height / 2)),
    );
    // to the nearest five minutes
    return (
      (Math.round((((12 + (turn / (Math.PI * 2)) * 24) % 24) + 24) * 12) / 12) %
      24
    );
  };
  // Spin back to now the short way round.
  const backToNow = () => {
    cancelAnimationFrame(animation.current);
    const from = shown;
    const distance = ((localHour() - from + 36) % 24) - 12;
    if (!distance || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return onChange(null);
    const start = performance.now();
    const duration = 300 + Math.abs(distance) * 30;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      if (t >= 1) return onChange(null);
      onChange((((from + distance * (1 - (1 - t) ** 3)) % 24) + 24) % 24);
      animation.current = requestAnimationFrame(step);
    };
    animation.current = requestAnimationFrame(step);
  };

  const label = period(shown, rise, set);
  return (
    <div className="flex flex-col items-center gap-3">
      <div
        ref={ref}
        className="relative touch-none select-none"
        style={{ width: SIZE, height: SIZE }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          set_(hourAt(event));
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId))
            set_(hourAt(event));
        }}
      >
        <div
          className="absolute inset-0 cursor-pointer rounded-full"
          style={{
            background: ring,
            mask: `radial-gradient(circle, transparent ${SIZE / 2 - RING - 0.5}px, #000 ${SIZE / 2 - RING}px)`,
          }}
        />
        {[0, 6, 12, 18].map((tick) => (
          <div
            key={tick}
            aria-hidden="true"
            className="absolute h-1.5 w-px -translate-x-1/2 -translate-y-1/2 bg-white/25"
            style={{
              ...around(tick, SIZE / 2 - RING - 5),
              rotate: `${(angle(tick) * 180) / Math.PI}deg`,
            }}
          />
        ))}
        {/* where now is */}
        <div
          aria-hidden="true"
          className="absolute size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70"
          style={around(liveHour, SIZE / 2 - RING - 11)}
        />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[1.65rem] font-medium leading-none tracking-tight text-zinc-100 tabular-nums">
            {formatHour(shown)}
          </span>
          <span className="mt-1.5 text-[11px] text-zinc-400">{label}</span>
        </div>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Time of day in Manchester"
          aria-valuemin={0}
          aria-valuemax={24}
          aria-valuenow={Math.round(shown * 100) / 100}
          aria-valuetext={`${formatHour(shown)}, ${label}`}
          onKeyDown={(event) => {
            const step =
              event.key === "ArrowRight" || event.key === "ArrowUp"
                ? 0.25
                : event.key === "ArrowLeft" || event.key === "ArrowDown"
                  ? -0.25
                  : event.key === "PageUp"
                    ? 1
                    : event.key === "PageDown"
                      ? -1
                      : 0;
            if (step) {
              event.preventDefault();
              set_(Math.round((shown + step) * 4) / 4);
            } else if (event.key === "Home") {
              event.preventDefault();
              backToNow();
            }
          }}
          className="absolute size-5 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full shadow-[0_1px_4px_rgb(0_0_0/0.5)] ring-2 ring-white outline-none focus-visible:ring-4 focus-visible:ring-white/60 active:cursor-grabbing"
          style={{
            ...around(shown, KNOB_R),
            background: swatch(dateAtHour(shown)),
          }}
        />
      </div>
      <div className="flex h-7 items-center">
        {hour === null ? (
          <span className="flex items-center gap-1.5 text-[11px] text-zinc-500">
            <span className="size-1.5 rounded-full bg-red-500/80" />
            Now, in Manchester
          </span>
        ) : (
          <button
            type="button"
            onClick={backToNow}
            className="rounded-full bg-white/10 px-3 py-1 text-xs text-zinc-200 ring-1 ring-white/10 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-white/40"
          >
            Back to now
          </button>
        )}
      </div>
    </div>
  );
}
