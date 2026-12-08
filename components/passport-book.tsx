"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { countryByCode } from "../lib/travel/model";
import { CONTINENT_TOTAL, machineLines, stampPages } from "../lib/travel/passport";
import type { Live, PassportSummary, Stamp, StampPage as StampPageData } from "../lib/travel/passport";
import { asOf, updatedAgo } from "./passport-overview";
import styles from "./passport.module.css";

function StampMark({ stamp }: { stamp: Stamp }) {
  const live = stamp.live;
  if (live) {
    const pending = live.status === "new";
    return (
      <div
        className={styles.stamp}
        data-shape="live"
        data-pending={pending || undefined}
        data-stale={live.stale || undefined}
        style={{ rotate: `${stamp.tilt}deg` }}
      >
        <span className={styles.stampTop}>{live.stale ? "Last seen" : "Now in"}</span>
        <span className={styles.stampCode}>{stamp.code}</span>
        <span className={styles.stampSub}>{stamp.detail}</span>
        <span className={styles.stampSub}>{pending ? "Pending" : stamp.date}</span>
      </div>
    );
  }
  const shape = ["oval", "ring", "arrived", "arch", "double"][stamp.shape];
  const inner = (
    <>
      {shape === "arrived"
        ? <span className={styles.stampTop}>Arrived <span aria-hidden="true">→</span></span>
        : <span className={styles.stampTop}>{stamp.name}</span>}
      <span className={styles.stampCode}>{stamp.code}</span>
      {stamp.detail && <span className={styles.stampSub}>{stamp.detail}</span>}
      {stamp.date && <span className={styles.stampSub}>{stamp.date}</span>}
    </>
  );
  return (
    <div
      className={styles.stamp}
      data-shape={shape}
      data-ink={stamp.ink}
      style={{ rotate: `${stamp.tilt}deg` }}
      title={stamp.name}
    >
      {shape === "ring" ? <span className={styles.stampRing}>{inner}</span> : inner}
    </div>
  );
}

type Side = "left" | "right" | undefined;

