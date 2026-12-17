import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import Tip from "./tip";

const MUGSHOT = "https://trymugshot.vercel.app";

// Mugshot's mascot: a window with a straight face.
function Suspect({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 34 42" aria-hidden="true" className={className}>
      <g fill="#16201b" fillOpacity=".2">
        <rect x="6" y="3.5" width="24" height="20" rx="3.4" />
        <rect x="2" y="27.5" width="32" height="30" rx="8" />
      </g>
      <path
        fill="#ff5a1f"
        d="M14 20h4v6h6a8 8 0 0 1 8 8v8H0v-8a8 8 0 0 1 8-8h6z"
      />
      <rect x="4" y="2" width="24" height="20" rx="3.4" fill="#fff" />
      <g fill="#16201b">
        <rect x="11" y="9" width="2.2" height="4" rx="1.1" />
        <rect x="18.8" y="9" width="2.2" height="4" rx="1.1" />
        <rect x="13.8" y="16" width="4.4" height="1" rx=".5" />
      </g>
    </svg>
  );
}

// A suspect waddles past, the shortcut stops them mid-step, and they're captured.
function Freeze() {
  return (
    <>
      <span aria-hidden="true" className="scene freeze">
        <Suspect className="freeze-suspect" />
        <span className="freeze-area" />
        <span className="freeze-flash" />
        <span className="freeze-keys">
          <kbd>⇧</kbd>
          <kbd>⌘</kbd>
          <kbd>4</kbd>
        </span>
        <span className="scene-done">
          <Check /> Copied
        </span>
      </span>
      <span className="scene-note">Everything holds still while you pick.</span>
      <span className="scene-aside">
        The app you were in keeps the keyboard.
      </span>
    </>
  );
}

// A scan passes over a picture, and the words it finds are typed out below.
function ReadText() {
  return (
    <>
      <span aria-hidden="true" className="scene read">
        <span className="read-photo">
          <span className="read-small">Wi-Fi password</span>
          <span className="read-large">flat-white-42</span>
        </span>
        <span className="read-scan" />
        <span className="read-result">
          <span className="read-typed">flat-white-42</span>
          <span className="scene-done">
            <Check /> Copied
          </span>
        </span>
      </span>
      <span className="scene-note">Text in a picture, ready to paste.</span>
      <span className="scene-aside">Read on your Mac, never uploaded.</span>
    </>
  );
}

export default function Building() {
  return (
    <section
      aria-labelledby="building"
      className="home-reveal space-y-4 [--home-delay:180ms]"
    >
      <h2 id="building" className="section-kicker">
        Building
      </h2>
      <p className="leading-[1.65] text-[#54544e] dark:text-zinc-100">
        <a
          href={MUGSHOT}
          target="_blank"
          rel="noopener noreferrer"
          className="chip"
        >
          Mugshot
        </a>{" "}
        is a screenshot tool for Mac. Press a shortcut and your screen{" "}
        <Tip tip={<Freeze />} className="glass-scene">
          freezes
        </Tip>
        , so you can take the part you want, mark it up and get on with your
        day. It records video and{" "}
        <Tip tip={<ReadText />} className="glass-scene">
          reads text
        </Tip>{" "}
        out of pictures too.
      </p>
      <a
        href={MUGSHOT}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-center gap-3 rounded-lg border border-zinc-200 bg-white/60 p-1.5 pr-4 outline-none transition-colors hover:border-zinc-400 focus-visible:border-accent dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-600 dark:focus-visible:border-accent"
      >
        <span className="scene-wall relative h-12 w-18 shrink-0 overflow-hidden rounded-md">
          <Suspect className="absolute bottom-0 left-1/2 h-10 -translate-x-1/2 origin-bottom transition-transform duration-300 ease-out motion-safe:group-hover:scale-115" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">Caught on screen.</span>
          <span className="block truncate text-xs text-zinc-500">
            {new URL(MUGSHOT).host}
          </span>
        </span>
        <ArrowRight
          aria-hidden="true"
          className="size-4 shrink-0 text-zinc-500 transition group-hover:text-accent motion-safe:group-hover:translate-x-0.5"
        />
      </a>
      <Link href="/projects" className="more-link group">
        <span>All projects</span>
        <ArrowUpRight
          aria-hidden="true"
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      </Link>
    </section>
  );
}
