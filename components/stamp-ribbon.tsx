"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, ReactNode } from "react";
import { X } from "lucide-react";
import { CONTINENT_TOTAL, HOME, ribbonStamps, stampFor, stampKey } from "../lib/travel/passport";
import type { Live, PassportSummary, Stamp } from "../lib/travel/passport";
import { travelPhotos } from "../lib/travel/photos";
import StampMark from "./stamp-mark";

/** Each half of a row's loop holds at least this many stamps, so a short row still fills the lane. */
const MIN_HALF = 10;
/** Seconds each stamp spends crossing, which sets the drift speed. */
const SECONDS_PER_STAMP = 2.6;
/** Share of the lane's width a stamp crosses before it presses down. */
const INK_LINE = 0.72;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const reducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;

function stampLabel(stamp: Stamp) {
  const where = stamp.live ? `Now in ${stamp.detail}, ${stamp.name}` : stamp.upcoming ? `Upcoming: ${stamp.name}` : stamp.name;
  return [where, stamp.date.toLowerCase()].filter(Boolean).join(", ");
}

const monthYear = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

/** Alternate stamps between two rows, so twice as many are on screen at once. */
function splitRows(stamps: Stamp[]) {
  const rows: Stamp[][] = [[], []];
  stamps.forEach((stamp, index) => rows[index % 2]!.push(stamp));
  return rows.filter((row) => row.length);
}

const EASE_OUT = "cubic-bezier(.2, .8, .2, 1)";

/**
 * A stamp's photo, opened like a print pulled from the strip: the card grows out of
 * the stamp that was clicked and shrinks back into it on close.
 */
function StampCard({
  stamp,
  origin,
  onClosed,
}: {
  stamp: Stamp;
  origin: HTMLElement | null;
  onClosed: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const titleId = useId();
  const photo = travelPhotos[stamp.code];
  const title = photo?.title ?? stamp.name;
  const place = photo?.place ?? (stamp.live || !photo ? stamp.detail : "");
  const date = stamp.visited ? monthYear.format(new Date(`${stamp.visited}T00:00:00Z`)) : "";

  function morph(direction: "in" | "out") {
    const element = card.current;
    const box = dialog.current;
    if (!element || !box) return Promise.resolve();
    const reduce = reducedMotion();
    const from = origin?.getBoundingClientRect();
    const to = element.getBoundingClientRect();
    const grown = { transform: "none", opacity: 1 };
    const small =
      from && from.width && !reduce
        ? {
            transform: `translate(${from.left + from.width / 2 - (to.left + to.width / 2)}px, ${
              from.top + from.height / 2 - (to.top + to.height / 2)
            }px) scale(${Math.min(from.width / to.width, from.height / to.height)})`,
            opacity: 0,
          }
        : { transform: "scale(.97)", opacity: 0 };
    const opening = direction === "in";
    const timing = {
      duration: reduce ? 120 : opening ? 460 : 300,
      easing: opening ? EASE_OUT : "cubic-bezier(.5, 0, .75, 0)",
      fill: "forwards" as const,
    };
    try {
      box.animate([{ opacity: opening ? 0 : 1 }, { opacity: opening ? 1 : 0 }], { ...timing, pseudoElement: "::backdrop" });
    } catch {
      // Older browsers can't animate ::backdrop; it just appears.
    }
    const text = element.querySelector(".stamp-text");
    if (text && opening && !reduce) {
      text.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], {
        duration: 320,
        delay: 180,
        easing: EASE_OUT,
        fill: "backwards",
      });
    }
    return element.animate(opening ? [small, grown] : [grown, small], timing).finished.catch(() => undefined);
  }

  useLayoutEffect(() => {
    const box = dialog.current;
    if (!box) return;
    if (!box.open) box.showModal();
    void morph("in");
    // Opens once per stamp (the parent keys this by stamp); morph reads the latest refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function close() {
    if (closing.current) return;
    closing.current = true;
    await morph("out");
    dialog.current?.close();
    onClosed();
  }

  return (
    <dialog
      ref={dialog}
      className="stamp-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        void close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) void close();
      }}
    >
      <div ref={card} className="stamp-card">
        <div className="stamp-photo" data-photo={photo ? "" : undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element -- remote photos, opened one at a time */}
          <img
            src={photo?.src ?? `/travel-landmarks/${stamp.code.toLowerCase()}.svg`}
            alt={photo?.alt ?? ""}
            decoding="async"
            draggable={false}
          />
          <button type="button" className="stamp-close" onClick={() => void close()} aria-label="Close">
            <X size={22} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <div className="stamp-text">
          {(place || date) && (
            <p className="stamp-meta">
              <span>{place}</span>
              {date && <span>{date}</span>}
            </p>
          )}
          <h3 id={titleId} className="stamp-title">
            {title}
          </h3>
          {photo?.description && <p className="stamp-description">{photo.description}</p>}
        </div>
      </div>
    </dialog>
  );
}

