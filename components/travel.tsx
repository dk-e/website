"use client";

import { useMemo } from "react";
import useSWR from "swr";
import { ArrowUpRight } from "lucide-react";
import type { Passport } from "../lib/travel/model";
import { HOME, liveStatus, passportSummary, tripList } from "../lib/travel/passport";
import type { Live, LivePlace } from "../lib/travel/passport";
import Globe, { GlobeStage } from "./globe/globe";

type PublicPassport = Pick<Passport, "visits" | "latestCountry">;

async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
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
  const place = live && !atHome ? live : HOME;
  const status = atHome
    ? "Here now"
    : !live
      ? "Home"
      : live.stale
        ? `Last seen ${londonTime.format(live.at)}`
        : `Now · ${updatedAgo(live.at)}`;
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2">
      {live && (
        <span
          aria-hidden="true"
          className={`relative size-1.5 rounded-full ${
            live.stale
              ? "bg-zinc-600"
              : "bg-accent motion-safe:after:absolute motion-safe:after:inset-0 motion-safe:after:animate-[live-ring_1.8s_ease-out_infinite] motion-safe:after:rounded-full motion-safe:after:bg-inherit"
          }`}
        />
      )}
      <a
        href={appleMaps(place.city, place.country)}
        title={place.country}
        target="_blank"
        rel="noopener noreferrer"
        className="text-zinc-300 outline-none transition-colors hover:text-accent focus-visible:text-accent"
      >
        {place.city}
      </a>
      <span>{status}</span>
    </span>
  );
}

/** Also the travel editor's preview, which has no live location. */
export function PassportCard({ passport, place }: { passport: PublicPassport; place?: LivePlace | null | undefined }) {
  const summary = useMemo(() => passportSummary(passport.visits, passport.latestCountry), [passport]);
  const live = useMemo(() => liveStatus(place, new Set(summary.visited)), [place, summary]);
  return (
    <Globe trips={tripList(summary)}>
      <Whereabouts live={live} />
    </Globe>
  );
}

export default function Travel() {
  const { data, error, mutate } = useSWR<PublicPassport>("/api/travel", fetcher, {
    dedupingInterval: 60_000,
    errorRetryCount: 2,
  });
  const { data: location } = useSWR<{ location: LivePlace | null }>("/api/location", fetcher, {
    refreshInterval: 5 * 60_000,
    keepPreviousData: true,
  });
  return (
    <section aria-label="Travel" className="pt-10 sm:pt-16">
      {data ? (
        <PassportCard passport={data} place={location?.location} />
      ) : (
        <GlobeStage>
          <p role="status" className="absolute inset-x-4 top-1/2 text-center text-sm text-zinc-500">
            {error ? (
              <>
                Travel details are temporarily unavailable.{" "}
                <button type="button" className="link-underline" onClick={() => void mutate()}>
                  Try again <ArrowUpRight aria-hidden="true" className="inline h-3 w-3" />
                </button>
              </>
            ) : (
              <span className="sr-only">Loading travel map</span>
            )}
          </p>
        </GlobeStage>
      )}
    </section>
  );
}
