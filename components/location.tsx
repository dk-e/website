"use client";

import useSWR from "swr";
import type { Location as Place } from "../app/api/location/route";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

// CARTO's basemaps need no API key; their terms ask for the attribution
// rendered on the map below.
const ZOOM = 10;
const TILE = 256;
const tileUrl = (style: "light_all" | "dark_all", x: number, y: number) =>
  `https://basemaps.cartocdn.com/${style}/${ZOOM}/${x}/${y}@2x.png`;

// Tiles drawn either side of the centre. Enough to fill the card at its widest.
const SPAN_X = 360;
const SPAN_Y = 120;

// Web Mercator: degrees to pixels on the world map at ZOOM.
function project(latitude: number, longitude: number) {
  const size = TILE * 2 ** ZOOM;
  const sin = Math.sin((latitude * Math.PI) / 180);
  return {
    x: ((longitude + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

function MapTiles({ latitude, longitude }: { latitude: number; longitude: number }) {
  const centre = project(latitude, longitude);
  const cx = Math.round(centre.x);
  const cy = Math.round(centre.y);
  const count = 2 ** ZOOM;

  const tiles = [];
  for (let tx = Math.floor((cx - SPAN_X) / TILE); tx <= Math.floor((cx + SPAN_X) / TILE); tx++) {
    for (let ty = Math.floor((cy - SPAN_Y) / TILE); ty <= Math.floor((cy + SPAN_Y) / TILE); ty++) {
      if (ty < 0 || ty >= count) continue;
      const x = ((tx % count) + count) % count;
      tiles.push(
        <picture key={`${tx}/${ty}`}>
          <source media="(prefers-color-scheme: dark)" srcSet={tileUrl("dark_all", x, ty)} />
          {/* eslint-disable-next-line @next/next/no-img-element -- third-party map tiles */}
          <img
            src={tileUrl("light_all", x, ty)}
            alt=""
            width={TILE}
            height={TILE}
            draggable={false}
            className="absolute max-w-none select-none"
            style={{ left: tx * TILE - cx, top: ty * TILE - cy }}
          />
        </picture>,
      );
    }
  }

  return (
    <div className="location-map relative h-32 w-full max-w-[340px] overflow-hidden rounded-md border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
      <div aria-hidden="true" className="absolute left-1/2 top-1/2">
        {tiles}
      </div>
      {/* Coordinates are rounded server-side, so mark an area rather than a point. */}
      <span aria-hidden="true" className="location-area" />
      <span aria-hidden="true" className="location-dot" />
      <p className="absolute bottom-0 right-0 rounded-tl bg-white/75 px-1 text-[9px] leading-4 text-zinc-600 dark:bg-black/60 dark:text-zinc-400">
        ©{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          OpenStreetMap
        </a>{" "}
        ©{" "}
        <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer">
          CARTO
        </a>
      </p>
    </div>
  );
}

const relative = new Intl.RelativeTimeFormat("en", { style: "long" });
const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

function updated(at: number) {
  const elapsed = Date.now() - at;
  if (elapsed < 12 * HOUR) return null;
  if (elapsed < DAY) return relative.format(-Math.floor(elapsed / HOUR), "hour");
  return relative.format(-Math.floor(elapsed / DAY), "day");
}

export default function CurrentLocation() {
  const { data } = useSWR<{ location: Place | null }>("/api/location", fetcher, {
    refreshInterval: 5 * 60_000,
    keepPreviousData: true,
  });
  const place = data?.location;
  if (!place) return null;

  const name = [place.city, place.country].filter(Boolean).join(", ");
  const href = `https://maps.apple.com/?ll=${place.latitude},${place.longitude}&z=${ZOOM}${
    name ? `&q=${encodeURIComponent(name)}` : ""
  }`;
  const age = updated(place.at);

  return (
    <div className="space-y-2">
      <p className="text-sm text-zinc-500">
        {name ? (
          <>
            Currently in{" "}
            <a href={href} target="_blank" rel="noopener noreferrer" className="link-underline">
              {name}
            </a>
          </>
        ) : (
          <>Location on the map below</>
        )}
        {age && <>, as of {age}</>}.
      </p>
      <MapTiles latitude={place.latitude} longitude={place.longitude} />
    </div>
  );
}
