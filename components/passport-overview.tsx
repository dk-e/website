"use client";

import { memo } from "react";
import type { CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, BookOpen } from "lucide-react";
import shapes from "../data/travel-map.json";
import { countryByCode } from "../lib/travel/model";
import { CONTINENT_TOTAL, MAP_VIEW, routePaths } from "../lib/travel/passport";
import type { Live, PassportSummary } from "../lib/travel/passport";
import { travelLandmarks } from "../lib/travel/landmarks";
import styles from "./passport.module.css";

const worldShapes = shapes.filter((shape) => shape.code !== "AQ");

const World = memo(function World({ visited }: { visited: ReadonlySet<string> }) {
  return (
    <g className={styles.land}>
      {worldShapes.map(({ code, path }) => (
        <path key={code} d={path} data-visited={visited.has(code) || undefined} />
      ))}
    </g>
  );
});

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

function liveDetail(live: Live) {
  const when = live.stale ? `as of ${asOf(live.at)}` : `updated ${updatedAgo(live.at)}`;
  const what = {
    home: "Home",
    visited: "Already stamped",
    new: "New country · stamp pending",
    unknown: "",
  }[live.status];
  return what ? `${what} · ${when}` : when;
}

const percent = (value: number, start: number, size: number) => `${((value - start) / size) * 100}%`;

export default function PassportOverview({
  summary,
  live,
  onOpen,
}: {
  summary: PassportSummary;
  live: Live | null;
  onOpen?: () => void;
}) {
  const visitedSet = new Set(summary.visited);
  const routes = routePaths(summary.visited);
  const top = summary.groups[0];
  const latest = summary.latest && countryByCode.get(summary.latest.country);
  const place = live && `${live.city}, ${live.country}`;
  const rows = summary.recent.slice(0, 3);

  return (
    <div className={styles.card}>
      <div className={styles.cardHead}>
        <h3>Passport</h3>
        {onOpen && (
          <button type="button" className={styles.openButton} onClick={onOpen} aria-haspopup="dialog">
            <BookOpen size={14} aria-hidden="true" /> Open passport
          </button>
        )}
      </div>

      <div className={styles.mapFrame}>
        <svg
          viewBox={`${MAP_VIEW.x} ${MAP_VIEW.y} ${MAP_VIEW.width} ${MAP_VIEW.height}`}
          className={styles.worldMap}
          role="img"
          aria-label={`World map with ${summary.visited.length} visited countries and routes from Leeds${place ? `. Currently in ${place}` : ""}`}
        >
          <World visited={visitedSet} />
          <g className={styles.routes}>
            {routes.map(({ code, d, end }, index) => (
              <g key={code} style={{ "--route-delay": `${index * 45}ms` } as CSSProperties}>
                <path d={d} pathLength={1} />
                <circle cx={end[0]} cy={end[1]} r={1.3} />
              </g>
            ))}
          </g>
          {live?.point && (
            <g className={styles.pin} data-stale={live.stale || undefined} transform={`translate(${live.point[0]} ${live.point[1]})`}>
              <circle className={styles.pinRing} r={4} />
              <circle className={styles.pinDot} r={2.6} />
            </g>
          )}
        </svg>
        {live?.point && (
          <span
            className={styles.pinLabel}
            aria-hidden="true"
            style={{
              left: percent(live.point[0], MAP_VIEW.x, MAP_VIEW.width),
              top: percent(live.point[1], MAP_VIEW.y, MAP_VIEW.height),
            }}
          >
            {live.city} · {live.stale ? "last seen" : "now"}
          </span>
        )}
      </div>

      <dl className={styles.statRow}>
        <div><dt>Countries</dt><dd>{summary.visited.length}</dd></div>
        <div><dt>Continents</dt><dd>{summary.continents}</dd></div>
        <div><dt>{top ? `In ${top.continent}` : "Most stamped"}</dt><dd>{top?.codes.length ?? 0}</dd></div>
        <div><dt>Latest</dt><dd className={styles.statWord}>{latest?.name ?? "–"}</dd></div>
      </dl>

      <div className={styles.continents}>
        <div className={styles.continentsHead}>
          <span>Continents</span>
          <span>{summary.continents} / {CONTINENT_TOTAL}</span>
        </div>
        <div className={styles.continentBar} aria-hidden="true">
          {Array.from({ length: CONTINENT_TOTAL }, (_, index) => (
            <span key={index} data-filled={index < summary.continents || undefined} />
          ))}
        </div>
        <p>{summary.groups.map((group) => group.continent).join(" · ")}</p>
      </div>

      {live && place && (
        <div className={styles.liveCard} data-stale={live.stale || undefined} data-status={live.status}>
          <span className={styles.liveDot} aria-hidden="true" />
          <div className={styles.liveText}>
            <span className={styles.liveLabel}>{live.stale ? "Last seen in" : "Currently in"}</span>
            <span className={styles.livePlace}>{place}</span>
            <span className={styles.liveDetail}>{liveDetail(live)}</span>
          </div>
          <a
            href={`https://maps.apple.com/?q=${encodeURIComponent(place)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.mapsLink}
          >
            Open in Maps <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>
      )}

      <ul className={styles.countryList}>
        {rows.map((code) => {
          const country = countryByCode.get(code);
          return (
            <li key={code}>
              <span className={styles.codeChip} aria-hidden="true">{code}</span>
              <span className={styles.countryText}>
                <span>{country?.name ?? code}</span>
                {travelLandmarks[code]?.title && <small>{travelLandmarks[code]?.title}</small>}
              </span>
              {code === summary.latest?.country
                ? <span className={styles.latestTag}>Latest</span>
                : <span className={styles.continentTag}>{country?.continent}</span>}
            </li>
          );
        })}
      </ul>
      {onOpen && summary.visited.length > 0 && (
        <button type="button" className={styles.viewAll} onClick={onOpen} aria-haspopup="dialog">
          All {summary.visited.length} countries <ArrowRight size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
