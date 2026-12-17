"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { startGlobe } from "./engine";
import { flag, formatVisitDate } from "../../lib/travel/model";
import type { Trip } from "../../lib/travel/passport";

/** Manchester, where the page says I'm based: the yellow light. */
const HOME_POINT: [lon: number, lat: number] = [-2.245, 53.479];

function when({ date, planned }: Trip) {
  if (!date) return "";
  return planned ? `Planned for ${formatVisitDate(date)}` : formatVisitDate(date);
}

/** Holds the globe's place on the page, full width, while it loads. */
export function GlobeStage({ ref, children }: { ref?: React.Ref<HTMLDivElement>; children?: React.ReactNode }) {
  return (
    <div
      ref={ref}
      className="relative left-1/2 -ml-[50vw] h-[23.5rem] w-screen overflow-hidden sm:h-[clamp(26rem,40vw,33rem)]"
    >
      {children}
    </div>
  );
}

/** Everywhere I've been, as lights on the earth at night, with the whole list underneath. */
export default function Globe({ trips, children }: { trips: Trip[]; children?: React.ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const globe = useRef<ReturnType<typeof startGlobe>>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  // A country both visited and planned again counts as visited.
  const places = [...new Map([...trips].sort((a, b) => Number(b.planned) - Number(a.planned)).map((trip) => [trip.code, trip])).values()];
  const current = places.find((trip) => trip.code === selected);
  const visited = places.filter((trip) => !trip.planned).length;

  // Starting over is costly, so only when the countries themselves change.
  const key = JSON.stringify(places.map(({ code, name, planned }) => ({ code, name, planned })));
  useEffect(() => {
    const started = startGlobe(stage.current!, {
      trips: JSON.parse(key),
      home: HOME_POINT,
      onSelect: setSelected,
      onReady: () => setReady(true),
      onFail: () => setOpen(true),
    });
    globe.current = started;
    return () => {
      started.stop();
      globe.current = null;
      setSelected(null);
      setReady(false);
    };
  }, [key]);

  function show(code: string) {
    globe.current?.select(code === selected ? null : code);
    stage.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  return (
    <>
      <div className={`transition-opacity duration-1000 motion-reduce:transition-none ${ready ? "opacity-100" : "opacity-0"}`}>
        <GlobeStage ref={stage}>
          <p
            role="status"
            className="pointer-events-none absolute inset-x-0 bottom-3 text-center leading-snug [text-shadow:0_0_6px_#000,0_0_14px_#000] sm:bottom-5"
          >
            {current && (
              <span key={current.code} className="block motion-safe:animate-[home-fade_500ms_ease-out_350ms_backwards]">
                <span className="block text-lg font-semibold text-zinc-50">{current.name}</span>
                <span className="block text-sm text-zinc-400">{when(current)}</span>
              </span>
            )}
          </p>
        </GlobeStage>
      </div>

      <div className="relative -mt-1 flex items-center justify-between gap-4 text-sm text-zinc-500">
        {children}
        <button
          type="button"
          aria-expanded={open}
          aria-controls="travel-list"
          onClick={() => setOpen((was) => !was)}
          className="more-link ml-auto shrink-0 cursor-pointer outline-none"
        >
          {open ? "Hide list" : `View all ${visited} countries`}
          <ChevronDown aria-hidden="true" className={`size-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      <ul id="travel-list" hidden={!open} className="mt-3 gap-x-12 sm:columns-2 motion-safe:animate-[home-fade_240ms_ease-out]">
        {trips.map((trip) => (
          <li key={trip.id} className="break-inside-avoid">
            <button
              type="button"
              aria-pressed={trip.code === selected}
              onClick={() => show(trip.code)}
              className="group flex w-full cursor-pointer items-baseline gap-3 py-1.5 text-left outline-none"
            >
              <span aria-hidden="true">{flag(trip.code)}</span>
              <span
                className={`min-w-0 transition-colors group-hover:text-accent group-focus-visible:text-accent group-aria-pressed:text-accent ${trip.planned ? "text-zinc-400" : ""}`}
              >
                {trip.name}
              </span>
              <span className="ml-auto shrink-0 text-xs tabular-nums text-zinc-500">
                {trip.planned && "Planned, "}
                {trip.date && formatVisitDate(trip.date)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
