"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { ArrowUpRight } from "lucide-react";
import type { Passport } from "../lib/travel/model";
import { liveStatus, passportSummary } from "../lib/travel/passport";
import type { LivePlace } from "../lib/travel/passport";
import PassportBook from "./passport-book";
import PassportOverview from "./passport-overview";
import styles from "./passport.module.css";

type PublicPassport = Pick<Passport, "visits" | "latestCountry">;

async function fetcher(url: string): Promise<PublicPassport> {
  const response = await fetch(url);
  if (!response.ok)
    throw new Error("Travel details are temporarily unavailable.");
  return response.json();
}

// Same key and fetcher shape as components/location.tsx, so SWR shares one request.
const locationFetcher = (url: string) => fetch(url).then((r) => r.json());

function PassportSection({ passport, place }: { passport: PublicPassport; place?: LivePlace | null | undefined }) {
  const [open, setOpen] = useState(false);
  const summary = useMemo(
    () => passportSummary(passport.visits, passport.latestCountry),
    [passport],
  );
  const live = useMemo(
    () => liveStatus(place, new Set(summary.visited)),
    [place, summary],
  );
  return (
    <>
      <PassportOverview summary={summary} live={live} onOpen={() => setOpen(true)} />
      <PassportBook open={open} onClose={() => setOpen(false)} summary={summary} live={live} />
    </>
  );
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
        <div className={styles.card}>
          <div className={styles.cardHead}><h3>Passport</h3></div>
          <div className={styles.mapFrame} />
          {error ? (
            <p className="px-5 pb-5 text-sm text-zinc-400" role="status">
              Travel details are temporarily unavailable.{" "}
              <button className="link-underline" onClick={() => void mutate()}>
                Try again <ArrowUpRight aria-hidden="true" className="inline h-3 w-3" />
              </button>
            </p>
          ) : (
            <span role="status" className="sr-only">Loading travel passport</span>
          )}
        </div>
      )}
    </section>
  );
}
