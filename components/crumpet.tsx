import styles from "./crumpet.module.css";

const BODY =
  "M131 0C131 34.8 103.16 49.6752 61.4 58C38.068 62.6512 20.876 65.2 0 65.2C-20.876 65.2 -38.068 62.6512 -61.4 58C-103.16 49.6752 -131 34.8 -131 0C-131 -34.8 -103.16 -52.797 -61.4 -58C-38.068 -60.907 -20.876 -62.5 0 -62.5C20.876 -62.5 38.068 -60.907 61.4 -58C103.16 -52.797 131 -34.8 131 0Z";

// The logo's larger holes; the rest are too small to see at this size.
const HOLES = [
  [-80.4, -41, 6.7, 4.4],
  [5.3, -33.5, 6.1, 4],
  [98.7, -36.5, 8, 5.3],
  [-47.4, -33.9, 7.1, 4.7],
  [110.5, -47.6, 6.8, 4.5],
  [-19.8, -26.4, 6.3, 4.2],
] as const;

/** A link to Crumpet, whose mascot climbs out of the word on hover or focus. */
export default function Crumpet() {
  return (
    <a href="https://crumpet.cc" className={styles.link}>
      Crumpet
      <span className={styles.window} aria-hidden="true">
        <svg className={styles.mascot} viewBox="-135 -130 270 176">
          <linearGradient id="crumpet-dough" x1="0" y1="0" x2="0" y2="1">
            <stop offset=".25" stopColor="#F8C97C" />
            <stop offset=".85" stopColor="#EBAE5B" />
          </linearGradient>
          <clipPath id="crumpet-body">
            <path d={BODY} />
          </clipPath>
          <path d={BODY} fill="url(#crumpet-dough)" />
          <g clipPath="url(#crumpet-body)">
            <path
              d="M-140 -88H140V-42.92Q0 -12.76 -140 -42.92Z"
              fill="#FCE3AC"
            />
            {HOLES.map(([cx, cy, rx, ry]) => (
              <ellipse
                key={cx}
                cx={cx}
                cy={cy}
                rx={rx}
                ry={ry}
                fill="#A8622A"
              />
            ))}
            <path d="M-140 30.16Q0 64.96 140 30.16V98H-140Z" fill="#B4582A" />
          </g>
          <g className={styles.eyes} fill="#21130D">
            <ellipse cx="-42" cy="8" rx="11.5" ry="17" />
            <ellipse cx="34" cy="8" rx="11.5" ry="17" />
          </g>
          <path
            d="M-21 26Q-4 45 13 26"
            fill="none"
            stroke="#21130D"
            strokeWidth="10"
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
      </span>
    </a>
  );
}
