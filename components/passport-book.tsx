"use client";

import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type {
  CSSProperties,
  KeyboardEvent,
  PointerEvent,
  ReactNode,
} from "react";
import { ChevronLeft, ChevronRight, House } from "lucide-react";
import { countryByCode } from "../lib/travel/model";
import {
  CONTINENT_TOTAL,
  HOME,
  hash,
  machineLines,
  stampFor,
  stampPages,
} from "../lib/travel/passport";
import type {
  Live,
  PassportSummary,
  Stamp,
  StampPage as StampPageData,
} from "../lib/travel/passport";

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

function StampMark({ stamp }: { stamp: Stamp }) {
  const { live, shape } = stamp;
  const rotate = `${stamp.tilt}deg`;
  const code = <span className="stamp-code">{stamp.code}</span>;
  const date = stamp.date && <span className="stamp-sub">{stamp.date}</span>;

  if (live) {
    const pending = live.status === "new";
    return (
      <div
        className="stamp"
        data-shape="live"
        data-pending={pending || undefined}
        data-stale={live.stale || undefined}
        style={{ rotate }}
      >
        <span className="stamp-top">{live.stale ? "Last seen" : "Now in"}</span>
        {code}
        <span className="stamp-sub">{stamp.detail}</span>
        <span className="stamp-sub">{pending ? "Pending" : stamp.date}</span>
      </div>
    );
  }
  if (stamp.upcoming) {
    return (
      <div
        className="stamp"
        data-shape="upcoming"
        style={{ rotate }}
        title={`Upcoming · ${stamp.name}`}
      >
        <span className="stamp-top">Upcoming</span>
        {code}
        {stamp.detail && <span className="stamp-sub">{stamp.detail}</span>}
        {date}
      </div>
    );
  }
  if (stamp.home) {
    return (
      <div
        className="stamp"
        data-shape="home"
        style={{ rotate }}
        title={`Home · ${stamp.detail}`}
      >
        <svg className="roof" viewBox="0 0 26 9" aria-hidden="true">
          <path d="M1 8.5 13 1l12 7.5" />
        </svg>
        <span className="stamp-top">Home</span>
        {code}
        <span className="stamp-sub">{stamp.detail}</span>
      </div>
    );
  }

  const props = {
    className: "stamp",
    "data-shape": shape,
    title: stamp.name,
    style: { rotate, "--ink": `var(--ink-${stamp.ink})` } as CSSProperties,
  };
  if (shape === "block") {
    return (
      <div {...props}>
        <span className="block-top">{code}</span>
        <span className="stamp-sub">
          {stamp.name}
          {stamp.date && <br />}
          {stamp.date}
        </span>
      </div>
    );
  }
  if (shape === "seal") {
    return (
      <div {...props}>
        <span className="seal-inner">
          <span className="stamp-top">{stamp.name}</span>
          {code}
          {date}
        </span>
      </div>
    );
  }
  const inner = (
    <>
      <span className="stamp-top">
        {shape === "arrived" ? (
          <>
            Arrived <span aria-hidden="true">→</span>
          </>
        ) : (
          stamp.name
        )}
      </span>
      {code}
      {stamp.detail && <span className="stamp-sub">{stamp.detail}</span>}
      {date}
    </>
  );
  return (
    <div {...props}>
      {shape === "ring" ? <span className="stamp-ring">{inner}</span> : inner}
    </div>
  );
}

/** Nine seeded flecks, so a page always gets the same ones. */
function flecks(seed: string) {
  let value = hash(seed);
  const random = () =>
    ((value = Math.imul(value ^ (value >>> 15), 2246822507) >>> 0) % 1000) /
    1000;
  return Array.from({ length: 9 }, () => ({
    x: 4 + random() * 92,
    y: 8 + random() * 86,
    turn: random() * 360,
    ink: Math.floor(random() * 6),
  }));
}

