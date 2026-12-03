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

function PassportDetails({ passport }: { passport: PublicPassport }) {
  const { visited, continents, latest } = travelStats(passport.visits, passport.latestCountry);
  const sorted = [...visited].sort((a, b) =>
    (countryByCode.get(a)?.name ?? "").localeCompare(countryByCode.get(b)?.name ?? ""),
  );

  return (
    <>
      <dl className={styles.stats}>
        <div><dt>Countries visited</dt><dd>{visited.length}</dd></div>
        <div><dt>Continents</dt><dd>{continents}</dd></div>
      </dl>
      <PassportMap visited={sorted} visits={passport.visits} latest={latest} />
    </>
  );
}

export function PassportCard({ passport }: { passport: PublicPassport }) {
  return (
    <div className={styles.passport}>
      <PassportDetails passport={passport} />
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
    <section aria-label="Travel" className="home-reveal home-travel space-y-4">
      <h2 className="section-kicker">Travel</h2>
      <div className={styles.passport}>
        {data ? (
          <div className="home-data-reveal">
            <PassportDetails passport={data} />
          </div>
        ) : (
          <>
            <dl className={styles.stats} aria-hidden="true">
              <div><dt>Countries visited</dt><dd>–</dd></div>
              <div><dt>Continents</dt><dd>–</dd></div>
            </dl>
            <div className={styles.mapSurface}>
              <div className={styles.toolbar} aria-hidden="true" />
              <div className={styles.mapViewport}>
                <div className={styles.map} aria-hidden="true" />
                {error ? (
                  <p className={styles.mapMessage} role="status">
                    Travel details are temporarily unavailable.{" "}
                    <button className="link-underline" onClick={() => void mutate()}>
                      Try again{" "}
                      <ArrowUpRight aria-hidden="true" className="inline h-3 w-3" />
                    </button>
                  </p>
                ) : (
                  <span role="status" className="sr-only">Loading travel passport</span>
                )}
              </div>
              <div className={styles.mapCaption} aria-hidden="true" />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
