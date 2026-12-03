"use client";

import useSWR from "swr";
import { ArrowUpRight } from "lucide-react";
import { countryByCode, travelStats } from "../lib/travel/model";
import type { Passport } from "../lib/travel/model";
import PassportMap from "./passport-map";
import styles from "./passport-map.module.css";

type PublicPassport = Pick<Passport, "visits" | "latestCountry">;

async function fetcher(url: string): Promise<PublicPassport> {
  const response = await fetch(url);
  if (!response.ok)
    throw new Error("Travel details are temporarily unavailable.");
  return response.json();
}

export function PassportCard({ passport }: { passport: PublicPassport }) {
  const { visited, continents, latest } = travelStats(passport.visits, passport.latestCountry);
  const sorted = [...visited].sort((a, b) =>
    (countryByCode.get(a)?.name ?? "").localeCompare(countryByCode.get(b)?.name ?? ""),
  );

  return (
    <div className={styles.passport}>
      <dl className={styles.stats}>
        <div><dt>Countries visited</dt><dd>{visited.length}</dd></div>
        <div><dt>Continents</dt><dd>{continents}</dd></div>
      </dl>
      <PassportMap visited={sorted} visits={passport.visits} latest={latest} />
    </div>
  );
}

export default function Travel() {
  const { data, error, mutate } = useSWR<PublicPassport>(
    "/api/travel",
    fetcher,
    { revalidateOnFocus: true, dedupingInterval: 60_000, errorRetryCount: 2 },
  );
  return (
    <section aria-label="Travel" className="space-y-4">
      <h2 className="section-kicker">Travel</h2>
      {data ? (
        <PassportCard passport={data} />
      ) : error ? (
        <div className="rounded-2xl border border-zinc-200 p-6 text-sm text-zinc-500 dark:border-zinc-800">
          Travel details are temporarily unavailable.{" "}
          <button className="link-underline" onClick={() => void mutate()}>
            Try again{" "}
            <ArrowUpRight aria-hidden="true" className="inline h-3 w-3" />
          </button>
        </div>
      ) : (
        <div
          role="status"
          className="h-80 animate-pulse rounded-2xl border border-zinc-200 bg-zinc-100 motion-reduce:animate-none dark:border-zinc-800 dark:bg-zinc-900"
        >
          <span className="sr-only">Loading travel passport</span>
        </div>
      )}
    </section>
  );
}
