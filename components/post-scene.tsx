import type { ReactNode } from "react";

// The old gaming PC, with the Mac backing up to it over Tailscale.
function Homeserver() {
  return (
    <>
      <path d="M0 82h160v18H0z" fill="#131221" />
      <rect
        x="22"
        y="26"
        width="38"
        height="56"
        rx="3"
        fill="#1f1d33"
        stroke="#4b466b"
      />
      <rect x="27" y="31" width="28" height="34" rx="2" fill="#0c0b16" />
      <g className="server-fan">
        <circle
          cx="41"
          cy="48"
          r="11"
          fill="none"
          stroke="#b4befe"
          strokeWidth="1.5"
        />
        <path
          d="M41 48q-6-3-3-9 5 2 3 9 3-6 9-3-2 5-9 3 6 3 3 9-5-2-3-9-3 6-9 3 2-5 9-3"
          fill="#b4befe"
          opacity=".75"
        />
      </g>
      <circle className="server-led" cx="29" cy="73" r="1.8" fill="#a6e3a1" />
      <path
        d="M36 73h17"
        stroke="#4b466b"
        strokeWidth="2"
        strokeLinecap="round"
      />

      <path
        d="M41 22C52 4 106 4 118 44"
        fill="none"
        stroke="#b4befe"
        strokeOpacity=".45"
        strokeDasharray="1 4"
        strokeLinecap="round"
      />
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          className="server-packet"
          x="-3"
          y="-3"
          width="6"
          height="6"
          rx="1.5"
          fill="#ffcf36"
          style={{ animationDelay: `${i * 0.55}s` }}
        />
      ))}

      <rect
        x="94"
        y="48"
        width="48"
        height="31"
        rx="2.5"
        fill="#1f1d33"
        stroke="#71717a"
      />
      <path d="M88 79h60l-3 4H91z" fill="#a1a1aa" />
      <text x="118" y="62" textAnchor="middle" fontSize="6.5" fill="#e4e4e7">
        backed up
      </text>
      <path
        d="M102 69h32"
        stroke="#3f3b5c"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        className="server-bar"
        d="M102 69h32"
        pathLength="1"
        stroke="#ffcf36"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  );
}

// Hyper and T go down, and the terminal opens.
function Mac() {
  return (
    <>
      <path d="M0 0h160v7H0z" fill="#000" opacity=".6" />
      <rect x="12" y="15" width="84" height="52" rx="4" fill="#e4e4e7" />
      <path d="M12 24h84" stroke="#a1a1aa" strokeWidth=".7" />
      <path
        d="M20 33h44M20 41h60M20 49h36"
        stroke="#a1a1aa"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g className="mac-terminal">
        <rect
          x="62"
          y="28"
          width="86"
          height="50"
          rx="4"
          fill="#11111b"
          stroke="#4b466b"
          strokeWidth=".7"
        />
        <circle cx="68" cy="34" r="1.6" fill="#f38ba8" />
        <circle cx="73.5" cy="34" r="1.6" fill="#ffcf36" />
        <circle cx="79" cy="34" r="1.6" fill="#a6e3a1" />
        <text x="68" y="49" fontSize="8" className="scene-mono" fill="#b4befe">
          ~ ❯
        </text>
        <rect x="87" y="42" width="4.5" height="8.5" fill="#e4e4e7" />
      </g>
      <g fontSize="7" fontWeight="600" textAnchor="middle" fill="#f4f4f5">
        <g className="mac-key">
          <rect
            x="12"
            y="78"
            width="36"
            height="15"
            rx="3.5"
            fill="#27272a"
            stroke="#71717a"
            strokeWidth=".7"
          />
          <text x="30" y="88">
            hyper
          </text>
        </g>
        <g className="mac-key mac-key-t">
          <rect
            x="52"
            y="78"
            width="16"
            height="15"
            rx="3.5"
            fill="#27272a"
            stroke="#71717a"
            strokeWidth=".7"
          />
          <text x="60" y="88">
            T
          </text>
        </g>
      </g>
    </>
  );
}

