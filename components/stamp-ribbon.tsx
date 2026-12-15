"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { getImageProps } from "next/image";
import { X } from "lucide-react";
import { CONTINENT_TOTAL, HOME, ribbonStamps, stampFor, stampKey } from "../lib/travel/passport";
import type { Live, PassportSummary, Stamp } from "../lib/travel/passport";
import { travelPhotos } from "../lib/travel/photos";
import StampMark from "./stamp-mark";

/** Each lap holds at least this many stamps, so a short list still fills the lane. */
const MIN_LAP = 10;
/** How long the strip waits after a scroll, swipe or drag before drifting again. */
const RESUME_AFTER_MS = 1500;
/** Pointer travel that turns a mouse press into a drag rather than a click. */
const DRAG_START = 5;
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

const EASE_OUT = "cubic-bezier(.2, .8, .2, 1)";

/** The card's photo is at most 400px wide, 2:3. A landscape one is cropped to fit, so it needs twice the width. */
function photoProps(code: string) {
  const photo = travelPhotos[code];
  return photo && getImageProps({ src: photo.src, alt: photo.alt, width: photo.landscape ? 800 : 400, height: 600 }).props;
}

/** Holding on to the images keeps them in memory, so a card opens without a request. */
const preloaded = new Map<string, HTMLImageElement>();

function preloadPhoto(code: string) {
  const props = photoProps(code);
  if (!props || preloaded.has(code)) return;
  const image = new Image();
  image.fetchPriority = "low";
  image.srcset = props.srcSet ?? "";
  image.src = props.src;
  preloaded.set(code, image);
}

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
  const image = photoProps(stamp.code);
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
          {/* eslint-disable-next-line @next/next/no-img-element -- optimized through getImageProps, so it matches the preload */}
          <img
            srcSet={image?.srcSet}
            src={image?.src ?? `/travel-landmarks/${stamp.code.toLowerCase()}.svg`}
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
 * Stamps drift along a strip and press down, inked, as they reach the ink line.
 * The strip scrolls by hand too (swipe, trackpad or drag), picking up the drift again
 * once left alone. Click, tap or press Enter on a stamp to open its photo.
 *
 * The strip holds three laps of the stamps and keeps its scroll position inside the
 * middle one, jumping a lap back or forward at the edges, so it never runs out.
 */
