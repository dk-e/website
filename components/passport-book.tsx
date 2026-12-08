"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode, KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { ChevronLeft, ChevronRight, House } from "lucide-react";
import { countryByCode } from "../lib/travel/model";
import { CONTINENT_TOTAL, HOME, machineLines, stampPages } from "../lib/travel/passport";
import type { Live, PassportSummary, Stamp, StampPage as StampPageData } from "../lib/travel/passport";
import styles from "./passport.module.css";

const relative = new Intl.RelativeTimeFormat("en-GB", { numeric: "auto" });

export function updatedAgo(at: number, now = Date.now()) {
  const minutes = Math.round((at - now) / 60_000);
  if (minutes > -1) return "just now";
  if (minutes > -60) return relative.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours > -24) return relative.format(hours, "hour");
  return relative.format(Math.round(hours / 24), "day");
}

export function asOf(at: number) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/London",
  }).format(new Date(at));
}

function hash(text: string) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

const SHAPES = ["oval", "ring", "arrived", "arch", "double", "block", "seal"] as const;

export function StampMark({ stamp }: { stamp: Stamp }) {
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
  if (stamp.home) {
    return (
      <div className={styles.stamp} data-shape="home" style={{ rotate: `${stamp.tilt}deg` }} title={`Home · ${stamp.detail}`}>
        <svg className={styles.roof} viewBox="0 0 26 9" aria-hidden="true">
          <path d="M1 8.5 13 1l12 7.5" />
        </svg>
        <span className={styles.stampTop}>Home</span>
        <span className={styles.stampCode}>{stamp.code}</span>
        <span className={styles.stampSub}>{stamp.detail}</span>
      </div>
    );
  }
  const shape = SHAPES[stamp.shape % SHAPES.length];
  const props = {
    className: styles.stamp,
    "data-shape": shape,
    "data-ink": stamp.ink,
    style: { rotate: `${stamp.tilt}deg` },
    title: stamp.name,
  };
  if (shape === "block") {
    return (
      <div {...props}>
        <span className={styles.blockTop}><span className={styles.stampCode}>{stamp.code}</span></span>
        <span className={styles.stampSub}>{stamp.name}{stamp.date && <><br />{stamp.date}</>}</span>
      </div>
    );
  }
  if (shape === "seal") {
    return (
      <div {...props}>
        <span className={styles.sealInner}>
          <span className={styles.stampTop}>{stamp.name}</span>
          <span className={styles.stampCode}>{stamp.code}</span>
          {stamp.date && <span className={styles.stampSub}>{stamp.date}</span>}
        </span>
      </div>
    );
  }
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
  return <div {...props}>{shape === "ring" ? <span className={styles.stampRing}>{inner}</span> : inner}</div>;
}

