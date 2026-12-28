"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronUp } from "lucide-react";
import { startGlobe } from "./engine";
import { play } from "../../lib/sound";
import { flag, formatVisitDate } from "../../lib/travel/model";
import {
  liveCountry,
  type LivePlace,
  type Trip,
} from "../../lib/travel/passport";

function when({ date, planned }: Trip) {
  if (!date) return "";
  return planned
    ? `Planned for ${formatVisitDate(date)}`
    : formatVisitDate(date);
}

/** Holds the globe's place on the page, full width, while it loads. */
export function GlobeStage({
  ref,
  children,
}: {
  ref?: React.Ref<HTMLDivElement>;
  children?: React.ReactNode;
}) {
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
export default function Globe({
  trips,
  place,
}: {
  trips: Trip[];
  place?: LivePlace | null | undefined;
}) {
  const live = liveCountry(place);
  const city = live && place?.city?.trim();
  const here = city ? `${city} · Here now` : "Here now";
  const stage = useRef<HTMLDivElement>(null);
  const globe = useRef<ReturnType<typeof startGlobe>>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const picker = useRef<HTMLDetailsElement>(null);
  const [failed, setFailed] = useState(false);

  // A country both visited and planned again counts as visited.
  const places = [
    ...new Map(
      [...trips]
        .sort((a, b) => Number(b.planned) - Number(a.planned))
        .map((trip) => [trip.code, trip]),
    ).values(),
  ];
  const current = places.find((trip) => trip.code === selected);
  const visited = places.filter((trip) => !trip.planned).length;

  // Starting over is costly, so only when the countries themselves change.
  const key = JSON.stringify(
    places.map(({ code, name, planned }) => ({ code, name, planned })),
  );
  useEffect(() => {
    const started = startGlobe(stage.current!, {
      trips: JSON.parse(key),
      onSelect: (code) => {
        if (code) play("select");
        setSelected(code);
      },
      onReady: () => setReady(true),
      onFail: () => setFailed(true),
    });
    globe.current = started;
    return () => {
      started.stop();
      globe.current = null;
      setSelected(null);
      setReady(false);
    };
  }, [key]);

  useEffect(() => {
    globe.current?.locate(live, city);
  }, [key, live, city]);

  useEffect(() => {
    const menu = picker.current!;
    function dismiss(event: Event) {
      if (!menu.contains(event.target as Node)) menu.open = false;
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && menu.open) {
        event.stopPropagation();
        menu.open = false;
        menu.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape, true);
    };
  }, []);

  function show(code: string) {
    picker.current!.open = false;
    picker.current!.querySelector("summary")?.focus({ preventScroll: true });
    globe.current?.select(code === selected ? null : code);
    stage.current?.scrollIntoView({ block: "nearest", behavior: "auto" });
  }

  return (
    <>
      <div
        className={`transition-opacity duration-1000 motion-reduce:transition-none ${ready ? "opacity-100" : "opacity-0"}`}
      >
        <GlobeStage ref={stage}>
          <p
            role="status"
            className="pointer-events-none absolute inset-x-0 bottom-3 text-center leading-snug [text-shadow:0_0_6px_#000,0_0_14px_#000] sm:bottom-5"
          >
            {current && (
              <span
                key={current.code}
                className="block motion-safe:animate-[home-fade_500ms_ease-out_350ms_backwards]"
              >
                <span className="block text-lg font-semibold text-zinc-50">
                  {current.name}
                </span>
                {current.code === live && (
                  <span className="block text-sm text-emerald-400">{here}</span>
                )}
                <span className="block text-sm text-zinc-400">
                  {when(current)}
                </span>
              </span>
            )}
          </p>
        </GlobeStage>
      </div>

      <details ref={picker} className="group relative mx-auto -mt-2 w-fit">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 py-2 text-sm text-zinc-400 transition-colors hover:text-accent focus-visible:text-accent [&::-webkit-details-marker]:hidden">
          {visited} countries
          <ChevronUp
            aria-hidden="true"
            className="size-3.5 transition-transform group-open:rotate-180"
          />
        </summary>
        <ul
          aria-label="Countries and visit dates"
          className="absolute bottom-full left-1/2 mb-2 max-h-[min(19rem,55dvh)] w-[min(21rem,90vw)] -translate-x-1/2 overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-zinc-950/90 p-1.5 text-sm shadow-2xl backdrop-blur-xl [scrollbar-width:thin]"
        >
          {trips.map((trip) => (
            <li key={trip.id}>
              <button
                type="button"
                disabled={failed}
                aria-pressed={trip.code === selected}
                onClick={() => show(trip.code)}
                className="flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-zinc-200 hover:bg-white/10 focus-visible:bg-white/10 aria-pressed:bg-white/10 disabled:cursor-default"
              >
                {/* Keep Safari from painting the rest of the row with the colour font’s last fill. */}
                <span
                  aria-hidden="true"
                  className="transform-gpu font-[family-name:'Apple_Color_Emoji','Country_Flags'] text-base"
                >
                  {flag(trip.code)}
                </span>
                {trip.name}
                <span className="ml-auto text-right text-xs tabular-nums">
                  {trip.code === live && <span className="block">{here}</span>}
                  {when(trip)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}
