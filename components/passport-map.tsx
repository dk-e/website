"use client";

import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { ArrowUpRight, Globe2, Info, Minus, Plus, Search, X } from "lucide-react";
import disputedBoundaries from "../data/travel-disputed-boundaries.json";
import shapes from "../data/travel-map.json";
import { countryByCode, flag, formatVisitDate } from "../lib/travel/model";
import type { Visit } from "../lib/travel/model";
import TravelScene from "./travel-scene";
import { travelLandmarks } from "../lib/travel/landmarks";
import styles from "./passport-map.module.css";

type Point = { x: number; y: number };
type View = Point & { zoom: number };

const WORLD = { x: 18, y: 8, width: 687, height: 308 };
const HOME: View = { x: WORLD.x, y: WORLD.y, zoom: 1 };
const MAX_ZOOM = 8;
const DEFAULT_ASPECT = WORLD.height / WORLD.width;
const COUNTRY_ZOOM = 4.6;
const shapeByCode = new Map(shapes.map((shape) => [shape.code, shape]));

function placeLabel(code: string) {
  const shape = shapeByCode.get(code);
  return shape?.disputed ? `${shape.name} · disputed territory` : shape?.name;
}

function viewBox(next: View, aspect: number) {
  return `${next.x} ${next.y} ${WORLD.width / next.zoom} ${WORLD.width * aspect / next.zoom}`;
}

