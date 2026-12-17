import type { ReactNode } from "react";

// The old gaming PC, with the Mac backing up to it over Tailscale.
function Homeserver() {
  return (
    <>
      <path d="M0 82h160v18H0z" fill="#131221" />
      <rect x="22" y="26" width="38" height="56" rx="3" fill="#1f1d33" stroke="#4b466b" />
      <rect x="27" y="31" width="28" height="34" rx="2" fill="#0c0b16" />
      <g className="server-fan">
        <circle cx="41" cy="48" r="11" fill="none" stroke="#b4befe" strokeWidth="1.5" />
        <path d="M41 48q-6-3-3-9 5 2 3 9 3-6 9-3-2 5-9 3 6 3 3 9-5-2-3-9-3 6-9 3 2-5 9-3" fill="#b4befe" opacity=".75" />
      </g>
      <circle className="server-led" cx="29" cy="73" r="1.8" fill="#a6e3a1" />
      <path d="M36 73h17" stroke="#4b466b" strokeWidth="2" strokeLinecap="round" />

      <path d="M41 22C52 4 106 4 118 44" fill="none" stroke="#b4befe" strokeOpacity=".45" strokeDasharray="1 4" strokeLinecap="round" />
      {[0, 1, 2].map((i) => (
        <rect key={i} className="server-packet" x="-3" y="-3" width="6" height="6" rx="1.5" fill="#ffcf36" style={{ animationDelay: `${i * 0.55}s` }} />
      ))}

      <rect x="94" y="48" width="48" height="31" rx="2.5" fill="#1f1d33" stroke="#71717a" />
      <path d="M88 79h60l-3 4H91z" fill="#a1a1aa" />
      <text x="118" y="62" textAnchor="middle" fontSize="6.5" fill="#e4e4e7">backed up</text>
      <path d="M102 69h32" stroke="#3f3b5c" strokeWidth="3" strokeLinecap="round" />
      <path className="server-bar" d="M102 69h32" pathLength="1" stroke="#ffcf36" strokeWidth="3" strokeLinecap="round" />
    </>
  );
}

// Hyper and T go down, and the terminal opens.
function Mac() {
  return (
    <>
      <path d="M0 0h160v7H0z" fill="#09090b" opacity=".6" />
      <rect x="12" y="15" width="84" height="52" rx="4" fill="#e4e4e7" />
      <path d="M12 24h84" stroke="#a1a1aa" strokeWidth=".7" />
      <path d="M20 33h44M20 41h60M20 49h36" stroke="#a1a1aa" strokeWidth="3" strokeLinecap="round" />
      <g className="mac-terminal">
        <rect x="62" y="28" width="86" height="50" rx="4" fill="#11111b" stroke="#4b466b" strokeWidth=".7" />
        <circle cx="68" cy="34" r="1.6" fill="#f38ba8" />
        <circle cx="73.5" cy="34" r="1.6" fill="#ffcf36" />
        <circle cx="79" cy="34" r="1.6" fill="#a6e3a1" />
        <text x="68" y="49" fontSize="8" className="scene-mono" fill="#b4befe">~ ❯</text>
        <rect x="87" y="42" width="4.5" height="8.5" fill="#e4e4e7" />
      </g>
      <g fontSize="7" fontWeight="600" textAnchor="middle" fill="#f4f4f5">
        <g className="mac-key">
          <rect x="12" y="78" width="36" height="15" rx="3.5" fill="#27272a" stroke="#71717a" strokeWidth=".7" />
          <text x="30" y="88">hyper</text>
        </g>
        <g className="mac-key mac-key-t">
          <rect x="52" y="78" width="16" height="15" rx="3.5" fill="#27272a" stroke="#71717a" strokeWidth=".7" />
          <text x="60" y="88">T</text>
        </g>
      </g>
    </>
  );
}

// The first thing anyone types.
function HelloWorld() {
  return (
    <>
      <rect x="14" y="15" width="132" height="70" rx="5" fill="#11111b" stroke="#4b466b" strokeWidth=".8" />
      <path d="M14 27h132" stroke="#313244" strokeWidth=".8" />
      <circle cx="21.5" cy="21" r="1.8" fill="#f38ba8" />
      <circle cx="28" cy="21" r="1.8" fill="#ffcf36" />
      <circle cx="34.5" cy="21" r="1.8" fill="#a6e3a1" />
      <g fontSize="9.5" className="scene-mono">
        <text x="22" y="45" fill="#b4befe">❯</text>
        <text className="hello-typed" x="33" y="45" fill="#e4e4e7">echo hello world</text>
        <g className="hello-output">
          <text x="22" y="60" fill="#ffcf36">hello world</text>
          <text x="22" y="75" fill="#b4befe">❯</text>
          <rect x="33" y="67.5" width="5.5" height="9.5" fill="#e4e4e7" />
        </g>
      </g>
    </>
  );
}

