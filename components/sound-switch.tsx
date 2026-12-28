"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useSyncExternalStore } from "react";
import { onSoundChange, setSound, soundOn } from "../lib/sound";

export default function SoundSwitch() {
  const on = useSyncExternalStore(onSoundChange, soundOn, () => true);
  const Icon = on ? Volume2 : VolumeX;

  return (
    <button
      type="button"
      aria-label="Sound effects"
      aria-pressed={on}
      title={on ? "Sound on" : "Sound off"}
      onClick={() => setSound(!on)}
      className="-m-2 cursor-pointer p-2 transition-colors hover:text-accent focus-visible:text-accent"
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );
}
