"use client";

import type { ComponentProps } from "react";
import { play } from "../lib/sound";

/** A <summary> that sounds when it opens or closes its <details>. */
export default function SoundSummary(props: ComponentProps<"summary">) {
  return (
    <summary
      {...props}
      onClick={(event) => {
        // The click lands before the browser toggles it.
        const details = event.currentTarget.parentElement as HTMLDetailsElement;
        play(details.open ? "close" : "open");
      }}
    />
  );
}
