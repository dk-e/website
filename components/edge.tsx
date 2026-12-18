"use client";

import useSWR from "swr";
import { LAND, onMap, regions } from "../lib/edge";
import Tip from "./tip";

type Served = { region: string; trace: string; ms: number };

// Vercel stamps each response with "lhr1::mflzc-1797379590802-2ead628df635": the region
// that answered (then the function's, if one ran), and an id.
async function locate(): Promise<Served | null> {
  const start = performance.now();
  const response = await fetch("/icon.svg", {
    method: "HEAD",
    cache: "no-store",
  });
  const ms = Math.round(performance.now() - start);
  const id =
    response.headers.get("x-vercel-id") ??
    (process.env.NODE_ENV === "development" ? "dev1::local" : "");
  const [, region, trace] = id.match(/^(\w+)::(?:\w+::)*(\w+)/) ?? [];
  return region && trace ? { region, trace, ms } : null;
}

function Map({ current }: { current: string }) {
  const here = regions[current];
  return (
    <svg
      viewBox="-1 -1 121 48"
      aria-hidden="true"
      className="my-3 block w-full overflow-visible"
    >
      <path
        d={LAND}
        fill="none"
        stroke="currentColor"
        strokeWidth=".62"
        strokeLinecap="round"
        strokeDasharray="0 1"
        opacity=".28"
      />
      {Object.entries(regions).map(
        ([code, region]) =>
          region && (
            <circle
              key={code}
              {...onMap(region)}
              r=".75"
              fill="currentColor"
              opacity=".75"
            />
          ),
      )}
      {here && (
        <>
          <circle
            {...onMap(here)}
            r="1.1"
            className="edge-ping fill-emerald-400"
          />
          <circle {...onMap(here)} r="1.1" className="fill-emerald-400" />
        </>
      )}
    </svg>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <span className="opacity-55">{label}</span>
      <span className="font-mono">{children}</span>
    </>
  );
}

/** The Vercel region that served this visitor; hover, focus or tap it for a map. */
export default function Edge({ build }: { build: string }) {
  const { data } = useSWR("edge", locate, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  });
  if (!data) return null;
  const city = regions[data.region]?.city;

  return (
    <span className="ml-auto font-mono text-xs text-zinc-500">
      <Tip
        tip={
          <span className="block min-w-68 font-sans text-sm">
            <span className="block font-medium">Served by Vercel</span>
            <Map current={data.region} />
            <span className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-[.8rem]">
              <Row label="Region">
                {data.region}
                {city && (
                  <span className="font-sans opacity-60"> ({city})</span>
                )}
              </Row>
              <Row label="Trace">{data.trace}</Row>
              <Row label="Round trip">{data.ms} ms</Row>
              <Row label="Build">{build}</Row>
            </span>
          </span>
        }
      >
        {data.region}.{data.trace}
      </Tip>
    </span>
  );
}
