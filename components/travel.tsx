"use client";

import { useMemo } from "react";
import useSWR from "swr";
import { ArrowUpRight } from "lucide-react";
import type { Passport } from "../lib/travel/model";
import { passportSummary, tripList } from "../lib/travel/passport";
import type { LivePlace } from "../lib/travel/passport";
import Globe, { GlobeStage } from "./globe/globe";

type PublicPassport = Pick<Passport, "visits" | "latestCountry">;

async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
}

/** Also the travel editor's preview, which has no live location. */
export function PassportCard({
  passport,
  place,
}: {
  passport: PublicPassport;
  place?: LivePlace | null | undefined;
}) {
  const summary = useMemo(
    () => passportSummary(passport.visits, passport.latestCountry),
    [passport],
  );
  return <Globe trips={tripList(summary)} place={place} />;
}

export default function Travel() {
  const { data, error, mutate } = useSWR<PublicPassport>(
    "/api/travel",
    fetcher,
    {
      dedupingInterval: 60_000,
      errorRetryCount: 2,
    },
  );
  const { data: location } = useSWR<{ location: LivePlace | null }>(
    "/api/location",
    fetcher,
    {
      refreshInterval: 5 * 60_000,
      keepPreviousData: true,
    },
  );
  return (
    <section aria-label="Travel" className="pt-10 sm:pt-16">
      {data ? (
        <PassportCard passport={data} place={location?.location} />
      ) : (
        <GlobeStage>
          <p
            role="status"
            className="absolute inset-x-4 top-1/2 text-center text-sm text-zinc-500"
          >
            {error ? (
              <>
                Travel details are temporarily unavailable.{" "}
                <button
                  type="button"
                  className="link-underline"
                  onClick={() => void mutate()}
                >
                  Try again{" "}
                  <ArrowUpRight aria-hidden="true" className="inline h-3 w-3" />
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
