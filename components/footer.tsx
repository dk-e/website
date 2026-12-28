import { version } from "next/package.json";
import Edge from "./edge";
import SoundSwitch from "./sound-switch";

const commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7);

const links = [
  ["GitHub", "https://git.new/dan-"],
  ["LinkedIn", "https://www.linkedin.com/in/--dan"],
  ["X", "https://x.com/lootings"],
] as const;

export default function Footer() {
  return (
    <footer className="mt-auto pt-20 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <nav
        aria-label="Footer"
        className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-t border-white/10 pt-5 text-xs text-zinc-400 sm:gap-x-5 sm:text-sm [&_a]:transition-colors [&_a:hover]:text-accent [&_a:focus-visible]:text-accent"
      >
        {links.map(([label, href]) => (
          <a key={label} href={href}>
            {label}
          </a>
        ))}
        <SoundSwitch />
        <Edge build={`next ${version}${commit ? ` (${commit})` : ""}`} />
      </nav>
    </footer>
  );
}
