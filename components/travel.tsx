"use client";

import { useMemo } from "react";
import useSWR from "swr";
import { ArrowUpRight } from "lucide-react";
import type { Passport } from "../lib/travel/model";
import { liveStatus, passportSummary } from "../lib/travel/passport";
import type { LivePlace } from "../lib/travel/passport";
import PassportBook from "./passport-book";
import styles from "./passport.module.css";

type PublicPassport = Pick<Passport, "visits" | "latestCountry">;

async function fetcher(url: string): Promise<PublicPassport> {
  const response = await fetch(url);
  if (!response.ok)
    throw new Error("Travel details are temporarily unavailable.");
  return response.json();
}

const locationFetcher = (url: string) => fetch(url).then((r) => r.json());

function PassportSection({ passport, place }: { passport: PublicPassport; place?: LivePlace | null | undefined }) {
  const summary = useMemo(
    () => passportSummary(passport.visits, passport.latestCountry),
    [passport],
  );
  const live = useMemo(
    () => liveStatus(place, new Set(summary.visited)),
    [place, summary],
  );
  return <PassportBook summary={summary} live={live} />;
}

/** Used by the travel editor's preview, without the live location. */
export function PassportCard({ passport }: { passport: PublicPassport }) {
  return <PassportSection passport={passport} />;
}

export default function Travel() {
  const { data, error, mutate } = useSWR<PublicPassport>(
    "/api/travel",
    fetcher,
    { revalidateOnFocus: true, dedupingInterval: 60_000, errorRetryCount: 2 },
  );
  const { data: location } = useSWR<{ location: LivePlace | null }>(
    "/api/location",
    locationFetcher,
    { refreshInterval: 5 * 60_000, keepPreviousData: true },
  );
  return (
    <section aria-label="Travel" className="home-reveal home-travel space-y-4">
      <h2 className="section-kicker">Travel</h2>
      {data ? (
        <div className="home-data-reveal">
          <PassportSection passport={data} place={location?.location} />
        </div>
      ) : (
        <div className={styles.passport}>
          <div className={styles.book}>
            <div className={styles.placeholder}>
              {error ? (
                <p className={styles.placeholderMessage} role="status">
                  Travel details are temporarily unavailable.{" "}
                  <button className="link-underline" onClick={() => void mutate()}>
                    Try again <ArrowUpRight aria-hidden="true" className="inline h-3 w-3" />
                  </button>
                </p>
              ) : (
                <span role="status" className="sr-only">Loading travel passport</span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
