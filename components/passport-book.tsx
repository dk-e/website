"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { countryByCode } from "../lib/travel/model";
import { CONTINENT_TOTAL, machineLines, stampPages } from "../lib/travel/passport";
import type { Live, PassportSummary, Stamp } from "../lib/travel/passport";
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

function DataPage({ summary, live }: { summary: PassportSummary; live: Live | null }) {
  const latest = summary.latest && countryByCode.get(summary.latest.country);
  const top = summary.groups[0];
  const [first, second] = machineLines(summary, live);
  return (
    <section className={styles.page} data-kind="data" aria-label="Passport details">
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
  const track = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ first: 0, perView: 1 });
  const pages = stampPages(summary, live);
  const total = pages.length + 1;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      track.current?.scrollTo({ left: 0 });
      track.current?.focus({ preventScroll: true });
    } else if (!open && element.open) element.close();
  }, [open]);

  const measure = useCallback(() => {
    const element = track.current;
    const page = element?.firstElementChild as HTMLElement | null;
    if (!element || !page) return;
    const width = page.offsetWidth;
    setPosition({
      first: Math.round(element.scrollLeft / width),
      perView: Math.max(1, Math.round(element.clientWidth / width)),
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open, measure]);

  function turn(direction: 1 | -1) {
    const element = track.current;
    if (!element) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * element.clientWidth, behavior: reduce ? "auto" : "smooth" });
  }

  function keys(event: KeyboardEvent) {
    if (event.key === "ArrowRight") { event.preventDefault(); turn(1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); turn(-1); }
  }

  const last = Math.min(total, position.first + position.perView);
  const label = position.perView > 1 && last > position.first + 1
    ? `Pages ${position.first + 1}–${last} of ${total}`
    : `Page ${position.first + 1} of ${total}`;

  return (
    <dialog
      ref={dialog}
      className={styles.bookDialog}
      aria-label="Travel passport"
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className={styles.book}>
        <div
          ref={track}
          className={styles.pages}
          tabIndex={0}
          onScroll={measure}
          onKeyDown={keys}
          aria-roledescription="carousel"
          aria-label="Passport pages. Swipe or use the arrow keys to turn."
        >
          <DataPage summary={summary} live={live} />
          {pages.map((page) => (
            <section
              key={`${page.continent}-${page.part}`}
              className={styles.page}
              data-kind="stamps"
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
          ))}
        </div>
      </div>
      <div className={styles.bookControls}>
        <button type="button" onClick={() => turn(-1)} disabled={position.first <= 0} aria-label="Previous page">
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <span aria-live="polite">{label}</span>
        <button type="button" onClick={() => turn(1)} disabled={last >= total} aria-label="Next page">
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <button type="button" className={styles.closeButton} onClick={onClose} aria-label="Close passport">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </dialog>
  );
}
