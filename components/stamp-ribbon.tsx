"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, ReactNode } from "react";
import { CONTINENT_TOTAL, HOME, ribbonStamps, stampFor, stampKey } from "../lib/travel/passport";
import type { Live, PassportSummary, Stamp } from "../lib/travel/passport";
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

function Print({ stamp, wanted }: { stamp: Stamp; wanted: boolean }) {
  const photo = travelPhotos[stamp.code];
  const title = photo?.title ?? stamp.name;
  // A photo's own place, else when I went; the drawing is of the landmark, so it names that.
  const place = photo ? (photo.place ?? stamp.date.toLowerCase()) : stamp.detail;
  return (
    <span className="ribbon-print" data-photo={photo ? "" : undefined} aria-hidden="true">
      {(!photo || wanted) && (
        // eslint-disable-next-line @next/next/no-img-element -- decorative prints, loaded on demand
        <img
          src={photo?.src ?? `/travel-landmarks/${stamp.code.toLowerCase()}.svg`}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      )}
      <span className="ribbon-caption">
        <span>{title}</span>
        {place && <span>{place}.</span>}
      </span>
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
  footer?: ReactNode;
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
  /** Countries whose photo has been asked for: loaded on first hover, focus or tap. */
  const [wanted, setWanted] = useState<ReadonlySet<string>>(() => new Set());
  const want = (code: string) =>
    !wanted.has(code) && travelPhotos[code] && setWanted((codes) => new Set(codes).add(code));

  const copies = Math.max(1, Math.ceil(MIN_HALF / Math.max(1, stamps.length)));
  const half = Array.from({ length: copies }, () => stamps).flat();
  const loop = still ? stamps : [...half, ...half];

  // Presses each stamp as its centre passes the ink line, and lifts it again once it
  // has left on the left, ready for the next lap. Runs only while the lane is on screen.
  useEffect(() => {
    const element = lane.current;
    if (!element || still || idle) return;
    let frame = 0;
    const cells = () => element.querySelectorAll<HTMLElement>("[data-cell]");
    function tick() {
      frame = requestAnimationFrame(tick);
      const box = element!.getBoundingClientRect();
      const line = box.left + box.width * INK_LINE;
      cells().forEach((cell) => {
        const rect = cell.getBoundingClientRect();
        const inked = rect.left + rect.width / 2 < line && rect.right > box.left;
        if (inked !== cell.hasAttribute("data-inked")) cell.toggleAttribute("data-inked", inked);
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
  }, [still, idle]);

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
                  onPointerEnter={() => want(stamp.code)}
                  onFocus={() => want(stamp.code)}
                  onClick={() => {
                    want(stamp.code);
                    setOpen(pressed ? null : index);
                  }}
                  onBlur={() => pressed && setOpen(null)}
                >
                  {!idle && <Print stamp={stamp} wanted={wanted.has(stamp.code)} />}
                  <span className="ribbon-mark">
                    <StampMark stamp={stamp} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {footer}
      {children && <div className="ribbon-message">{children}</div>}
    </div>
  );
}

const relative = new Intl.RelativeTimeFormat("en-GB", { numeric: "auto" });
const londonTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
});

function updatedAgo(at: number) {
  const minutes = Math.round((at - Date.now()) / 60_000);
  if (minutes > -1) return "just now";
  if (minutes > -60) return relative.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours > -24) return relative.format(hours, "hour");
  return relative.format(Math.round(hours / 24), "day");
}

/** Opens the place in Apple Maps (and in the browser off Apple devices). */
function appleMaps(city: string, country: string) {
  return `https://maps.apple.com/?q=${encodeURIComponent(`${city}, ${country}`)}`;
}

/** Where I am: home, somewhere away (live), or where I was last seen. */
function Whereabouts({ live }: { live: Live | null }) {
  const atHome = live?.status === "home" && !live.stale;
  const place = live && !atHome ? live : { city: HOME.city, country: HOME.country };
  const status = atHome
    ? "Here now"
    : !live
      ? "Home"
      : live.stale
        ? `Last seen ${londonTime.format(live.at)}`
        : `Now · ${updatedAgo(live.at)}`;
  return (
    <span className="ribbon-where" data-live={(live && !live.stale) || undefined}>
      {live && <span className="live-dot" aria-hidden="true" />}
      <a href={appleMaps(place.city, place.country)} title={place.country} target="_blank" rel="noopener noreferrer">
        {place.city}
      </a>
      <span>{status}</span>
    </span>
  );
}

/** The travel ribbon for a passport summary, with where I am and the counts underneath. */
export function TravelRibbon({ summary, live }: { summary: PassportSummary; live: Live | null }) {
  return (
    <StampRibbon
      stamps={ribbonStamps(summary, live)}
      footer={
        <div className="ribbon-footer">
          <Whereabouts live={live} />
          <span>
            {summary.visited.length} countries · {summary.continents}/{CONTINENT_TOTAL} continents
          </span>
        </div>
      }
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
