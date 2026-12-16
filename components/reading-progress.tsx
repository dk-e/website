"use client";

import { useEffect, useRef } from "react";
import { TramSide } from "./tram";

// A lavender wire along the top of the window that runs out as the post is scrolled, with a
// tram hanging from the end of it. It's hidden where the contents beside the post have their own.
// It writes the styles straight to the elements, once per frame, so scrolling never re-renders React.
export default function ReadingProgress({ contentsBeside }: { contentsBeside: boolean }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      const progress = max > 0 ? Math.min(Math.max(el.scrollTop / max, 0), 1) : 0;
      root.current?.style.setProperty("--progress", String(progress));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div ref={root} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50">
      <div className="h-0.5 origin-left transform-[scaleX(var(--progress,0))] bg-accent" />
      <div className={`w-11.5 transform-[translateX(calc(var(--progress,0)*(100vw-100%)))] ${contentsBeside ? "xl:hidden" : ""}`}>
        <TramSide className="w-full" />
      </div>
    </div>
  );
}
