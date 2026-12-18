"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { isFestive } from "../lib/festive";

// Checked once a minute, so it stops by itself after Twelfth Night even on a
// page left open. False on the server, so it only shows on the reader's clock.
const subscribe = (onChange: () => void) => {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
};

type Flake = {
  x: number;
  y: number;
  r: number;
  speed: number;
  sway: number;
  phase: number;
  alpha: number;
};

const FRAME_MS = 1000 / 30;

/** Snow drifting down over the home page, at Christmas. */
export default function Snowfall() {
  // Only on the home page: it gets in the way of reading everywhere else.
  const home = usePathname() === "/";
  const festive =
    useSyncExternalStore(
      subscribe,
      () => isFestive(),
      () => false,
    ) && home;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!festive || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    const make = (anywhere: boolean): Flake => {
      const r = 0.6 + Math.random() ** 2 * 2.2;
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -r * 2,
        r,
        // the bigger ones are nearer, so fall faster
        speed: 14 + r * 16 + Math.random() * 10,
        sway: 6 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.3 + Math.random() * 0.5,
      };
    };
    const resize = () => {
      const ratio = Math.min(devicePixelRatio, 2);
      width = innerWidth;
      height = innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.round(
        Math.min(140, Math.max(35, (width * height) / 12_000)),
      );
      flakes = flakes.slice(0, count);
      while (flakes.length < count) flakes.push(make(true));
    };
    resize();
    addEventListener("resize", resize);

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (document.hidden || now - last < FRAME_MS - 2) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#fff";
      for (let i = 0; i < flakes.length; i++) {
        const flake = flakes[i]!;
        flake.y += flake.speed * dt;
        const x = flake.x + Math.sin(t * 0.6 + flake.phase) * flake.sway;
        if (flake.y - flake.r > height) {
          flakes[i] = make(false);
          continue;
        }
        ctx.globalAlpha = flake.alpha;
        ctx.beginPath();
        ctx.arc(x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", resize);
    };
  }, [festive]);

  if (!festive) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 size-full"
    />
  );
}
