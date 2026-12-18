"use client";

import { useEffect, useState } from "react";
import { clockTime, localHour, relativeToReader, zoneName } from "../lib/sky";
import Tip from "./tip";

// The time there, to the second, while it's showing.
function LocalTime() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const hour = localHour(now);
  return (
    <>
      <svg
        aria-hidden="true"
        className="size-10"
        viewBox="-20 -20 40 40"
        fill="none"
        stroke="currentColor"
      >
        <circle r="19" className="stroke-zinc-600" />
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d="M0 -17v2"
            transform={`rotate(${i * 30})`}
            opacity={i % 3 ? 0.35 : 0.9}
          />
        ))}
        <g strokeLinecap="round">
          <path
            d="M0 0V-9"
            strokeWidth="2"
            transform={`rotate(${hour * 30})`}
          />
          <path
            d="M0 0V-13"
            strokeWidth="1.5"
            transform={`rotate(${(hour % 1) * 360})`}
          />
          <path
            d="M0 3V-15"
            className="stroke-accent motion-reduce:hidden"
            transform={`rotate(${now.getSeconds() * 6})`}
          />
        </g>
        <circle r="1.5" className="fill-accent stroke-none" />
      </svg>
      <span>
        <span className="block text-base font-medium tabular-nums">
          {clockTime(now)}{" "}
          <span className="text-xs text-zinc-400">{zoneName(now)}</span>
        </span>
        <span className="block text-xs text-zinc-400">
          {relativeToReader(now)}
        </span>
      </span>
    </>
  );
}

export default function Manchester() {
  return (
    <Tip tip={<LocalTime />} compact>
      Manchester
    </Tip>
  );
}