/** Ink flecks over a stamp page, shown in dark mode only. */
function Confetti({ seed }: { seed: string }) {
  return (
    <svg
      className="confetti"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {flecks(seed).map(({ x, y, turn, ink }, index) => (
        <path
          key={index}
          d="M0 0q3 -2 7 -1"
          style={{ stroke: `var(--ink-${ink})` }}
          transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)}) scale(.9)`}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

type Side = "left" | "right" | undefined;

/** Opens the place in Apple Maps (and in the browser off Apple devices). */
function appleMaps(city: string, country: string) {
  return `https://maps.apple.com/?q=${encodeURIComponent(`${city}, ${country}`)}`;
}

function HomeField({ here }: { here: boolean }) {
  return (
    <div className="field" data-kind="home" data-here={here || undefined}>
      <span className="field-label">
        <House size={12} strokeWidth={2.4} aria-hidden="true" /> Home
      </span>
      <div className="home-row">
        <a className="field-place" data-small href={appleMaps(HOME.city, HOME.country)} target="_blank" rel="noopener noreferrer">
          {HOME.city}
        </a>
        {here ? (
          <span className="here-now">
            <span className="live-dot" aria-hidden="true" /> Here now
          </span>
        ) : (
          <span>{HOME.country}</span>
        )}
      </div>
      {here && <span>{HOME.country}</span>}
    </div>
  );
}

function DataPage({
  summary,
  live,
  side,
}: {
  summary: PassportSummary;
  live: Live | null;
  side: Side;
}) {
  const latest = summary.latest && countryByCode.get(summary.latest.country);
  const [first, second] = machineLines(summary, live);
  const atHome = live?.status === "home" && !live.stale;
  const away = live && !atHome;
  return (
    <section
      className="page"
      data-kind="data"
      data-side={side}
      aria-label="Passport details"
    >
      <div className="page-head">
        <span className="document-title">Passport</span>
        <span className="page-meta">P · DAN KEENAN</span>
      </div>
      {away && (
        <div
          className="field"
          data-kind="live"
          data-stale={live.stale || undefined}
        >
          <span className="field-label">
            <span className="live-dot" aria-hidden="true" />
            {live.stale
              ? `Last seen · ${londonTime.format(live.at)}`
              : `Current location · ${updatedAgo(live.at)}`}
          </span>
          <a
            className="field-place"
            href={appleMaps(live.city, live.country)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {live.city}
          </a>
          <span>{live.country}</span>
        </div>
      )}
      <HomeField here={atHome} />
      <dl className="document-fields">
        <div>
          <dt>Countries</dt>
          <dd>{summary.visited.length}</dd>
        </div>
        <div>
          <dt>Continents</dt>
          <dd>
            {summary.continents} / {CONTINENT_TOTAL}
          </dd>
        </div>
        <div>
          <dt>Latest stamp</dt>
          <dd data-small>{latest?.name ?? "–"}</dd>
        </div>
        <div>
          <dt>Most stamped</dt>
          <dd data-small>{summary.groups[0]?.continent ?? "–"}</dd>
        </div>
      </dl>
      <p className="machine" aria-hidden="true">
        {first}
        <br />
        {second}
      </p>
    </section>
  );
}

function StampPage({ page, side }: { page: StampPageData; side: Side }) {
  const part = page.parts > 1 ? `${page.part}/${page.parts}` : "";
  return (
    <section
      className="page"
      data-kind="stamps"
      data-side={side}
      aria-label={`${page.continent} stamps${part && `, part ${page.part} of ${page.parts}`}`}
    >
      {page.art && (
        <div
          className="ghost"
          style={
            {
              "--art": `url("/travel-landmarks/${page.art.toLowerCase()}.svg")`,
            } as CSSProperties
          }
          aria-hidden="true"
        />
      )}
      <Confetti seed={`${page.continent}${page.part}`} />
      <div className="page-head">
        <span className="page-meta">
          {page.continent} · {page.count}
          {part && ` · ${part}`}
        </span>
      </div>
      <div className="stamp-grid">
        {page.stamps.map((stamp) => (
          <div
            key={
              stamp.upcoming
                ? `upcoming-${stamp.upcoming}`
                : `${stamp.code}${stamp.live ? "-live" : ""}`
            }
            className="stamp-cell"
          >
            <StampMark stamp={stamp} />
          </div>
        ))}
      </div>
    </section>
  );
}

/** Book width at which two pages fit side by side. */
const SPREAD_WIDTH = 520;
/** Trackpad swipe distance that turns a page. */
const SWIPE = 40;
/** Pointer travel before a drag starts. */
const DRAG_START = 8;

const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

type Turn = { dir: 1 | -1; p: number; frame?: number | undefined };
type Drag = {
  x: number;
  y: number;
  id: number;
  active: boolean;
  dx: number;
  t: number;
  speed: number;
};

export default function PassportBook({
  summary,
  live,
}: {
  summary: PassportSummary;
  live: Live | null;
}) {
  const spread = useRef<HTMLDivElement>(null);
  const turnRef = useRef<Turn | null>(null);
  const drag = useRef<Drag | null>(null);
  const [perView, setPerView] = useState<1 | 2>(1);
  const [first, setFirst] = useState(0);
  const [turning, setTurning] = useState<1 | -1 | null>(null);

  const stamps = stampPages(summary, live);
  const total = stamps.length + 1;
  const start = Math.floor(Math.min(first, total - 1) / perView) * perView;
  const canPrev = start > 0;
  const canNext = start + perView < total;
  const duration = perView === 1 ? 460 : 700;

  useLayoutEffect(() => {
    const element = spread.current;
    if (!element) return;
    const measure = () =>
      setPerView(element.clientWidth >= SPREAD_WIDTH ? 2 : 1);
    measure();
    const observer = new ResizeObserver(() => {
      if (!turnRef.current) measure();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  /**
   * Draws the turn in progress straight to the DOM, since it runs every frame.
   * o: 0 = page lying flat, 1 = turned away.
   */
  function paint() {
    const element = spread.current;
    if (!element) return;
    const turn = turnRef.current;
    const o = turn ? (turn.dir === 1 ? turn.p : 1 - turn.p) : 0;

    if (perView === 1) {
      // The top sheet slides off left over the next one. 2D only: mobile Safari draws it reliably.
      const moving = turn ? start + (turn.dir === 1 ? 0 : -1) : -1;
      const under = turn ? start + (turn.dir === 1 ? 1 : 0) : -1;
      element
        .querySelectorAll<HTMLElement>("[data-sheet]")
        .forEach((sheet, index) => {
          const isMoving = index === moving;
          sheet.style.visibility =
            index === start || isMoving || index === under
              ? "visible"
              : "hidden";
          sheet.style.zIndex = isMoving
            ? "3"
            : index === start && !turn
              ? "2"
              : index === under
                ? "1"
                : "0";
          sheet.style.transform = isMoving
            ? `translate3d(${(-o * 112).toFixed(2)}%, ${(-o * 10).toFixed(1)}px, 0) rotate(${(-o * 6).toFixed(2)}deg)`
            : "";
          sheet.style.setProperty(
            "--lift",
            isMoving ? Math.min(1, o * 4).toFixed(3) : "0",
          );
          sheet.style.setProperty(
            "--dim",
            index === under ? ((1 - o) * 0.3).toFixed(3) : "0",
          );
        });
      return;
    }

    const leaf = element.querySelector<HTMLElement>("[data-leaf]");
    const cast = element.querySelector<HTMLElement>("[data-cast]");
    if (!leaf || !cast) return;
    leaf.style.transform = `rotateY(${(-180 * o).toFixed(2)}deg)`;
    leaf.style.setProperty(
      "--shade",
      (Math.sin(Math.PI * o) * 0.55).toFixed(3),
    );
    cast.style.setProperty(
      "--cast",
      (Math.sin(Math.PI * Math.min(o, 0.5)) * (1 - o) * 0.9).toFixed(3),
    );
  }

  useLayoutEffect(paint);

  function begin(direction: 1 | -1) {
    if (turnRef.current || (direction === 1 ? !canNext : !canPrev))
      return false;
    turnRef.current = { dir: direction, p: 0 };
    setTurning(direction);
    return true;
  }

  function settle(target: 0 | 1) {
    const turn = turnRef.current;
    if (!turn) return;
    if (turn.frame) cancelAnimationFrame(turn.frame);
    const from = turn.p;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const time = reduce ? 0 : duration * Math.abs(target - from) + 120;
    const began = performance.now();
    const step = (now: number) => {
      const k = time ? Math.min(1, (now - began) / time) : 1;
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

  function flip(direction: 1 | -1) {
    if (begin(direction)) settle(1);
  }

  // A trackpad swipe is a stream of wheel events; lock until it stops so one swipe turns one page.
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
      quiet = setTimeout(() => {
        travel = 0;
        locked = false;
      }, 160);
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

  useEffect(
    () => () => {
      const frame = turnRef.current?.frame;
      if (frame) cancelAnimationFrame(frame);
    },
    [],
  );

  function pointerDown(event: PointerEvent) {
    if (
      turnRef.current ||
      (event.pointerType === "mouse" && event.button !== 0)
    )
      return;
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      id: event.pointerId,
      active: false,
      dx: 0,
      t: event.timeStamp,
      speed: 0,
    };
  }

  function pointerMove(event: PointerEvent) {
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
    // Smoothed px/ms, so a flick at the end counts.
    const elapsed = Math.max(1, event.timeStamp - current.t);
    current.speed = current.speed * 0.4 + ((dx - current.dx) / elapsed) * 0.6;
    current.dx = dx;
    current.t = event.timeStamp;
    const travel =
      (spread.current?.clientWidth ?? 1) * (perView === 2 ? 0.9 : 1.12);
    turn.p = Math.max(0, Math.min(1, (turn.dir === 1 ? -dx : dx) / travel));
    paint();
  }

  function pointerEnd(event: PointerEvent) {
    const current = drag.current;
    drag.current = null;
    const turn = turnRef.current;
    if (!current?.active || !turn) return;
    const stalled = event.timeStamp - current.t > 120;
    const fling = stalled ? 0 : turn.dir === 1 ? -current.speed : current.speed;
    settle(fling < -0.3 ? 0 : turn.p > 0.4 || fling > 0.4 ? 1 : 0);
  }

  function keys(event: KeyboardEvent) {
    const direction =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!direction) return;
    event.preventDefault();
    flip(direction);
  }

  function page(index: number, side: Side) {
    const data = stamps[index - 1];
    return (
      <>
        {index === 0 ? (
          <DataPage summary={summary} live={live} side={side} />
        ) : data ? (
          <StampPage page={data} side={side} />
        ) : (
          <div className="page" data-side={side} />
        )}
        {index >= 0 && index < total && (
          <span className="page-number" aria-hidden="true">
            {index + 1}
          </span>
        )}
      </>
    );
  }

  let content;
  if (perView === 1) {
    content = Array.from({ length: total }, (_, index) => (
      <div
        key={index}
        className="sheet"
        data-sheet
        aria-hidden={index !== start || undefined}
        inert={index !== start || undefined}
      >
        {page(index, undefined)}
        <div className="sheet-dim" />
      </div>
    ));
  } else {
    // Mid-turn the pages beneath show the destination; the leaf carries the page it lifts and the one it lays down.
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
          <div key={`${slot}-${index}`} className="slot">
            {page(index, slot === 0 ? "left" : "right")}
          </div>
        ))}
        {leaf && (
          <>
            <div className="cast" data-cast />
            <div className="leaf" data-leaf aria-hidden="true" inert>
              <div className="face">{page(leaf[0], "right")}</div>
              <div className="face" data-back>
                {page(leaf[1], "left")}
              </div>
            </div>
          </>
        )}
      </>
    );
  }

  const last = Math.min(total, start + perView);
  const label =
    last > start + 1
      ? `Pages ${start + 1}–${last} of ${total}`
      : `Page ${start + 1} of ${total}`;

  return (
    <div className="passport">
      <div className="book">
        <div
          ref={spread}
          className="spread"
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
      <div className="controls">
        <button
          type="button"
          className="turn-button"
          onClick={() => flip(-1)}
          disabled={!canPrev}
          aria-label="Previous page"
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div className="dots" aria-hidden="true">
          {Array.from({ length: Math.ceil(total / perView) }, (_, index) => (
            <span
              key={index}
              data-on={index === start / perView || undefined}
            />
          ))}
        </div>
        <button
          type="button"
          className="turn-button"
          onClick={() => flip(1)}
          disabled={!canNext}
          aria-label="Next page"
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {label}
      </p>
    </div>
  );
}

const SKELETON_STAMPS = ["JP", "TH", "US", "ES", "DE", "AU"].map((code) =>
  stampFor(code, ""),
);

/** Placeholder book while the passport loads, with stamps pressing onto a blurred page. */
export function PassportSkeleton({ children }: { children?: ReactNode }) {
  return (
    <div className="passport">
      <div className="book">
        <div className="skeleton" aria-hidden="true">
          <section className="page" data-kind="data" data-side="left">
            <div className="page-head">
              <span className="document-title">Passport</span>
              <span className="page-meta">P · DAN KEENAN</span>
            </div>
            <div className="field" data-kind="home">
              <span className="bone" style={{ width: "28%" }} />
              <span className="bone" data-big style={{ width: "52%" }} />
            </div>
            <div className="bone-fields">
              {[40, 55, 70, 60].map((width) => (
                <div key={width}>
                  <span className="bone" style={{ width: "45%" }} />
                  <span
                    className="bone"
                    data-big
                    style={{ width: `${width}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="bone-machine">
              <span className="bone" />
              <span className="bone" />
            </div>
          </section>
          <section className="page" data-kind="stamps" data-side="right">
            <div className="page-head">
              <span className="bone" style={{ width: "34%" }} />
            </div>
            <div className="stamp-grid" data-blurred>
              {SKELETON_STAMPS.map((stamp, index) => (
                <div
                  key={stamp.code}
                  className="stamp-cell"
                  style={{ "--i": index } as CSSProperties}
                >
                  <StampMark stamp={stamp} />
                </div>
              ))}
            </div>
          </section>
        </div>
        {children && <div className="skeleton-message">{children}</div>}
      </div>
      <div className="controls" aria-hidden="true">
        <button type="button" className="turn-button" disabled tabIndex={-1}>
          <ChevronLeft size={20} />
        </button>
        <div className="dots">
          <span data-on />
          <span />
          <span />
        </div>
        <button type="button" className="turn-button" disabled tabIndex={-1}>
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}