function normalizeSearch(text: string) {
  return text.normalize("NFD").replace(/[\p{Diacritic}’']/gu, "").toLowerCase().trim();
}

const searchAliases: Partial<Record<string, string[]>> = {
  AE: ["uae", "dubai"],
  GB: ["uk", "great britain"],
  SA: ["makkah", "masjid al-haram", "grand mosque"],
  US: ["usa", "united states of america"],
};
const countries = shapes
  .map(({ code, name }) => ({ code, name: countryByCode.get(code)?.name ?? name }))
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((country) => ({
    ...country,
    searchName: normalizeSearch(country.name),
    searchLandmark: normalizeSearch(travelLandmarks[country.code]?.title ?? ""),
    aliases: searchAliases[country.code] ?? [],
  }));

function clampView(view: View, aspect: number): View {
  const viewHeight = WORLD.width * aspect / view.zoom;
  return {
    zoom: view.zoom,
    x: Math.max(WORLD.x, Math.min(view.x, WORLD.x + WORLD.width * (1 - 1 / view.zoom))),
    y: viewHeight >= WORLD.height
      ? WORLD.y + (WORLD.height - viewHeight) / 2
      : Math.max(WORLD.y, Math.min(view.y, WORLD.y + WORLD.height - viewHeight)),
  };
}

const CountryShapes = memo(function CountryShapes({
  visited, selected,
}: { visited: ReadonlySet<string>; selected: string | undefined }) {
  return (
    <>
      <g className={styles.land}>
        {shapes.map(({ code, path }) => (
          <path key={code} data-country={code} d={path}
            data-visited={visited.has(code) || undefined} data-selected={selected === code || undefined}
            vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <path className={styles.disputedBoundaries} d={disputedBoundaries}
        aria-hidden="true" vectorEffect="non-scaling-stroke" />
    </>
  );
});

export default function PassportMap({ visited, visits, latest }: {
  visited: string[];
  visits: Visit[];
  latest: Visit | null;
}) {
  const instructionsId = useId();
  const searchId = useId();
  const map = useRef<SVGSVGElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const object = useRef<HTMLDivElement>(null);
  const aspect = useRef(DEFAULT_ASPECT);
  const searchInput = useRef<HTMLInputElement>(null);
  const visitsCloseButton = useRef<HTMLButtonElement>(null);
  const pickerTrigger = useRef<HTMLButtonElement>(null);
  const resultsList = useRef<HTMLUListElement>(null);
  const view = useRef<View>(HOME);
  const requestedView = useRef<View>(HOME);
  const drawFrame = useRef(0);
  const flightFrame = useRef(0);
  const replay = useRef(0);
  const pointers = useRef(new Map<number, Point>());
  const tap = useRef<Point | null>(null);
  const zoomLimits = useRef({ aboveWorld: false, atLimit: false });
  const [zoom, setZoom] = useState({ aboveWorld: false, atLimit: false });
  const [touchPan, setTouchPan] = useState(false);
  const [destination, setDestination] = useState<{ code: string; point: Point; replay: number }>();
  const [hover, setHover] = useState<string>();
  const [picker, setPicker] = useState<"all" | "visited">();
  const [query, setQuery] = useState("");
  const visitedSet = useMemo(() => new Set(visited), [visited]);
  const recentCountry = latest ? countryByCode.get(latest.country) : undefined;
  const landmark = destination && travelLandmarks[destination.code];
  const credit = landmark?.credit;
  const label = destination && (landmark?.title ?? placeLabel(destination.code));

  const searchTerm = normalizeSearch(query);
  const results = picker === "all" ? (searchTerm
    ? countries.filter(({ code, searchName, searchLandmark, aliases }) =>
        (searchName.includes(searchTerm) || code.toLowerCase() === searchTerm ||
          searchLandmark.includes(searchTerm) || aliases.some((alias) => alias.startsWith(searchTerm))))
    : countries.filter(({ code }) => visitedSet.has(code))) : [];
  const visitBlocks = picker === "visited" ? visited.map((code) => {
    const entries = visits.filter((visit) => visit.country === code);
    const dated = entries.filter((visit) => visit.date).sort((a, b) => b.date.localeCompare(a.date));
    return { code, dated, undated: entries.length - dated.length };
  }).sort((a, b) => (b.dated[0]?.date ?? "").localeCompare(a.dated[0]?.date ?? "")) : [];

  const stopFlight = useCallback(() => {
    if (!flightFrame.current) return;
    cancelAnimationFrame(flightFrame.current);
    flightFrame.current = 0;
    requestedView.current = view.current;
  }, []);

  const positionObject = useCallback((element: HTMLDivElement | null, current: View) => {
    if (!element) return;
    const x = (Number(element.dataset.x) - current.x) * current.zoom / WORLD.width;
    const y = (Number(element.dataset.y) - current.y) * current.zoom / (WORLD.width * aspect.current);
    element.style.setProperty("--anchor-x", `${x * 100}%`);
    element.style.setProperty("--anchor-y", `${y * 100}%`);
    element.style.visibility = x < 0 || x > 1 || y < 0 || y > 1 ? "hidden" : "visible";
  }, []);

  const attachObject = useCallback((element: HTMLDivElement | null) => {
    object.current = element;
    positionObject(element, view.current);
  }, [positionObject]);

  const writeView = useCallback((next: View) => {
    view.current = next;
    map.current?.setAttribute("viewBox", viewBox(next, aspect.current));
    positionObject(object.current, next);
    const aboveWorld = next.zoom > 1;
    const atLimit = next.zoom === MAX_ZOOM;
    if (zoomLimits.current.aboveWorld !== aboveWorld || zoomLimits.current.atLimit !== atLimit) {
      zoomLimits.current = { aboveWorld, atLimit };
      setZoom(zoomLimits.current);
    }
  }, [positionObject]);

  const queueView = useCallback((next: View) => {
    requestedView.current = clampView(next, aspect.current);
    if (drawFrame.current) return;
    drawFrame.current = requestAnimationFrame(() => {
      drawFrame.current = 0;
      writeView(requestedView.current);
    });
  }, [writeView]);

  const moveTo = (target: View, onArrival?: () => void) => {
    stopFlight();
    cancelAnimationFrame(drawFrame.current);
    drawFrame.current = 0;
    const end = clampView(target, aspect.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      requestedView.current = end;
      writeView(end);
      onArrival?.();
      return;
    }
    const start = view.current;
    const startedAt = performance.now();
    const step = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - startedAt) / 350));
      const eased = 1 - (1 - progress) ** 3;
      const next = progress === 1 ? end : {
        x: start.x + (end.x - start.x) * eased,
        y: start.y + (end.y - start.y) * eased,
        zoom: 1 / ((1 - eased) / start.zoom + eased / end.zoom),
      };
      writeView(next);
      flightFrame.current = progress < 1 ? requestAnimationFrame(step) : 0;
      if (progress === 1) onArrival?.();
    };
    requestedView.current = end;
    flightFrame.current = requestAnimationFrame(step);
  };

  const zoomedView = useCallback((source: Point, factor: number, destination = source) => {
    const rect = map.current?.getBoundingClientRect();
    const current = requestedView.current;
    if (!rect?.width || !rect.height || !Number.isFinite(factor) || factor <= 0) return current;
    const nextZoom = Math.max(1, Math.min(MAX_ZOOM, current.zoom * factor));
    return {
      zoom: nextZoom,
      x: current.x + ((source.x - rect.left) / rect.width) * WORLD.width / current.zoom
        - ((destination.x - rect.left) / rect.width) * WORLD.width / nextZoom,
      y: current.y + ((source.y - rect.top) / rect.height) * WORLD.width * aspect.current / current.zoom
        - ((destination.y - rect.top) / rect.height) * WORLD.width * aspect.current / nextZoom,
    };
  }, []);

  useEffect(() => {
    const svg = map.current;
    if (!svg) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry?.contentRect.width || !entry.contentRect.height) return;
      const nextAspect = entry.contentRect.height / entry.contentRect.width;
      const current = view.current;
      const centerY = current.y + WORLD.width * aspect.current / (2 * current.zoom);
      stopFlight();
      cancelAnimationFrame(drawFrame.current);
      drawFrame.current = 0;
      aspect.current = nextAspect;
      const next = clampView({
        ...current,
        y: centerY - WORLD.width * nextAspect / (2 * current.zoom),
      }, nextAspect);
      requestedView.current = next;
      writeView(next);
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, [stopFlight, writeView]);

  useEffect(() => {
    const svg = map.current;
    if (!svg) return;

    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      stopFlight();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? svg.clientHeight : 1);
      queueView(zoomedView({ x: event.clientX, y: event.clientY }, Math.exp(-delta * .008)));
    };
    let previousScale = 1;
    const gestureStart = (event: Event) => {
      event.preventDefault();
      previousScale = 1;
      tap.current = null;
      stopFlight();
    };
    const gestureChange = (event: Event) => {
      event.preventDefault();
      const gesture = event as Event & { scale: number; clientX?: number; clientY?: number };
      if (pointers.current.size < 2) {
        const rect = svg.getBoundingClientRect();
        queueView(zoomedView({
          x: gesture.clientX ?? rect.left + rect.width / 2,
          y: gesture.clientY ?? rect.top + rect.height / 2,
        }, gesture.scale / previousScale));
      }
      previousScale = gesture.scale;
    };

    svg.addEventListener("wheel", wheel, { passive: false });
    svg.addEventListener("gesturestart", gestureStart, { passive: false });
    svg.addEventListener("gesturechange", gestureChange, { passive: false });
    return () => {
      svg.removeEventListener("wheel", wheel);
      svg.removeEventListener("gesturestart", gestureStart);
      svg.removeEventListener("gesturechange", gestureChange);
      cancelAnimationFrame(drawFrame.current);
      drawFrame.current = 0;
      stopFlight();
    };
  }, [queueView, stopFlight, zoomedView]);

  useEffect(() => {
    if (picker === "all") searchInput.current?.focus({ preventScroll: true });
    if (picker === "visited") visitsCloseButton.current?.focus({ preventScroll: true });
  }, [picker]);

  function closePicker() {
    setPicker(undefined);
    requestAnimationFrame(() => pickerTrigger.current?.focus({ preventScroll: true }));
  }

  function showLandmark(code: string, point: Point) {
    setHover(undefined);
    setDestination({ code, point, replay: ++replay.current });
  }

  function pickCountry(code: string) {
    const anchor = shapeByCode.get(code)?.anchor;
    if (!anchor) return;
    stopFlight();
    setDestination(undefined);
    setHover(undefined);
    closePicker();

    const point = { x: anchor[0]!, y: anchor[1]! };
    const current = view.current;
    const width = WORLD.width / current.zoom;
    const height = width * aspect.current;
    if (current.zoom >= COUNTRY_ZOOM && point.x >= current.x && point.x <= current.x + width &&
        point.y >= current.y && point.y <= current.y + height) {
      showLandmark(code, point);
    } else {
      const zoom = Math.max(COUNTRY_ZOOM, current.zoom);
      moveTo({
        zoom,
        x: point.x - WORLD.width / (2 * zoom),
        y: point.y - WORLD.width * aspect.current / (2 * zoom),
      }, () => showLandmark(code, point));
    }
  }

  function showWorld() {
    setTouchPan(false);
    moveTo(HOME);
  }

  function trackHover(event: ReactPointerEvent<SVGSVGElement>) {
    if (picker || event.pointerType !== "mouse" || pointers.current.size) return;
    const art = object.current;
    const bounds = art?.style.visibility === "visible" ? art.getBoundingClientRect() : undefined;
    if (bounds && event.clientX >= bounds.left && event.clientX <= bounds.right &&
        event.clientY >= bounds.top && event.clientY <= bounds.bottom) {
      setHover(undefined);
      return;
    }
    const code = (event.target as Element).getAttribute("data-country") ?? undefined;
    setHover(code);
    const rect = event.currentTarget.getBoundingClientRect();
    viewport.current?.style.setProperty("--hover-x", `${event.clientX - rect.left}px`);
    viewport.current?.style.setProperty("--hover-y", `${event.clientY - rect.top}px`);
  }

  function pointerDown(event: ReactPointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || pointers.current.size >= 2) return;
    stopFlight();
    if (!drawFrame.current) requestedView.current = view.current;
    const point = { x: event.clientX, y: event.clientY };
    tap.current = pointers.current.size === 0 ? point : null;
    pointers.current.set(event.pointerId, point);
    setHover(undefined);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function pointerMove(event: ReactPointerEvent<SVGSVGElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) {
      trackHover(event);
      return;
    }
    const next = { x: event.clientX, y: event.clientY };
    if (tap.current && Math.hypot(next.x - tap.current.x, next.y - tap.current.y) <= 5) return;
    tap.current = null;
    const second = pointers.current.size === 2
      ? [...pointers.current.entries()].find(([id]) => id !== event.pointerId)?.[1]
      : undefined;
    pointers.current.set(event.pointerId, next);
    if (second) {
      if (event.pointerType === "touch") setTouchPan(true);
      const distance = Math.hypot(previous.x - second.x, previous.y - second.y);
      if (distance > 0) queueView(zoomedView(
        { x: (previous.x + second.x) / 2, y: (previous.y + second.y) / 2 },
        Math.hypot(next.x - second.x, next.y - second.y) / distance,
        { x: (next.x + second.x) / 2, y: (next.y + second.y) / 2 },
      ));
      return;
    }
    const current = requestedView.current;
    if (current.zoom === 1) return;
    const rect = event.currentTarget.getBoundingClientRect();
    queueView({
      ...current,
      x: current.x - (next.x - previous.x) * WORLD.width / (rect.width * current.zoom),
      y: current.y - (next.y - previous.y) * WORLD.width * aspect.current / (rect.height * current.zoom),
    });
  }

  function pointerCancel(event: ReactPointerEvent<SVGSVGElement>) {
    if (pointers.current.delete(event.pointerId)) tap.current = null;
  }

  function pointerUp(event: ReactPointerEvent<SVGSVGElement>) {
    const isTap = tap.current && pointers.current.has(event.pointerId) &&
      Math.hypot(event.clientX - tap.current.x, event.clientY - tap.current.y) <= 5;
    pointerCancel(event);
    if (!isTap) return;
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const code = target?.getAttribute("data-country");
    if (!target || !event.currentTarget.contains(target)) return;
    if (!code) {
      setDestination(undefined);
      return;
    }
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    showLandmark(code, point);
  }

  function zoomHere(factor: number) {
    const rect = map.current?.getBoundingClientRect();
    if (rect) moveTo(zoomedView({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }, factor));
  }

  function mapKeys(event: KeyboardEvent<SVGSVGElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const current = requestedView.current;
    const dx = WORLD.width * .1 / current.zoom;
    const dy = WORLD.width * aspect.current * .1 / current.zoom;
    switch (event.key) {
      case "+": case "=": zoomHere(1.5); break;
      case "-": case "_": zoomHere(1 / 1.5); break;
      case "0": showWorld(); break;
      case "Escape":
        if (destination) setDestination(undefined);
        else showWorld();
        break;
      case "ArrowLeft": moveTo({ ...current, x: current.x - dx }); break;
      case "ArrowRight": moveTo({ ...current, x: current.x + dx }); break;
      case "ArrowUp": moveTo({ ...current, y: current.y - dy }); break;
      case "ArrowDown": moveTo({ ...current, y: current.y + dy }); break;
      default: return;
    }
    event.preventDefault();
  }

  function pickerKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closePicker();
      return;
    }
    if (event.key === "Enter" && event.target === searchInput.current && results[0]) {
      event.preventDefault();
      pickCountry(results[0].code);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const buttons = Array.from(resultsList.current?.querySelectorAll("button") ?? []);
    if (!buttons.length) return;
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "ArrowDown" ? buttons[index + 1] : buttons[index - 1];
    (next ?? (picker === "visited" ? visitsCloseButton.current : searchInput.current))?.focus();
    event.preventDefault();
  }

  const openPicker = (mode: "all" | "visited", trigger: HTMLButtonElement) => {
    pickerTrigger.current = trigger;
    setQuery("");
    setPicker((previous) => previous === mode ? undefined : mode);
  };

  return (
    <div className={styles.explorer} onBlur={(event) => {
      if (picker === "all" && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setPicker(undefined);
    }}>
      <p id={instructionsId} className="sr-only">
        Select a country on the map or use search to reveal a landmark. Pinch or use plus and minus to zoom.
        Drag or use the arrow keys to pan. Press Escape to dismiss a landmark or return to the starting view.
      </p>
      <span className="sr-only" aria-live="polite">{label}</span>
      <div className={styles.mapSurface} inert={picker === "visited"}>
        <div className={styles.toolbar}>
          {destination && landmark && (
            <div className={styles.landmarkLabel}>
              <span title={landmark.title}>{landmark.title}</span>
              {credit && (
                <details key={destination.code} className={styles.artCredit}>
                  <summary aria-label="Illustration credit" title="Illustration credit">
                    <Info size={14} aria-hidden="true" />
                  </summary>
                  <p>
                    Reference photo by <a href={credit.source}>{credit.author || "Wikimedia Commons"}</a>
                    {" · "}
                    {credit.licenseUrl ? <a href={credit.licenseUrl}>{credit.license}</a> : credit.license}
                    {" · Redrawn as vector art"}
                  </p>
                </details>
              )}
            </div>
          )}
          <button type="button" className={styles.searchTrigger} aria-label="Find a country" title="Find a country"
            aria-expanded={picker === "all"} aria-controls={picker === "all" ? searchId : undefined}
            onClick={(event) => openPicker("all", event.currentTarget)}>
            <Search size={15} aria-hidden="true" />
          </button>
          <div className={styles.zoomControls} aria-label="Map zoom" role="group">
            <button type="button" aria-label="Zoom out" title="Zoom out" disabled={!zoom.aboveWorld} onClick={() => zoomHere(1 / 1.5)}><Minus size={15} aria-hidden="true" /></button>
            <button type="button" aria-label="Zoom in" title="Zoom in" disabled={zoom.atLimit} onClick={() => zoomHere(1.5)}><Plus size={15} aria-hidden="true" /></button>
            <button type="button" aria-label="Show world" title="Show world" disabled={!zoom.aboveWorld} onClick={showWorld}><Globe2 size={15} aria-hidden="true" /></button>
          </div>
        </div>
        <div ref={viewport} className={styles.mapViewport}>
          <svg ref={map} viewBox={viewBox(HOME, DEFAULT_ASPECT)} role="img" tabIndex={0}
            aria-label={`World map with ${visited.length} visited countries highlighted`}
            aria-describedby={instructionsId} className={styles.map}
            data-zoomed={zoom.aboveWorld || undefined} data-touch-pan={touchPan && zoom.aboveWorld || undefined}
            onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}
            onPointerCancel={pointerCancel} onLostPointerCapture={pointerCancel}
            onPointerLeave={() => setHover(undefined)} onKeyDown={mapKeys}>
            <CountryShapes visited={visitedSet} selected={destination?.code} />
          </svg>
          {!picker && hover && <span className={styles.mapTooltip} aria-hidden="true">{placeLabel(hover)}</span>}
          {destination && landmark && (
            <div key={destination.replay} ref={attachObject} className={styles.mapObject}
              data-landmark={destination.code} data-x={destination.point.x} data-y={destination.point.y}
              data-portrait={landmark.portrait || undefined} aria-hidden="true">
              <TravelScene code={destination.code} />
            </div>
          )}
        </div>
        <div className={styles.mapCaption}>
          <div className={styles.mapKey}>
            <span className={styles.legend}><i /> Visited</span>
            <span className={styles.boundaryKey} title="Disputed or undefined boundary"><i /> Disputed</span>
          </div>
          {recentCountry && <span className={styles.recentTrip} title={`Most recent trip: ${recentCountry.name}`}>
            Latest: {recentCountry.name}
          </span>}
          <button type="button" className={styles.visitedButton} onClick={(event) => openPicker("visited", event.currentTarget)}
            disabled={!visited.length} aria-expanded={picker === "visited"} aria-controls={picker === "visited" ? searchId : undefined}>
            Visited countries <ArrowUpRight size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
      {picker === "visited" && (
        <section id={searchId} aria-label="Visited countries" className={styles.visitsPanel} onKeyDown={pickerKeys}>
          <div className={styles.visitsHeader}>
            <h3>Visited countries</h3>
            <button ref={visitsCloseButton} type="button" aria-label="Back to map"
              title="Back to map" onClick={closePicker}>
              <X size={17} aria-hidden="true" />
            </button>
          </div>
          <ul className={styles.visitBlocks} ref={resultsList}>
            {visitBlocks.map(({ code, dated, undated }) => (
              <li key={code}>
                <button type="button" onClick={() => pickCountry(code)} className={styles.visitBlock}>
                  <span className={styles.visitCountry}>
                    <span aria-hidden="true">{flag(code)}</span>
                    {countryByCode.get(code)?.name ?? code}
                  </span>
                  <span className={styles.tripDates}>
                    {dated.map((visit) => (
                      <time key={visit.id} dateTime={visit.date} title={visit.city || visit.date}>
                        {formatVisitDate(visit.date)}
                      </time>
                    ))}
                    {undated > 0 && <span className={styles.undated}>
                      {undated === 1 && dated.length === 0
                        ? "Date not recorded"
                        : `${undated} undated ${undated === 1 ? "visit" : "visits"}`}
                    </span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {picker === "all" && (
        <div className={styles.pickerLayer}>
          <button type="button" aria-label="Close country picker" tabIndex={-1} className={styles.scrim} onClick={closePicker} />
          <div id={searchId} role="group" aria-label="Find a country"
            className={styles.picker} onKeyDown={pickerKeys}>
            <div className={styles.searchField}>
              <Search size={16} aria-hidden="true" />
              <input ref={searchInput} value={query} onChange={(event) => setQuery(event.target.value)}
                type="search" aria-label="Search countries or landmarks" placeholder="Search countries or landmarks" />
              <button type="button" aria-label="Close search" onClick={closePicker}><X size={16} aria-hidden="true" /></button>
            </div>
            {!searchTerm && <p className={styles.resultsLabel}>Visited destinations</p>}
            <ul className={styles.results} ref={resultsList}>
              {results.map(({ code, name }) => (
                  <li key={code}>
                    <button type="button" onClick={() => pickCountry(code)}>
                      {countryByCode.has(code) && <span aria-hidden="true">{flag(code)}</span>}
                      <span>
                        {name}
                        <small className={styles.resultNote}>
                          {travelLandmarks[code]?.title}
                          {shapeByCode.get(code)?.disputed && " · Disputed territory"}
                        </small>
                      </span>
                      {visitedSet.has(code) && (
                        <span className={styles.resultStatus}>Visited</span>
                      )}
                    </button>
                  </li>
              ))}
              {!results.length && <li className={styles.noResults}>No destinations found.</li>}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