// The left arrow goes down, the ship moves, and the signal reaches a NAND gate.
// Its other input is already on, so the output goes off.
function Nandglass() {
  return (
    <>
      <rect x="12" y="14" width="72" height="50" rx="4" fill="#1f1d33" stroke="#4b466b" />
      <rect x="17" y="19" width="62" height="40" rx="1.5" fill="#cdd5c7" />
      <path d="M17 24h62" stroke="#15181b" strokeWidth=".7" />
      <path d="M20 21.5h9M69 21.5h7" stroke="#15181b" strokeWidth="1.4" />
      <rect x="20" y="27" width="56" height="29" fill="#15181b" />
      <path d="M26 33h1M41 30h1M69 37h1M33 44h1M52 41h1M72 49h1M24 51h1" stroke="#cdd5c7" />
      <path d="M59 31h4v1h1v3h-1v1h-4v-1h-1v-3h1z" fill="#cdd5c7" />
      <path className="glass-ship" d="M39 47h2v2h1v2h2v3h-2v-1h-4v1h-2v-3h2v-2h1z" fill="#cdd5c7" />

      <g className="glass-key">
        <rect x="12" y="75" width="18" height="16" rx="3.5" fill="#27272a" stroke="#71717a" strokeWidth=".7" />
        <path d="M25 83h-8m3-3-3 3 3 3" fill="none" stroke="#f4f4f5" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M30 83h66" stroke="#4b466b" strokeWidth="1.5" />
      <path className="glass-signal" d="M30 83h66" pathLength="1" stroke="#ffcf36" strokeWidth="1.5" />

      <circle cx="121" cy="66" r="28" fill="#11111b" stroke="#b4befe" strokeWidth="1.2" />
      <g fill="none" strokeWidth="1.5">
        <path d="M99 58h13M96 74h16M136 66h13" stroke="#4b466b" />
        <path d="M99 58h13" stroke="#ffcf36" />
        <path className="glass-in" d="M96 74h16" stroke="#ffcf36" />
        <path className="glass-out" d="M138 66h11" stroke="#ffcf36" opacity="0" />
        <path d="M112 53h8a13 13 0 0 1 0 26h-8z" fill="#1f1d33" stroke="#e4e4e7" strokeLinejoin="round" />
        <circle cx="135.5" cy="66" r="2.5" fill="#11111b" stroke="#e4e4e7" />
      </g>
    </>
  );
}

// The compiler reads its own source, and out comes the same compiler.
function Kova() {
  return (
    <>
      <path d="M0 82h160v18H0z" fill="#131221" />
      <g className="kova-source">
        <path d="M28 8h23l7 7v29H28z" fill="#e4e4e7" />
        <path d="M51 8v7h7z" fill="#a1a1aa" />
        <path d="M33 20h7M36 26h16M36 32h11M33 38h3" stroke="#71717a" strokeWidth="2" strokeLinecap="round" />
        <path d="M33 20h4" stroke="#7f849c" strokeWidth="2" strokeLinecap="round" />
      </g>
      <path d="M72 64h15m-4-4 4 4-4 4" fill="none" stroke="#b4befe" strokeOpacity=".6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      {[18, 92].map((x, copy) => (
        <g key={x} className={copy ? "kova-copy" : "kova-compiler"}>
          <rect x={x} y="46" width="50" height="36" rx="4" fill="#1f1d33" stroke="#b4befe" />
          <path d={`M${x + 8} 46h34`} stroke="#09090b" strokeWidth="3" strokeLinecap="round" />
          <text x={x + 25} y="69" textAnchor="middle" fontSize="11" className="scene-mono" fill="#e4e4e7">kova</text>
        </g>
      ))}
    </>
  );
}

// Keyed by slug. A post without one simply has no picture.
const scenes: Record<string, () => ReactNode> = {
  nandglass: Nandglass,
  kova: Kova,
  homeserver: Homeserver,
  mac: Mac,
  "hello-world": HelloWorld,
};

export const hasScene = (slug: string) => slug in scenes;

/** A post's little film: plays through once when `playing`, and loops while hovered. */
export default function PostScene({ slug, playing = true }: { slug: string; playing?: boolean }) {
  const Scene = scenes[slug];
  if (!Scene) return null;
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" className="post-scene" data-playing={playing || undefined}>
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
