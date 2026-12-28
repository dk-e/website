"use client";

import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import SkyDial from "./dial";
import { startSky } from "./renderer";
import { useClock } from "./use-clock";
import { bannerFor, isFestive } from "../../lib/festive";
import { play } from "../../lib/sound";
import {
  dateAtHour,
  FAIR_WEATHER,
  localHour,
  skyAt,
  type Weather,
} from "../../lib/sky";

const fetcher = (url: string) => fetch(url).then((response) => response.json());

const rgb = (colour: number[]) =>
  `rgb(${colour.map((value) => Math.round(value * 255)).join(",")})`;

/**
 * The sky over Manchester right now, across the top of the page: the sun
 * or moon where they really are, today's weather, trams and trains along
 * the viaduct. Hover to bring it up, and turn the dial to see another time.
 * At Christmas it snows, and there's a tree, a dressed-up train and more;
 * on Christmas Day and New Year's Day a plane tows a banner over.
 */
export default function ManchesterSky() {
  const now = useClock();
  const [hour, setHour] = useState<number | null>(null);
  const [hovering, setHovering] = useState(false);
  const [dialOpen, setDialOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const { data: weather = FAIR_WEATHER } = useSWR<Weather>(
    "/api/weather",
    fetcher,
    {
      refreshInterval: 15 * 60_000,
      revalidateOnFocus: false,
    },
  );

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
        date: () =>
          input.current.hour === null
            ? new Date()
            : dateAtHour(input.current.hour),
        weather: () => input.current.weather,
        festive: () => isFestive(),
        banner: () => bannerFor(),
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

  // Typing "ho ho ho" (spaces or not) at Christmas sends a banner over.
  useEffect(() => {
    let typed = "";
    const key = (event: KeyboardEvent) => {
      if (
        (event.target as Element).closest("input, textarea, [contenteditable]")
      )
        return;
      if (event.key.length !== 1) return;
      typed = (typed + event.key.toLowerCase())
        .replace(/[^a-z]/g, "")
        .slice(-6);
      if (typed === "hohoho" && isFestive())
        skyRef.current?.flyBanner(bannerFor() ?? "Merry Christmas!");
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);

  // Bright while the pointer is over the sky; on touch, a tap toggles it.
  useEffect(() => {
    const over = (event: PointerEvent) => {
      const box = bannerRef.current?.getBoundingClientRect();
      return (
        !!box &&
        event.clientY >= box.top &&
        event.clientY < box.bottom - box.height * 0.2
      );
    };
    const move = (event: PointerEvent) =>
      event.pointerType === "mouse" && setHovering(over(event));
    const leave = () => setHovering(false);
    const tap = (event: PointerEvent) => {
      if (event.pointerType === "mouse") return;
      if (
        (event.target as Element).closest(
          "a, button, [role=button], [data-dial]",
        )
      )
        return;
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

  function toggleDial(open: boolean) {
    play(open ? "open" : "close");
    setDialOpen(open);
  }

  useEffect(() => {
    if (!dialOpen) return;
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      toggleDial(false);
      dialButtonRef.current?.focus();
    };
    const outside = (event: PointerEvent) => {
      if (!dialRef.current?.contains(event.target as Node)) toggleDial(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, [dialOpen]);

  const shown = now && (hour === null ? now : dateAtHour(hour, now));
  const sky = shown && skyAt(shown);
  // Dusk and night are the best of it: show them in full.
  const vivid = !!sky && sky.night > 0.15;
  const fallback = sky
    ? `linear-gradient(to bottom, ${rgb(sky.top)}, ${rgb(sky.horizon)} 70%, ${rgb(sky.shade)})`
    : undefined;

  return (
    <div
      data-open={hovering || dialOpen || undefined}
      data-vivid={vivid || undefined}
      className="group/sky relative [--sky-h:clamp(14rem,29vw,24rem)]"
    >
      <div
        ref={bannerRef}
        aria-hidden="true"
        className="w-screen dark:w-[min(100vw,calc(var(--sky-h)*4.5))] pointer-events-none shadow-[inset_0_-1px_0_#0000001a] transition-opacity duration-700 ease-out motion-reduce:transition-none dark:opacity-70 dark:shadow-none dark:mask-b-from-88% dark:mask-b-to-100% dark:group-data-open/sky:opacity-100 dark:group-data-vivid/sky:opacity-100 dark:min-[135rem]:mask-x-from-90% absolute left-1/2 top-[-4rem] h-(--sky-h) -translate-x-1/2 overflow-hidden"
      >
        <div className="absolute inset-0" style={{ background: fallback }} />
        <canvas
          ref={canvasRef}
          className={`relative block size-full transition-opacity duration-1000 ease-out motion-reduce:transition-none ${ready ? "opacity-100" : "opacity-0"}`}
        />
      </div>

      <div className="h-[calc(var(--sky-h)-4rem)]" />

      <div className="w-screen dark:w-[min(100vw,calc(var(--sky-h)*4.5))] pointer-events-none absolute left-1/2 top-[-4rem] z-10 -translate-x-1/2">
        <div ref={dialRef} data-dial className="absolute left-3 top-3">
          <button
            ref={dialButtonRef}
            type="button"
            aria-label="Change the time of day"
            aria-expanded={dialOpen}
            onClick={() => toggleDial(!dialOpen)}
            className={`pointer-events-auto flex size-7 items-center justify-center rounded-full bg-black/35 text-zinc-200 ring-1 ring-white/15 transition-[opacity,background-color] duration-300 hover:bg-black/55 hover:text-white focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-white/50 ${
              dialOpen
                ? "bg-black/55 opacity-100"
                : "opacity-0 group-data-open/sky:opacity-100 [@media(hover:none)]:pointer-events-none [@media(hover:none)]:group-data-open/sky:pointer-events-auto"
            }`}
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="size-3.5"
              aria-hidden="true"
            >
              <circle cx="8" cy="8" r="6.25" />
              <path d="M8 4.75V8l2.25 1.5" />
            </svg>
          </button>
          {dialOpen && (
            <div className="pointer-events-auto motion-safe:animate-[sky-dial-in_.18s_ease-out] absolute left-0 top-full mt-2 w-56 rounded-2xl border border-zinc-800 bg-zinc-900 px-4 pb-3 pt-4 shadow-2xl shadow-black/50">
              <SkyDial
                hour={hour}
                liveHour={now ? localHour(now) : 12}
                onChange={setHour}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
