"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, ReactNode } from "react";
import { CONTINENT_TOTAL, ribbonStamps, stampFor, stampKey } from "../lib/travel/passport";
import type { Live, PassportSummary, Stamp } from "../lib/travel/passport";
import { countryByCode } from "../lib/travel/model";
import { travelPhotos } from "../lib/travel/photos";
import StampMark from "./stamp-mark";

/** Each half of the loop holds at least this many stamps, so a short list still fills the lane. */
const MIN_HALF = 12;
/** Seconds each stamp spends crossing, which sets the drift speed. */
const SECONDS_PER_STAMP = 3.6;
/** Share of the lane's width a stamp crosses before it presses down. */
const INK_LINE = 0.72;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function stampLabel(stamp: Stamp) {
  const where = stamp.live ? `Now in ${stamp.detail}, ${stamp.name}` : stamp.upcoming ? `Upcoming: ${stamp.name}` : stamp.name;
  return [where, stamp.date.toLowerCase()].filter(Boolean).join(", ");
}

function Print({ stamp }: { stamp: Stamp }) {
  const photo = travelPhotos[stamp.code];
  return (
    <span className="ribbon-print" data-photo={photo ? "" : undefined} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- small decorative prints, loaded on demand */}
      <img
        src={photo?.src ?? `/travel-landmarks/${stamp.code.toLowerCase()}.svg`}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
      />
    </span>
  );
}

/**
 * Stamps drift along a strip and press down, inked, as they reach the ink line.
 * Hover, focus or tap one to see a photo of the place through it.
 */
export default function StampRibbon({
  stamps,
  footer,
  idle = false,
  children,
}: {
  stamps: Stamp[];
  footer?: (latest: Stamp | null) => ReactNode;
  /** Loading: stamps drift but never ink. */
  idle?: boolean;
  children?: ReactNode;
}) {
  const lane = useRef<HTMLDivElement>(null);
  const still = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
  const [open, setOpen] = useState<number | null>(null);
  const [latest, setLatest] = useState<number | null>(null);

  const copies = Math.max(1, Math.ceil(MIN_HALF / Math.max(1, stamps.length)));
  const half = Array.from({ length: copies }, () => stamps).flat();
  const loop = still ? stamps : [...half, ...half];

  // Presses each stamp as its centre passes the ink line, and lifts it again once it
  // has left on the left, ready for the next lap. Runs only while the lane is on screen.
  useEffect(() => {
    const element = lane.current;
    if (!element || still || idle) return;
    let frame = 0;
    let newest = -1;
    const cells = () => element.querySelectorAll<HTMLElement>("[data-cell]");
    function tick() {
      frame = requestAnimationFrame(tick);
      const box = element!.getBoundingClientRect();
      const line = box.left + box.width * INK_LINE;
      cells().forEach((cell) => {
        const rect = cell.getBoundingClientRect();
        const inked = rect.left + rect.width / 2 < line && rect.right > box.left;
        if (inked === cell.hasAttribute("data-inked")) return;
        cell.toggleAttribute("data-inked", inked);
        const index = Number(cell.dataset.cell);
        if (inked && index !== newest) {
          newest = index;
          setLatest(index % stamps.length);
        }
      });
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      element.toggleAttribute("data-offscreen", !entry?.isIntersecting);
      if (entry?.isIntersecting) frame = requestAnimationFrame(tick);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [still, idle, stamps.length]);

  const style = { "--ribbon-duration": `${half.length * SECONDS_PER_STAMP}s` } as CSSProperties;

  return (
    <div className="travel ribbon" data-still={still || undefined} data-idle={idle || undefined}>
      <div
        ref={lane}
        className="ribbon-lane"
        data-open={open !== null || undefined}
        aria-hidden={idle || undefined}
      >
        <ul className="ribbon-track" style={style}>
          {loop.map((stamp, index) => {
            const copy = index >= stamps.length;
            const pressed = open === index;
            return (
              <li
                key={`${stampKey(stamp)}-${index}`}
                className="ribbon-cell"
                data-cell={index}
                aria-hidden={copy || undefined}
                inert={copy || idle || undefined}
              >
                <button
                  type="button"
                  className="ribbon-stamp"
                  aria-pressed={pressed}
                  aria-label={`${stampLabel(stamp)}. Show picture`}
                  title={stamp.name}
                  onClick={() => setOpen(pressed ? null : index)}
                  onBlur={() => pressed && setOpen(null)}
                >
                  {!idle && <Print stamp={stamp} />}
                  <span className="ribbon-mark">
                    <StampMark stamp={stamp} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {footer?.(latest === null ? null : (stamps[latest] ?? null))}
      {children && <div className="ribbon-message">{children}</div>}
    </div>
  );
}

/** The travel ribbon for a passport summary, with its counts underneath. */
export function TravelRibbon({ summary, live }: { summary: PassportSummary; live: Live | null }) {
  const stamps = ribbonStamps(summary, live);
  return (
    <StampRibbon
      stamps={stamps}
      footer={(latest) => (
        <div className="ribbon-footer">
          <span>
            {summary.visited.length} countries · {summary.continents}/{CONTINENT_TOTAL} continents
          </span>
          <span aria-hidden="true">
            {latest ? `Just stamped · ${countryByCode.get(latest.code)?.name ?? latest.code}` : ""}
          </span>
        </div>
      )}
    />
  );
}

const SKELETON_STAMPS = ["JP", "TH", "US", "ES", "DE", "AU"].map((code) => stampFor(code, ""));

/** Placeholder while the passport loads: faint stamps drifting by, never inked. */
export function RibbonSkeleton({ children }: { children?: ReactNode }) {
  return (
    <StampRibbon stamps={SKELETON_STAMPS} idle>
      {children}
    </StampRibbon>
  );
}
