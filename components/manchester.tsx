"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

// Matches the scene-life animation in globals.css.
const SCENE_MS = 7200;

export default function Manchester() {
  const [run, setRun] = useState(0);
  const [active, setActive] = useState(false);
  const beeRef = useRef<HTMLSpanElement>(null);
  const sceneRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const bee = beeRef.current;
    const trigger = bee?.parentElement;
    const scene = sceneRef.current;
    if (!bee || !trigger || !scene) return;

    const city = scene.getBoundingClientRect();
    const label = trigger.getBoundingClientRect();
    const launchX = city.left + city.width * 0.53 - 50 - (label.left + label.width / 2);
    const launchY = city.top + 40 - label.top;
    const climbX = launchX * 0.55 + 18;
    const climbY = launchY * 0.48;

    const path = [
      `M ${launchX} ${launchY}`,
      `C ${launchX + 24} ${launchY - 9} ${climbX - 12} ${climbY + 33} ${climbX} ${climbY}`,
      `C ${climbX + 12} ${climbY - 33} 50 0 24 -16`,
      "C 11 -24 -22 -10 -32 -29",
      "C -45 -54 -9 -62 13 -56",
      "C 42 -48 50 -32 24 -16",
      "C 11 -8 -2 -15 -14 -18",
      "C -22 -20 -27 -15 -30 -16",
    ];
    bee.style.offsetPath = `path("${path.join(" ")}")`;
  }, [active, run]);

  // The scene plays once over the intro, then clears so the text stays readable.
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setActive(false), SCENE_MS);
    return () => clearTimeout(timer);
  }, [active, run]);

  return (
    <>
      <button
        type="button"
        className="place-trigger"
        aria-pressed={active}
        title="Manchester after rain"
        onClick={() => {
          setRun((n) => n + 1);
          setActive(true);
        }}
      >
        Manchester, UK
        {active && <span key={run} ref={beeRef} aria-hidden="true" className="worker-bee" />}
      </button>
      {active && (
        <span key={run} ref={sceneRef} aria-hidden="true" className="manchester-scene">
          <span className="roofline" />
          <span className="deansgate-towers">
            <span className="deansgate-tower" />
            <span className="deansgate-tower" />
            <span className="deansgate-tower" />
            <span className="deansgate-tower" />
          </span>
          <span className="etihad-stadium">
            <span className="etihad-masts" />
          </span>
          <span className="tram-track" />
          <span className="tram-run">
            <span className="tram">
              <span className="tram-car" />
              <span className="tram-car" />
            </span>
          </span>
        </span>
      )}
    </>
  );
}
