"use client";

import { useEffect, useState } from "react";
import { clockTime, relativeToReader, zoneName } from "../lib/sky";
import Tip from "./tip";

// The time there, to the second, while it's showing.
function LocalTime() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <>
      <span className="glass-place">Manchester, England</span>
      <span className="glass-clock">
        {clockTime(now)} {zoneName(now)}
      </span>
      <span className="glass-relative">{relativeToReader(now)}</span>
    </>
  );
}

/** "Manchester, UK": hover, focus or tap it for the time there. */
export default function Manchester() {
  return <Tip tip={<LocalTime />}>Manchester</Tip>;
}