function DataPage({ summary, live, side }: { summary: PassportSummary; live: Live | null; side: Side }) {
  const latest = summary.latest && countryByCode.get(summary.latest.country);
  const top = summary.groups[0];
  const [first, second] = machineLines(summary, live);
  return (
    <section className={styles.page} data-kind="data" data-side={side} aria-label="Passport details">
      <div className={styles.pageHead}>
        <span className={styles.documentTitle}>Travel document</span>
        <span className={styles.pageMeta}>P · DAN</span>
      </div>
      {live && (
        <div className={styles.documentLive} data-stale={live.stale || undefined}>
          <span className={styles.documentLiveLabel}>
            <span className={styles.liveDot} aria-hidden="true" />
            {live.stale ? `Last seen · ${asOf(live.at)}` : `Current location · ${updatedAgo(live.at)}`}
          </span>
          <a
            href={`https://maps.apple.com/?q=${encodeURIComponent(`${live.city}, ${live.country}`)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {live.city}
          </a>
          <span>{live.country}</span>
        </div>
      )}
      <dl className={styles.documentFields}>
        <div><dt>Countries</dt><dd>{summary.visited.length}</dd></div>
        <div><dt>Continents</dt><dd>{summary.continents} / {CONTINENT_TOTAL}</dd></div>
        <div><dt>Latest stamp</dt><dd data-small>{latest?.name ?? "–"}</dd></div>
        <div><dt>Most stamped</dt><dd data-small>{top?.continent ?? "–"}</dd></div>
      </dl>
      <p className={styles.machine} aria-hidden="true">{first}<br />{second}</p>
    </section>
  );
}

function StampPage({ page, side }: { page: StampPageData; side: Side }) {
  return (
    <section
      className={styles.page}
      data-kind="stamps"
      data-side={side}
      aria-label={`${page.continent} stamps${page.parts > 1 ? `, part ${page.part} of ${page.parts}` : ""}`}
    >
      <div className={styles.pageHead}>
        <span className={styles.pageMeta}>
          {page.continent} · {page.count}
          {page.parts > 1 && ` · ${page.part}/${page.parts}`}
        </span>
      </div>
      <div className={styles.stampGrid}>
        {page.stamps.map((stamp) => (
          <div key={`${stamp.code}${stamp.live ? "-live" : ""}`} className={styles.stampCell}>
            <StampMark stamp={stamp} />
          </div>
        ))}
      </div>
    </section>
  );
}

// Two pages side by side from this width; the CSS uses the same breakpoint.
const WIDE = "(min-width: 44rem)";

function subscribeWide(callback: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function useWide() {
  return useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false);
}

/** Horizontal travel, in pixels, that turns a page on a trackpad or touch swipe. */
const SWIPE = 40;

export default function PassportBook({
  open,
  onClose,
  summary,
  live,
}: {
  open: boolean;
  onClose: () => void;
  summary: PassportSummary;
  live: Live | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const spread = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [first, setFirst] = useState(0);
  const [turning, setTurning] = useState<1 | -1 | null>(null);
  const perView = useWide() ? 2 : 1;
  const stamps = stampPages(summary, live);
  const total = stamps.length + 1;
  const start = Math.floor(Math.min(first, total - 1) / perView) * perView;
  const canPrev = start > 0;
  const canNext = start + perView < total;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      spread.current?.focus({ preventScroll: true });
    } else if (!open && element.open) element.close();
  }, [open]);

  function turn(direction: 1 | -1) {
    if (turning || (direction === 1 ? !canNext : !canPrev)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setFirst(start + direction * perView);
    else setTurning(direction);
  }

  function finishTurn() {
    if (!turning) return;
    setFirst(start + turning * perView);
    setTurning(null);
  }

  // Trackpads report a horizontal swipe as a stream of wheel events, momentum included.
  // One swipe turns one page: the gesture stays locked until the events stop.
  const swipeTurn = useEffectEvent((direction: 1 | -1) => turn(direction));
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    let travel = 0;
    let locked = false;
    let quiet: ReturnType<typeof setTimeout> | undefined;
    function wheel(event: WheelEvent) {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      clearTimeout(quiet);
      quiet = setTimeout(() => { travel = 0; locked = false; }, 160);
      if (locked) return;
      travel += event.deltaX;
      if (Math.abs(travel) < SWIPE) return;
      locked = true;
      swipeTurn(travel > 0 ? 1 : -1);
    }
    element.addEventListener("wheel", wheel, { passive: false });
    return () => {
      element.removeEventListener("wheel", wheel);
      clearTimeout(quiet);
    };
  }, []);

  function keys(event: KeyboardEvent) {
    if (event.key === "ArrowRight") { event.preventDefault(); turn(1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); turn(-1); }
  }

  function page(index: number, side: Side) {
    if (index === 0) return <DataPage summary={summary} live={live} side={side} />;
    const data = index > 0 ? stamps[index - 1] : undefined;
    return data ? <StampPage page={data} side={side} /> : <div className={styles.page} data-side={side} data-blank />;
  }

  // While a page turns, the pages beneath already show where it is going, and the
  // turning leaf carries the page it lifts off on its front and the one it lays down on its back.
  const sides: Side[] = perView === 2 ? ["left", "right"] : [undefined];
  let beneath = perView === 2 ? [start, start + 1] : [start];
  let leaf: [number, number] | null = null;
  if (turning === 1) {
    beneath = perView === 2 ? [start, start + 3] : [start + 1];
    leaf = perView === 2 ? [start + 1, start + 2] : [start, -1];
  } else if (turning === -1) {
    beneath = perView === 2 ? [start - 2, start + 1] : [start];
    leaf = perView === 2 ? [start - 1, start] : [start - 1, -1];
  }

  const last = Math.min(total, start + perView);
  const label = last > start + 1 ? `Pages ${start + 1}–${last} of ${total}` : `Page ${start + 1} of ${total}`;

  return (
    <dialog
      ref={dialog}
      className={styles.bookDialog}
      aria-label="Travel passport"
      onClose={() => { setFirst(0); setTurning(null); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      onKeyDown={keys}
    >
      <div className={styles.bookTop}>
        <button type="button" className={styles.roundButton} onClick={onClose} aria-label="Close passport">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className={styles.bookStage}>
        <button
          type="button"
          className={styles.roundButton}
          data-turn="prev"
          onClick={() => turn(-1)}
          disabled={!canPrev}
          aria-label="Previous page"
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div className={styles.book}>
          <div
            ref={spread}
            className={styles.spread}
            data-pages={perView}
            tabIndex={0}
            aria-roledescription="carousel"
            aria-label="Passport pages. Swipe or use the arrow keys to turn."
            onPointerDown={(event) => {
              if (event.pointerType !== "mouse") touch.current = { x: event.clientX, y: event.clientY };
            }}
            onPointerUp={(event) => {
              const from = touch.current;
              touch.current = null;
              if (!from) return;
              const dx = event.clientX - from.x;
              if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(event.clientY - from.y) * 1.2) turn(dx < 0 ? 1 : -1);
            }}
            onPointerCancel={() => { touch.current = null; }}
          >
            {beneath.map((index, slot) => (
              <div key={slot} className={styles.slot}>{page(index, sides[slot])}</div>
            ))}
            {leaf && (
              <div
                className={styles.leaf}
                data-turn={turning === 1 ? "next" : "prev"}
                onAnimationEnd={(event) => { if (event.target === event.currentTarget) finishTurn(); }}
                aria-hidden="true"
                inert
              >
                <div className={styles.face}>{page(leaf[0], sides.at(-1))}</div>
                <div className={styles.face} data-back>{page(leaf[1], sides[0])}</div>
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          className={styles.roundButton}
          data-turn="next"
          onClick={() => turn(1)}
          disabled={!canNext}
          aria-label="Next page"
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
      <p className="sr-only" aria-live="polite">{label}</p>
    </dialog>
  );
}
