import type { Metadata } from "next";
import Link from "next/link";
import { Undo2 } from "lucide-react";

export const metadata: Metadata = { title: "Page Not Found" };

function LastTram() {
  return (
    <svg viewBox="0 0 600 210" aria-hidden className="w-full">
      <defs>
        <linearGradient id="dusk" x2="0" y2="1">
          <stop stopColor="#000" />
          <stop offset=".6" stopColor="#383557" />
          <stop offset="1" stopColor="#c08176" />
        </linearGradient>
        <linearGradient id="mist">
          <stop offset=".68" stopColor="white" />
          <stop offset=".77" stopColor="black" />
        </linearGradient>
        <mask id="end-of-line">
          <rect width="600" height="160" fill="url(#mist)" />
        </mask>
        <pattern
          id="windows"
          width="12"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <rect width="12" height="16" fill="#1f1d33" />
          <path d="M3 3h3v5H3z" fill="#ffd29a" opacity=".32" />
        </pattern>
      </defs>
      <rect width="600" height="210" fill="url(#dusk)" />
      <circle cx="462" cy="54" r="21" fill="#fce7cb" />
      <path
        d="M0 160V90h55v30h37V68h52v42h90V87h50v33h44V59h12V42h30v78h104V87h37v20h40V68h49v142H0"
        fill="url(#windows)"
      />
      <path
        d="M0 111h37v40h86v-22h54v29h108v-32h27v41h92v-32h62v18h55v-33h79v90H0"
        fill="#131221"
      />
      <path d="M0 144H453v12h-9v9h-9v45H0" fill="#453540" />
      {[0, 110, 220, 330].map((x) => (
        <path
          key={x}
          transform={`translate(${x} 0)`}
          d="M10 210v-7a42 42 0 0 1 84 0v7"
          fill="#000"
        />
      ))}
      <path
        d="M0 144H453M0 100H432M60 95v49m165-49v49m165-49v49"
        stroke="#0f0e18"
        strokeWidth="3"
      />
      <g mask="url(#end-of-line)">
        <g className="last-tram">
          <path
            d="m60 117 15-9-15-7h15"
            fill="none"
            stroke="#000"
            strokeWidth="2"
          />
          {[0, 66].map((x) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <path d="M0 141v-19q0-6 6-6h50q5 0 9 15v10z" fill="#ffcf36" />
              <path d="M0 120h60l4 11H0z" fill="#292537" />
              <path
                d="M5 125h12m3 0h10m13 0h9"
                stroke="#ffedbe"
                strokeWidth="7"
              />
              <path d="M33 119h8v20h-8z" fill="#51445a" />
              <circle cx="62" cy="136" r="2" fill="#fff" />
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}

export default function NotFound() {
  return (
    <section className="my-auto space-y-5 text-center">
      <LastTram />
      <h1 className="page-title">404 · End of the line</h1>
      <p className="text-zinc-400">There’s no stop at this address.</p>
      <Link href="/" className="more-link">
        <Undo2 size={16} /> Back to Manchester
      </Link>
    </section>
  );
}
