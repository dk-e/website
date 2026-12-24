"use client";

import { useState } from "react";
import styles from "./crumpet.module.css";

const BODY =
  "M131 0C131 34.8 103.16 49.6752 61.4 58C38.068 62.6512 20.876 65.2 0 65.2C-20.876 65.2 -38.068 62.6512 -61.4 58C-103.16 49.6752 -131 34.8 -131 0C-131 -34.8 -103.16 -52.797 -61.4 -58C-38.068 -60.907 -20.876 -62.5 0 -62.5C20.876 -62.5 38.068 -60.907 61.4 -58C103.16 -52.797 131 -34.8 131 0Z";

/** Crumpet's mascot, with a bolder face and no holes so it reads at the size of the text. */
function Mascot({ hopping, onLand }: { hopping: boolean; onLand: () => void }) {
  return (
    <svg
      className={styles.mascot}
      viewBox="-135 -126 270 194"
      aria-hidden="true"
      data-hopping={hopping || undefined}
      onAnimationEnd={onLand}
    >
      <linearGradient id="crumpet-dough" x1="0" y1="0" x2="0" y2="1">
        <stop offset=".25" stopColor="#F8C97C" />
        <stop offset=".85" stopColor="#EBAE5B" />
      </linearGradient>
      <clipPath id="crumpet-body">
        <path d={BODY} />
      </clipPath>
      <path d={BODY} fill="url(#crumpet-dough)" />
      <g clipPath="url(#crumpet-body)">
        <path d="M-140 -88H140V-42.92Q0 -12.76 -140 -42.92Z" fill="#FCE3AC" />
        <path d="M-140 30.16Q0 64.96 140 30.16V98H-140Z" fill="#B4582A" />
      </g>
      <g className={styles.eyes} fill="#21130D">
        <ellipse cx="-46" cy="4" rx="15" ry="21" />
        <ellipse cx="38" cy="4" rx="15" ry="21" />
      </g>
      <path
        d="M-23 25Q-4 46 15 25"
        fill="none"
        stroke="#21130D"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <g transform="translate(-4 -50)">
        <path
          d="M-88 -1C-90 -17 -40 -24 8 -24C60 -24 104 -16 106 2C107 10 106 20 106 34A12.5 12.5 0 0 1 81 34V25C81 14 69 13 67 21A9.5 9.5 0 0 1 48 20C46 12 34 13 12 13C-30 14 -86 14 -88 -1Z"
          fill="#F6AE1C"
        />
        <g className={styles.butter}>
          <g
            transform="translate(0 -7) rotate(-5)"
            strokeWidth="7"
            strokeLinejoin="round"
          >
            <path
              d="M42 -38L68 -58V-22L42 -2Z"
              fill="#EDA91B"
              stroke="#EDA91B"
            />
            <path
              d="M-62 -41L-34 -61H68L42 -41Z"
              fill="#FFF4BF"
              stroke="#FFF4BF"
            />
            <path d="M-62 -38H42V-2H-62Z" fill="#FFD34A" stroke="#FFD34A" />
          </g>
        </g>
      </g>
    </svg>
  );
}

/** The underline as melted butter, as wide as the word; the long drip runs off the tail of the p. */
function Melt() {
  return (
    <svg className={styles.melt} viewBox="0 0 66 30" aria-hidden="true">
      <rect className={styles.pool} width="66" height="2.4" rx="1.2" />
      {/* clips the drips, so they come out from under the pool */}
      <svg y="1.8" width="66" height="24" overflow="hidden">
        <path
          className={styles.drip}
          d="M36.2 -1V0C41.15 0 43.76 3.15 43.76 7.2V7.8C43.76 9.2 43.2 9.6 43.2 11A2 2 0 0 0 47.2 11C47.2 9.6 46.64 9.2 46.64 7.8V7.2C46.64 3.15 49.25 0 54.2 0V-1Z"
        />
        <path
          className={styles.drip}
          d="M7 -1V0C11.4 0 13.78 2 13.78 2.58C13.78 3.77 13.3 4.11 13.3 5.3A1.7 1.7 0 0 0 16.7 5.3C16.7 4.11 16.22 3.77 16.22 2.58C16.22 2 18.6 0 23 0V-1Z"
        />
      </svg>
      <circle className={styles.drop} cx="45.2" cy="13" r="1.7" />
    </svg>
  );
}

/** A link to Crumpet: on hover or focus its mascot hops and the name melts. */
export default function Crumpet() {
  // Held in state so that a hop always lands, even if the pointer has gone.
  const [hopping, setHopping] = useState(false);
  const hop = () => setHopping(true);

  return (
    <a
      href="https://crumpet.cc"
      className={styles.link}
      onPointerEnter={hop}
      onFocus={hop}
    >
      <Mascot hopping={hopping} onLand={() => setHopping(false)} />
      <span className={styles.name}>
        <span className={styles.letters}>Crumpet</span>
        <Melt />
      </span>
    </a>
  );
}