// The first thing anyone types.
function HelloWorld() {
  return (
    <>
      <rect
        x="14"
        y="15"
        width="132"
        height="70"
        rx="5"
        fill="#11111b"
        stroke="#4b466b"
        strokeWidth=".8"
      />
      <path d="M14 27h132" stroke="#313244" strokeWidth=".8" />
      <circle cx="21.5" cy="21" r="1.8" fill="#f38ba8" />
      <circle cx="28" cy="21" r="1.8" fill="#ffcf36" />
      <circle cx="34.5" cy="21" r="1.8" fill="#a6e3a1" />
      <g fontSize="9.5" className="scene-mono">
        <text x="22" y="45" fill="#b4befe">
          ❯
        </text>
        <text className="hello-typed" x="33" y="45" fill="#e4e4e7">
          echo hello world
        </text>
        <g className="hello-output">
          <text x="22" y="60" fill="#ffcf36">
            hello world
          </text>
          <text x="22" y="75" fill="#b4befe">
            ❯
          </text>
          <rect x="33" y="67.5" width="5.5" height="9.5" fill="#e4e4e7" />
        </g>
      </g>
    </>
  );
}

// What the PC's own screen shows once t3os is installed.
function T3os() {
  return (
    <>
      <path d="M0 0h160v100H0z" fill="#11111b" />
      <path
        transform="translate(12 13) scale(3.75)"
        d="M1 0h2v1H1zM8 0h5v1H8zM1 1h2v1H1zM7 1h2v1H7zM12 1h2v1H12zM0 2h5v1H0zM12 2h2v1H12zM16 2h5v1H16zM24 2h6v1H24zM1 3h2v1H1zM12 3h2v1H12zM15 3h2v1H15zM20 3h2v1H20zM23 3h2v1H23zM1 4h2v1H1zM9 4h4v1H9zM15 4h2v1H15zM20 4h2v1H20zM23 4h2v1H23zM1 5h2v1H1zM12 5h2v1H12zM15 5h2v1H15zM20 5h2v1H20zM24 5h5v1H24zM1 6h2v1H1zM12 6h2v1H12zM15 6h2v1H15zM20 6h2v1H20zM28 6h2v1H28zM1 7h2v1H1zM4 7h2v1H4zM7 7h2v1H7zM12 7h2v1H12zM15 7h2v1H15zM20 7h2v1H20zM28 7h2v1H28zM2 8h3v1H2zM8 8h5v1H8zM16 8h5v1H16zM23 8h6v1H23z"
        fill="#ff55ff"
        shapeRendering="crispEdges"
      />
      <path d="M12 58h136v14H12z" fill="#39b54a" />
      <g fontSize="7.5" className="scene-mono">
        <text x="17" y="67.7" fill="#11111b">
          READY
        </text>
        <text x="12" y="87" fill="#e4e4e7">
          danbox login:
        </text>
        <rect x="75" y="80.5" width="4.5" height="8" fill="#e4e4e7" />
      </g>
    </>
  );
}

// Keyed by slug. A post without one simply has no picture.
const scenes: Record<string, () => ReactNode> = {
  t3os: T3os,
  homeserver: Homeserver,
  mac: Mac,
  "hello-world": HelloWorld,
};

export const hasScene = (slug: string) => slug in scenes;

/** A post's little film: plays through once when `playing`, and loops while hovered. */
export default function PostScene({
  slug,
  playing = true,
}: {
  slug: string;
  playing?: boolean;
}) {
  const Scene = scenes[slug];
  if (!Scene) return null;
  return (
    <svg
      viewBox="0 0 160 100"
      aria-hidden="true"
      className="post-scene"
      data-playing={playing || undefined}
    >
      <defs>
        <linearGradient id={`dusk-${slug}`} x2="0" y2="1">
          <stop stopColor="#14131f" />
          <stop offset=".55" stopColor="#383557" />
          <stop offset="1" stopColor="#c08176" />
        </linearGradient>
      </defs>
      <rect width="160" height="100" fill={`url(#dusk-${slug})`} />
      <Scene />
    </svg>
  );
}