/** A few ink flecks scattered over a stamp page; only shown in dark mode. */
function Confetti({ seed }: { seed: string }) {
  let value = hash(seed);
  const random = () => ((value = Math.imul(value ^ (value >>> 15), 2246822507) >>> 0) % 1000) / 1000;
  const flecks = Array.from({ length: 9 }, () => ({
    x: 4 + random() * 92,
    y: 8 + random() * 86,
    turn: random() * 360,
    ink: Math.floor(random() * 6),
  }));
  return (
    <svg className={styles.confetti} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {flecks.map((fleck, index) => (
        <path
          key={index}
          d="M0 0q3 -2 7 -1"
          data-ink={fleck.ink}
          transform={`translate(${fleck.x.toFixed(1)} ${fleck.y.toFixed(1)}) rotate(${fleck.turn.toFixed(0)}) scale(.9)`}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

type Side = "left" | "right" | undefined;

function PageNumber({ index }: { index: number }) {
  return <span className={styles.pageNumber} aria-hidden="true">{index + 1}</span>;
}

function HomeField({ here }: { here: boolean }) {
  return (
    <div className={styles.field} data-kind="home" data-here={here || undefined}>
      <span className={styles.fieldLabel}><House size={12} strokeWidth={2.4} aria-hidden="true" /> Home</span>
      <div className={styles.homeRow}>
        <span className={styles.fieldPlace} data-small>{HOME.city}</span>
        {here
          ? <span className={styles.hereNow}><span className={styles.liveDot} aria-hidden="true" /> Here now</span>
          : <span>{HOME.country}</span>}
      </div>
      {here && <span>{HOME.country}</span>}
    </div>
  );
}

function DataPage({ summary, live, side }: { summary: PassportSummary; live: Live | null; side: Side }) {
  const latest = summary.latest && countryByCode.get(summary.latest.country);
  const top = summary.groups[0];
  const [first, second] = machineLines(summary, live);
  const atHome = live?.status === "home" && !live.stale;
  const away = live && !atHome;
  return (
    <section className={styles.page} data-kind="data" data-side={side} aria-label="Passport details">
      <div className={styles.pageHead}>
        <span className={styles.documentTitle}>Travel document</span>
        <span className={styles.pageMeta}>P · DAN</span>
      </div>
      {away && (
        <div className={styles.field} data-kind="live" data-stale={live.stale || undefined}>
          <span className={styles.fieldLabel}>
            <span className={styles.liveDot} aria-hidden="true" />
            {live.stale ? `Last seen · ${asOf(live.at)}` : `Current location · ${updatedAgo(live.at)}`}
          </span>
          <a
            className={styles.fieldPlace}
            href={`https://maps.apple.com/?q=${encodeURIComponent(`${live.city}, ${live.country}`)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {live.city}
          </a>
          <span>{live.country}</span>
        </div>
      )}
      <HomeField here={atHome} />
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
      {page.art && (
        <div
          className={styles.ghost}
          style={{ "--art": `url("/travel-landmarks/${page.art.toLowerCase()}.svg")` } as CSSProperties}
          aria-hidden="true"
        />
      )}
      <Confetti seed={`${page.continent}${page.part}`} />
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

/** Two pages side by side once the book is at least this wide. */
const SPREAD_WIDTH = 520;
/** Horizontal travel, in pixels, that turns a page on a trackpad swipe or starts a drag. */
const SWIPE = 40;
const DRAG_START = 8;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type Turn = { dir: 1 | -1; p: number; frame?: number | undefined };

export default function PassportBook({ summary, live }: { summary: PassportSummary; live: Live | null }) {
  const spread = useRef<HTMLDivElement>(null);
  const turnRef = useRef<Turn | null>(null);
  const drag = useRef<{ x: number; y: number; id: number; active: boolean; dx: number; t: number; speed: number } | null>(null);
  const [perView, setPerView] = useState<1 | 2>(1);
  const [first, setFirst] = useState(0);
  const [turning, setTurning] = useState<1 | -1 | null>(null);

  const stamps = stampPages(summary, live);
  const total = stamps.length + 1;
  const start = Math.floor(Math.min(first, total - 1) / perView) * perView;
  const canPrev = start > 0;
  const canNext = start + perView < total;

  useLayoutEffect(() => {
    const element = spread.current;
    if (!element) return;
    const measure = () => setPerView(element.clientWidth >= SPREAD_WIDTH ? 2 : 1);
    measure();
    const observer = new ResizeObserver(() => { if (!turnRef.current) measure(); });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  /**
   * Positions whatever is moving for the current progress. Runs every animation
   * frame, so it writes styles straight to the DOM instead of re-rendering.
   * o is how far the moving page has gone: 0 lying in place, 1 turned away.
   */
  function paint() {
    const element = spread.current;
    if (!element) return;
    const turn = turnRef.current;
    const o = turn ? (turn.dir === 1 ? turn.p : 1 - turn.p) : 0;

    if (perView === 1) {
      // Phone: the top page slides off to the left, lifting and tilting a little, over
      // the next page already lying underneath. Going back slides the previous page in
      // over the current one. Flat 2D transforms only, which mobile Safari draws reliably.
      const sheets = [...element.querySelectorAll<HTMLElement>("[data-sheet]")];
      const moving = turn ? start + (turn.dir === 1 ? 0 : -1) : -1;
      const under = turn ? start + (turn.dir === 1 ? 1 : 0) : -1;
      sheets.forEach((sheet, index) => {
        const shown = index === start || index === moving || index === under;
        sheet.style.visibility = shown ? "visible" : "hidden";
        sheet.style.zIndex = index === moving ? "3" : index === start && !turn ? "2" : index === under ? "1" : "0";
        sheet.style.transform = index === moving
          ? `translate3d(${(-o * 112).toFixed(2)}%, ${(-o * 10).toFixed(1)}px, 0) rotate(${(-o * 6).toFixed(2)}deg)`
          : "";
        sheet.style.setProperty("--lift", index === moving ? Math.min(1, o * 4).toFixed(3) : "0");
        sheet.style.setProperty("--dim", index === under ? ((1 - o) * 0.3).toFixed(3) : "0");
      });
      return;
    }

    // Two pages: the leaf turns on the spine, a page on each face.
    const leaf = element.querySelector<HTMLElement>("[data-leaf]");
    const cast = element.querySelector<HTMLElement>("[data-cast]");
    if (!leaf || !cast) return;
    leaf.style.transform = `rotateY(${(-180 * o).toFixed(2)}deg)`;
    leaf.style.setProperty("--shade", (Math.sin(Math.PI * o) * 0.55).toFixed(3));
    cast.style.setProperty("--cast", (Math.sin(Math.PI * Math.min(o, 0.5)) * (1 - o) * 0.9).toFixed(3));
  }

  useLayoutEffect(paint);

  function begin(direction: 1 | -1) {
    if (turnRef.current || (direction === 1 ? !canNext : !canPrev)) return false;
    turnRef.current = { dir: direction, p: 0 };
    setTurning(direction);
    return true;
  }

  function settle(target: 0 | 1, perUnit: number) {
    const turn = turnRef.current;
    if (!turn) return;
    if (turn.frame) cancelAnimationFrame(turn.frame);
    const from = turn.p;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduce ? 0 : perUnit * Math.abs(target - from) + 120;
    const began = performance.now();
    const step = (now: number) => {
      const k = duration ? Math.min(1, (now - began) / duration) : 1;
      turn.p = from + (target - from) * ease(k);
      paint();
      if (k < 1) {
        turn.frame = requestAnimationFrame(step);
        return;
      }
      turnRef.current = null;
      if (target === 1) setFirst(start + turn.dir * perView);
      setTurning(null);
    };
    turn.frame = requestAnimationFrame(step);
  }

  const duration = perView === 1 ? 460 : 700;

  function flip(direction: 1 | -1) {
    if (begin(direction)) settle(1, duration);
  }

  // Trackpads report a horizontal swipe as a stream of wheel events, momentum included.
  // One swipe turns one page: the gesture stays locked until the events stop.
  const swipeTurn = useEffectEvent((direction: 1 | -1) => flip(direction));
  useEffect(() => {
    const element = spread.current;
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

  useEffect(() => () => {
    const frame = turnRef.current?.frame;
    if (frame) cancelAnimationFrame(frame);
  }, []);

  // Dragging: the page follows the pointer, then finishes the turn or falls back.
  function pointerDown(event: ReactPointerEvent) {
    if (turnRef.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId, active: false, dx: 0, t: event.timeStamp, speed: 0 };
  }

  function pointerMove(event: ReactPointerEvent) {
    const current = drag.current;
    if (!current || event.pointerId !== current.id) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!current.active) {
      if (Math.abs(dx) < DRAG_START) return;
      if (Math.abs(dy) > Math.abs(dx) || !begin(dx < 0 ? 1 : -1)) {
        drag.current = null;
        return;
      }
      current.active = true;
      spread.current?.setPointerCapture(event.pointerId);
    }
    const turn = turnRef.current;
    if (!turn) return;
    // Pointer speed in px/ms, smoothed over the last few moves, so a flick at the end counts.
    const elapsed = Math.max(1, event.timeStamp - current.t);
    current.speed = current.speed * 0.4 + ((dx - current.dx) / elapsed) * 0.6;
    current.dx = dx;
    current.t = event.timeStamp;
    const travel = (spread.current?.clientWidth ?? 1) * (perView === 2 ? 0.9 : 1.12);
    turn.p = Math.max(0, Math.min(1, (turn.dir === 1 ? -dx : dx) / travel));
    paint();
  }

  function pointerEnd(event: ReactPointerEvent) {
    const current = drag.current;
    drag.current = null;
    const turn = turnRef.current;
    if (!current?.active || !turn) return;
    const stalled = event.timeStamp - current.t > 120;
    const fling = stalled ? 0 : turn.dir === 1 ? -current.speed : current.speed;
    settle(fling < -0.3 ? 0 : turn.p > 0.4 || fling > 0.4 ? 1 : 0, duration);
  }

  function keys(event: KeyboardEvent) {
    if (event.key === "ArrowRight") { event.preventDefault(); flip(1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); flip(-1); }
  }

  function page(index: number, side: Side) {
    if (index === 0) return <DataPage summary={summary} live={live} side={side} />;
    const data = index > 0 ? stamps[index - 1] : undefined;
    return data ? <StampPage page={data} side={side} /> : <div className={styles.page} data-side={side} />;
  }

  function numbered(index: number, side: Side) {
    return <>{page(index, side)}{index >= 0 && index < total && <PageNumber index={index} />}</>;
  }

  let content;
  if (perView === 1) {
    content = Array.from({ length: total }, (_, index) => (
      <div
        key={index}
        className={styles.sheet}
        data-sheet
        aria-hidden={index !== start || undefined}
        inert={index !== start || undefined}
      >
        {numbered(index, undefined)}
        <div className={styles.sheetDim} />
      </div>
    ));
  } else {
    // While a page turns, the pages beneath already show where it is going, and the
    // turning leaf carries the page it lifts off on its front and the one it lays down on its back.
    let beneath = [start, start + 1];
    let leaf: [number, number] | null = null;
    if (turning === 1) {
      beneath = [start, start + 3];
      leaf = [start + 1, start + 2];
    } else if (turning === -1) {
      beneath = [start - 2, start + 1];
      leaf = [start - 1, start];
    }
    content = (
      <>
        {beneath.map((index, slot) => (
          <div key={`${slot}-${index}`} className={styles.slot}>
            {numbered(index, slot === 0 ? "left" : "right")}
          </div>
        ))}
        {leaf && (
          <>
            <div className={styles.cast} data-cast />
            <div className={styles.leaf} data-leaf aria-hidden="true" inert>
              <div className={styles.face}>{numbered(leaf[0], "right")}</div>
              <div className={styles.face} data-back>{numbered(leaf[1], "left")}</div>
            </div>
          </>
        )}
      </>
    );
  }

  const spreads = Math.ceil(total / perView);
  const last = Math.min(total, start + perView);
  const label = last > start + 1 ? `Pages ${start + 1}–${last} of ${total}` : `Page ${start + 1} of ${total}`;

  return (
    <div className={styles.passport}>
      <div className={styles.book}>
        <div
          ref={spread}
          className={styles.spread}
          data-pages={perView}
          tabIndex={0}
          aria-roledescription="carousel"
          aria-label="Travel passport. Swipe, drag or use the arrow keys to turn the pages."
          onKeyDown={keys}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerEnd}
          onPointerCancel={pointerEnd}
        >
          {content}
        </div>
      </div>
      <div className={styles.controls}>
        <button type="button" className={styles.turnButton} onClick={() => flip(-1)} disabled={!canPrev} aria-label="Previous page">
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div className={styles.dots} aria-hidden="true">
          {Array.from({ length: spreads }, (_, index) => (
            <span key={index} data-on={index === start / perView || undefined} />
          ))}
        </div>
        <button type="button" className={styles.turnButton} onClick={() => flip(1)} disabled={!canNext} aria-label="Next page">
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
      <p className="sr-only" aria-live="polite">{label}</p>
    </div>
  );
}

const SKELETON_STAMPS: Stamp[] = [
  { code: "JP", name: "Japan", detail: "", date: "Apr 2024", shape: 0, ink: 1, tilt: -6 },
  { code: "FR", name: "France", detail: "", date: "Aug 2023", shape: 6, ink: 0, tilt: 8 },
  { code: "TH", name: "Thailand", detail: "", date: "Jan 2025", shape: 5, ink: 3, tilt: 4 },
  { code: "IT", name: "Italy", detail: "", date: "Jun 2022", shape: 1, ink: 2, tilt: -9 },
  { code: "US", name: "United States", detail: "", date: "Oct 2023", shape: 3, ink: 4, tilt: -3 },
  { code: "ES", name: "Spain", detail: "", date: "May 2024", shape: 2, ink: 5, tilt: 7 },
];

/**
 * Stands in for the book while the passport loads: the same cover and page size,
 * with a details page sketched in and stamps pressing onto a blurred page.
 */
export function PassportSkeleton({ children }: { children?: ReactNode }) {
  return (
    <div className={styles.passport}>
      <div className={styles.book}>
        <div className={styles.skeleton} aria-hidden="true">
          <section className={styles.page} data-kind="data" data-side="left">
            <div className={styles.pageHead}>
              <span className={styles.documentTitle}>Travel document</span>
              <span className={styles.pageMeta}>P · DAN</span>
            </div>
            <div className={styles.field} data-kind="home">
              <span className={styles.bone} style={{ width: "28%" }} />
              <span className={styles.bone} data-big style={{ width: "52%" }} />
            </div>
            <div className={styles.boneFields}>
              {[40, 55, 70, 60].map((width, index) => (
                <div key={index}>
                  <span className={styles.bone} style={{ width: "45%" }} />
                  <span className={styles.bone} data-big style={{ width: `${width}%` }} />
                </div>
              ))}
            </div>
            <div className={styles.boneMachine}>
              <span className={styles.bone} />
              <span className={styles.bone} />
            </div>
          </section>
          <section className={styles.page} data-kind="stamps" data-side="right">
            <div className={styles.pageHead}>
              <span className={styles.bone} style={{ width: "34%" }} />
            </div>
            <div className={styles.stampGrid} data-blurred>
              {SKELETON_STAMPS.map((stamp, index) => (
                <div
                  key={stamp.code}
                  className={styles.stampCell}
                  style={{ "--i": index } as CSSProperties}
                >
                  <StampMark stamp={stamp} />
                </div>
              ))}
            </div>
          </section>
        </div>
        {children && <div className={styles.skeletonMessage}>{children}</div>}
      </div>
      <div className={styles.controls} aria-hidden="true">
        <span className={styles.turnButton} data-ghost><ChevronLeft size={20} /></span>
        <div className={styles.dots}><span data-on /><span /><span /></div>
        <span className={styles.turnButton} data-ghost><ChevronRight size={20} /></span>
      </div>
    </div>
  );
}
