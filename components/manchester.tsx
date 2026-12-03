"use client";

import { useState } from "react";

export default function Manchester() {
  const [active, setActive] = useState(false);

  return (
    <>
      <button
        type="button"
        className="place-trigger"
        aria-pressed={active}
        title="Manchester after rain"
        onClick={() => setActive((wasActive) => !wasActive)}
      >
        Manchester, UK
      </button>
      {active && (
        <span aria-hidden="true" className="manchester-scene">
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
          <span className="worker-bee" />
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