export default function StampRibbon({
  stamps,
  footer,
  idle = false,
  children,
}: {
  stamps: Stamp[];
  footer?: ReactNode;
  /** Loading: stamps drift but never ink, and can't be opened. */
  idle?: boolean;
  children?: ReactNode;
}) {
  const lane = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<{ stamp: Stamp; origin: HTMLElement } | null>(null);
  /** Read by the drift loop, which pauses while a photo is open. */
  const opened = useRef(false);
  useEffect(() => {
    opened.current = open !== null;
  }, [open]);
  const still = useSyncExternalStore(subscribeMotion, reducedMotion, () => false);

  useEffect(() => {
    if (idle) return;
    const preload = () => stamps.forEach((stamp) => preloadPhoto(stamp.code));
    if (document.readyState === "complete") {
      preload();
      return;
    }
    window.addEventListener("load", preload, { once: true });
    return () => window.removeEventListener("load", preload);
  }, [idle, stamps]);

  const copies = Math.max(1, Math.ceil(MIN_LAP / Math.max(1, stamps.length)));
  const lap = Array.from({ length: copies }, () => stamps).flat();
  const strip = still ? stamps : [...lap, ...lap, ...lap];
  /** The middle lap's first stamps are the real ones; every other copy is hidden from assistive tech. */
  const first = still ? 0 : lap.length;

  useEffect(() => {
    const element = lane.current;
    if (!element) return;
    const scroller = element;
    const reduce = still;
    let frame = 0;
    let last = 0;
    /** Where the drift has the strip, kept fractional so slow speeds stay smooth. */
    let position = 0;
    let quietUntil = 0;
    let hovered = false;
    let drag: { x: number; from: number; moved: boolean } | null = null;
    let swallowClick = false;

    const lapWidth = () => scroller.scrollWidth / 3;
    function wrap() {
      if (reduce) return;
      const width = lapWidth();
      if (!width) return;
      if (position < width) position += width;
      else if (position >= width * 2) position -= width;
      if (Math.abs(scroller.scrollLeft - position) >= 1) scroller.scrollLeft = position;
    }
    position = reduce ? 0 : lapWidth();
    scroller.scrollLeft = position;

    function ink() {
      if (reduce || idle) return;
      const box = scroller.getBoundingClientRect();
      const line = box.left + box.width * INK_LINE;
      scroller.querySelectorAll<HTMLElement>("[data-cell]").forEach((cell) => {
        const rect = cell.getBoundingClientRect();
        const inked = rect.left + rect.width / 2 < line && rect.right > box.left;
        if (inked !== cell.hasAttribute("data-inked")) cell.toggleAttribute("data-inked", inked);
      });
    }

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      const elapsed = last ? Math.min(64, now - last) : 0;
      last = now;
      const cell = scroller.querySelector<HTMLElement>("[data-cell]");
      const pitch = cell ? cell.offsetWidth + parseFloat(getComputedStyle(cell).marginRight) : 0;
      if (!reduce && !hovered && !drag && !opened.current && now > quietUntil && pitch) {
        position += (pitch / (SECONDS_PER_STAMP * 1000)) * elapsed;
        wrap();
      }
      ink();
    }

    const hush = () => (quietUntil = performance.now() + RESUME_AFTER_MS);
    function scrolled() {
      // A scroll the drift didn't make: a swipe, trackpad or keyboard focus moving the strip.
      if (Math.abs(scroller.scrollLeft - position) < 2) return;
      position = scroller.scrollLeft;
      hush();
      wrap();
    }
    function pointerDown(event: globalThis.PointerEvent) {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      drag = { x: event.clientX, from: scroller.scrollLeft, moved: false };
    }
    function pointerMove(event: globalThis.PointerEvent) {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < DRAG_START) return;
      if (!drag.moved) scroller.setPointerCapture(event.pointerId);
      drag.moved = true;
      scroller.toggleAttribute("data-dragging", true);
      position = drag.from - dx;
      scroller.scrollLeft = position;
    }
    function pointerUp() {
      if (!drag) return;
      swallowClick = drag.moved;
      drag = null;
      scroller.removeAttribute("data-dragging");
      hush();
      wrap();
    }
    function click(event: MouseEvent) {
      if (!swallowClick) return;
      swallowClick = false;
      event.preventDefault();
      event.stopPropagation();
    }
    const enter = (event: globalThis.PointerEvent) => event.pointerType === "mouse" && (hovered = true);
    const leave = () => (hovered = false);

    scroller.addEventListener("scroll", scrolled, { passive: true });
    scroller.addEventListener("wheel", hush, { passive: true });
    scroller.addEventListener("touchstart", hush, { passive: true });
    scroller.addEventListener("pointerdown", pointerDown);
    scroller.addEventListener("pointermove", pointerMove);
    scroller.addEventListener("pointerup", pointerUp);
    scroller.addEventListener("pointercancel", pointerUp);
    scroller.addEventListener("click", click, true);
    scroller.addEventListener("pointerenter", enter);
    scroller.addEventListener("pointerleave", leave);

    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry?.isIntersecting) frame = requestAnimationFrame(tick);
    });
    observer.observe(scroller);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", scrolled);
      scroller.removeEventListener("wheel", hush);
      scroller.removeEventListener("touchstart", hush);
      scroller.removeEventListener("pointerdown", pointerDown);
      scroller.removeEventListener("pointermove", pointerMove);
      scroller.removeEventListener("pointerup", pointerUp);
      scroller.removeEventListener("pointercancel", pointerUp);
      scroller.removeEventListener("click", click, true);
      scroller.removeEventListener("pointerenter", enter);
      scroller.removeEventListener("pointerleave", leave);
    };
  }, [still, idle, strip.length]);

  return (
    <div className="travel ribbon" data-still={still || undefined} data-idle={idle || undefined}>
      <div
        ref={lane}
        className="ribbon-lane"
        aria-hidden={idle || undefined}
        inert={idle || undefined}
        aria-label={idle ? undefined : "Stamps from places I've been. Scroll or swipe to see more."}
        role={idle ? undefined : "region"}
      >
        <ul className="ribbon-track">
          {strip.map((stamp, index) => {
            const copy = index < first || index >= first + stamps.length;
            return (
              <li
                key={`${stampKey(stamp)}-${index}`}
                className="ribbon-cell"
                data-cell
                aria-hidden={copy || undefined}
              >
                <button
                  type="button"
                  className="ribbon-stamp"
                  tabIndex={copy ? -1 : undefined}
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
