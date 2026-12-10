"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import useSWR from "swr";
import SkyDial from "./dial";
import { startSky } from "./renderer";
import { dateAtHour, FAIR_WEATHER, formatHour, localHour, skyAt, type Weather, zoneName } from "../../lib/sky";

const fetcher = (url: string) => fetch(url).then((response) => response.json());

// The clock, ticking every 15 s; null while rendering on the server.
const TICK_MS = 15_000;
const subscribe = (onTick: () => void) => {
  const id = setInterval(onTick, TICK_MS);
  return () => clearInterval(id);
};
const useTick = () =>
  useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / TICK_MS),
    () => null,
  );

const rgb = (colour: number[]) => `rgb(${colour.map((value) => Math.round(value * 255)).join(",")})`;

/**
 * The sky over Manchester right now, across the top of the page: the sun
 * or moon where they really are, today's weather, trams and trains along
 * the viaduct. Hover to bring it up, and turn the dial to see another time.
 */
export default function ManchesterSky() {
  const tick = useTick();
  const [hour, setHour] = useState<number | null>(null);
  const [hovering, setHovering] = useState(false);
  const [dialOpen, setDialOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const { data: weather = FAIR_WEATHER } = useSWR<Weather>("/api/weather", fetcher, {
    refreshInterval: 15 * 60_000,
    revalidateOnFocus: false,
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const dialButtonRef = useRef<HTMLButtonElement>(null);
  const skyRef = useRef<ReturnType<typeof startSky>>(null);
  const input = useRef({ hour, weather });

  useEffect(() => {
    const sky = startSky(
      canvasRef.current!,
      {
        date: () => (input.current.hour === null ? new Date() : dateAtHour(input.current.hour)),
        weather: () => input.current.weather,
      },
      () => setReady(true),
    );
    skyRef.current = sky;
    return () => {
      sky?.stop();
      skyRef.current = null;
    };
  }, []);

  useEffect(() => {
    input.current.hour = hour;
    skyRef.current?.refresh();
  }, [hour]);

  useEffect(() => {
    input.current.weather = weather;
    skyRef.current?.refresh(true);
  }, [weather]);

  // Bright while the pointer is over the sky; on touch, a tap toggles it.
  useEffect(() => {
    const over = (event: PointerEvent) => {
      const box = bannerRef.current?.getBoundingClientRect();
      return !!box && event.clientY >= box.top && event.clientY < box.bottom - box.height * 0.2;
    };
    const move = (event: PointerEvent) => event.pointerType === "mouse" && setHovering(over(event));
    const leave = () => setHovering(false);
    const tap = (event: PointerEvent) => {
      if (event.pointerType === "mouse") return;
      if ((event.target as Element).closest("a, button, [role=button], [data-dial]")) return;
      setHovering((was) => (over(event) ? !was : false));
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    document.addEventListener("pointerup", tap);
    return () => {
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.removeEventListener("pointerup", tap);
    };
  }, []);

  useEffect(() => {
    if (!dialOpen) return;
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setDialOpen(false);
      dialButtonRef.current?.focus();
    };
    const outside = (event: PointerEvent) => {
      if (!dialRef.current?.contains(event.target as Node)) setDialOpen(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, [dialOpen]);

  const now = tick === null ? null : new Date();
  const shown = now && (hour === null ? now : dateAtHour(hour, now));
  const sky = shown && skyAt(shown);
  // Dusk and night are the best of it: show them in full.
  const vivid = !!sky && sky.night > 0.15;
  const time = !now ? "--:--" : formatHour(hour ?? localHour(now));
  const live = hour === null;
  const fallback = sky ? `linear-gradient(to bottom, ${rgb(sky.top)}, ${rgb(sky.horizon)} 70%, ${rgb(sky.shade)})` : undefined;

  return (
    <div
      data-open={hovering || dialOpen || undefined}
      data-vivid={vivid || undefined}
      className="group/sky relative [--sky-h:clamp(15rem,34vw,28rem)]"
    >
      <div
        ref={bannerRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[-4rem] h-(--sky-h) w-[min(100vw,calc(var(--sky-h)*4.5))] -translate-x-1/2 overflow-hidden opacity-70 transition-opacity duration-700 ease-out [mask-image:linear-gradient(to_bottom,#000_62%,transparent_90%)] group-data-open/sky:opacity-100 group-data-vivid/sky:opacity-100 motion-reduce:transition-none min-[100rem]:[mask-image:linear-gradient(to_bottom,#000_62%,transparent_90%),linear-gradient(to_right,transparent,#000_10%_90%,transparent)] min-[100rem]:[mask-composite:intersect]"
      >
        <div className="absolute inset-0" style={{ background: fallback }} />
        <canvas
          ref={canvasRef}
          className={`relative block size-full transition-opacity duration-1000 ease-out motion-reduce:transition-none ${ready ? "opacity-100" : "opacity-0"}`}
        />
        <div className="sky-grain absolute -inset-1/2" />
      </div>

      {/* holds the page's place under the sky, with where and when in the corner */}
      <div className="relative flex h-[calc(var(--sky-h)-5.5rem)] items-end justify-end">
        <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-zinc-500 tabular-nums transition-colors duration-700 group-data-open/sky:text-zinc-700 dark:group-data-open/sky:text-zinc-300">
          <span className="relative flex size-1.5">
            {live && <span className="absolute inset-0 animate-ping rounded-full bg-red-500 opacity-60 motion-reduce:animate-none" />}
            <span className={`relative size-1.5 rounded-full ${live ? "bg-red-500" : "bg-zinc-400"}`} />
          </span>
          Manchester · {time}
          {now && ` ${zoneName(now)}`}
          {weather.label && ` · ${weather.label}`}
        </span>
      </div>

      <div className="pointer-events-none absolute left-1/2 top-[-4rem] z-10 w-[min(100vw,calc(var(--sky-h)*4.5))] -translate-x-1/2">
        <div ref={dialRef} data-dial className="absolute left-3 top-3">
          <button
            ref={dialButtonRef}
            type="button"
            aria-label="Change the time of day"
            aria-expanded={dialOpen}
            onClick={() => setDialOpen((was) => !was)}
            className={`pointer-events-auto flex size-7 items-center justify-center rounded-full bg-black/35 text-zinc-200 ring-1 ring-white/15 transition-[opacity,background-color] duration-300 hover:bg-black/55 hover:text-white focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-white/50 ${
              dialOpen
                ? "bg-black/55 opacity-100"
                : "opacity-0 group-data-open/sky:opacity-100 [@media(hover:none)]:pointer-events-none [@media(hover:none)]:group-data-open/sky:pointer-events-auto"
            }`}
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="size-3.5" aria-hidden="true">
              <circle cx="8" cy="8" r="6.25" />
              <path d="M8 4.75V8l2.25 1.5" />
            </svg>
          </button>
          {dialOpen && (
            <div className="sky-dial pointer-events-auto absolute left-0 top-full mt-2 w-56 rounded-2xl border border-zinc-800 bg-zinc-900 px-4 pb-3 pt-4 shadow-2xl shadow-black/50">
              <SkyDial hour={hour} liveHour={now ? localHour(now) : 12} onChange={setHour} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