/**
 * Stamps drift along two rows, one each way, and press down, inked, as they reach
 * the ink line. Click, tap or press Enter on one to open its photo.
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
  const [open, setOpen] = useState<{ stamp: Stamp; origin: HTMLElement } | null>(null);
  const still = useSyncExternalStore(subscribeMotion, reducedMotion, () => false);

  const rows = splitRows(stamps).map((row, index) => {
    const copies = Math.max(1, Math.ceil(MIN_HALF / row.length));
    const half = Array.from({ length: copies }, () => row).flat();
    return {
      row,
      reverse: index === 1,
      loop: still ? row : [...half, ...half],
      duration: half.length * SECONDS_PER_STAMP * (index === 1 ? 1.15 : 1),
    };
  });

  // Presses each stamp as its centre passes the ink line, and lifts it again once it
  // has left the lane, ready for the next lap. Runs only while the lane is on screen.
  useEffect(() => {
    const element = lane.current;
    if (!element || still || idle) return;
    let frame = 0;
    function tick() {
      frame = requestAnimationFrame(tick);
      const box = element!.getBoundingClientRect();
      element!.querySelectorAll<HTMLElement>("[data-track]").forEach((track) => {
        const reverse = track.hasAttribute("data-reverse");
        const line = reverse ? box.right - box.width * INK_LINE : box.left + box.width * INK_LINE;
        track.querySelectorAll<HTMLElement>("[data-cell]").forEach((cell) => {
          const rect = cell.getBoundingClientRect();
          const middle = rect.left + rect.width / 2;
          const inked = reverse ? middle > line && rect.left < box.right : middle < line && rect.right > box.left;
          if (inked !== cell.hasAttribute("data-inked")) cell.toggleAttribute("data-inked", inked);
        });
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

  return (
    <div className="travel ribbon" data-still={still || undefined} data-idle={idle || undefined}>
      <div ref={lane} className="ribbon-lane" data-open={open ? "" : undefined} aria-hidden={idle || undefined}>
        {rows.map(({ row, reverse, loop, duration }, rowIndex) => (
          <ul
            key={rowIndex}
            className="ribbon-track"
            data-track
            data-reverse={reverse || undefined}
            style={{ "--ribbon-duration": `${duration}s` } as CSSProperties}
          >
            {loop.map((stamp, index) => {
              const copy = index >= row.length;
              return (
                <li
                  key={`${stampKey(stamp)}-${index}`}
                  className="ribbon-cell"
                  data-cell
                  aria-hidden={copy || undefined}
                  inert={copy || idle || undefined}
                >
                  <button
                    type="button"
                    className="ribbon-stamp"
                    aria-haspopup="dialog"
                    aria-label={`${stampLabel(stamp)}. Open photo`}
                    title={stamp.name}
                    onClick={(event) => setOpen({ stamp, origin: event.currentTarget })}
                  >
                    <span className="ribbon-mark">
                      <StampMark stamp={stamp} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ))}
      </div>
      {footer}
      {children && <div className="ribbon-message">{children}</div>}
      {open && (
        <StampCard
          key={stampKey(open.stamp)}
          stamp={open.stamp}
          origin={open.origin}
          onClosed={() => setOpen(null)}
        />
      )}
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

const SKELETON_STAMPS = ["JP", "TH", "US", "ES", "DE", "AU", "FR", "IT"].map((code) => stampFor(code, ""));

/** Placeholder while the passport loads: faint stamps drifting by, never inked. */
export function RibbonSkeleton({ children }: { children?: ReactNode }) {
  return (
    <StampRibbon stamps={SKELETON_STAMPS} idle>
      {children}
    </StampRibbon>
  );
}
