"use client";

import { useMemo } from "react";
import useSWR from "swr";
import { ArrowUpRight } from "lucide-react";
import type { Passport } from "../lib/travel/model";
import { liveStatus, passportSummary } from "../lib/travel/passport";
import type { LivePlace } from "../lib/travel/passport";
import PassportBook, { PassportSkeleton } from "./passport-book";

type PublicPassport = Pick<Passport, "visits" | "latestCountry">;

async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
}

/** Also the travel editor's preview, which has no live location. */
export function PassportCard({ passport, place }: { passport: PublicPassport; place?: LivePlace | null | undefined }) {
  const summary = useMemo(() => passportSummary(passport.visits, passport.latestCountry), [passport]);
  const live = useMemo(() => liveStatus(place, new Set(summary.visited)), [place, summary]);
  return <PassportBook summary={summary} live={live} />;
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
    <section aria-label="Travel" className="home-reveal space-y-4 [--home-delay:510ms]">
      <h2 className="section-kicker">Travel</h2>
      {data ? (
        <div className="home-data-reveal">
          <PassportCard passport={data} place={location?.location} />
        </div>
      ) : (
        <PassportSkeleton>
          {error && (
            <p role="status">
              Travel details are temporarily unavailable.{" "}
              <button type="button" className="link-underline" onClick={() => void mutate()}>
                Try again <ArrowUpRight aria-hidden="true" className="inline h-3 w-3" />
              </button>
            </p>
          )}
        </PassportSkeleton>
      )}
      {!data && !error && (
        <span role="status" className="sr-only">
          Loading travel passport
        </span>
      )}
    </section>
  );
}
