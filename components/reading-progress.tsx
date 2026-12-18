"use client";

import { useEffect, useRef } from "react";

export default function ReadingProgress() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(hover: hover) and (width >= 40rem)");
    const bar = root.current!;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      const progress =
        max > 0 ? Math.min(Math.max(el.scrollTop / max, 0), 1) : 0;
      bar.style.setProperty("--progress", String(progress));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const sync = () => {
      bar.hidden = !desktop.matches;
      if (desktop.matches) {
        update();
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);
      } else {
        stop();
      }
    };
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    }

    sync();
    desktop.addEventListener("change", sync);
    return () => {
      desktop.removeEventListener("change", sync);
      stop();
    };
  }, []);

  return (
    <div
      ref={root}
      hidden
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 origin-left transform-[scaleX(var(--progress,0))] bg-accent"
    />
  );
}
