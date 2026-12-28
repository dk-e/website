import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  Contributions,
  ContributionsPlaceholder,
} from "../../components/contributions";
import { ArrowUpRight, Plus } from "lucide-react";
import BackLink from "../../components/back-link";
import SoundSummary from "../../components/sound-summary";
import { githubUsername } from "../../lib/github";
import Mugshot from "./mugshot";
import { Loft, Paperline, Presence } from "./demos";

export const metadata: Metadata = {
  title: "Projects",
  description: "Tools I’ve built, interactive demos and experiments.",
};

const github = `https://github.com/${githubUsername}`;
const tools = [
  {
    name: "Paperline",
    description:
      "A PDF reader for Chrome. Highlights and notes stay on your device.",
    href: `${github}/paperline`,
    link: "View on GitHub",
    Demo: Paperline,
  },
  {
    name: "Loft",
    description:
      "Drop a file into the Mac menu bar and get a link back from Cloudflare R2.",
    href: "https://loft-drive.vercel.app",
    link: "Visit Loft",
    Demo: Loft,
  },
  {
    name: "Presence",
    description: "The little Mac app that tells this site when I’m at my desk.",
    href: `${github}/presence`,
    link: "View on GitHub",
    Demo: Presence,
  },
  {
    name: "Mugshot",
    description: "Freeze your Mac’s screen while you pick what to capture.",
    href: "https://trymugshot.vercel.app",
    link: "Visit Mugshot",
    Demo: Mugshot,
  },
];

const experiments = [
  {
    name: "Nandglass",
    description:
      "A 16-bit computer built from 1,528 NAND gates. You can play a game on it.",
    href: "/experiments#nandglass",
  },
  {
    name: "Kova",
    description: "A programming language that compiles itself.",
    href: "/experiments#kova",
  },
];

const section = "grid items-start gap-2 sm:grid-cols-[9rem_1fr] sm:gap-6";
const row =
  "flex items-center justify-between gap-4 py-3.5 transition-colors hover:text-accent focus-visible:text-accent";
const descriptionStyle =
  "mt-1 block text-sm leading-relaxed text-pretty text-zinc-400";

export default function ProjectsPage() {
  return (
    <div className="space-y-12">
      <header className="space-y-4">
        <BackLink href="/" />
        <h1 className="page-title">Projects</h1>
        <p className="max-w-[56ch] leading-relaxed text-pretty text-zinc-400">
          Some of these started with “I wish I had a tool for that”. Others were
          just an excuse to figure out how something works.
        </p>
      </header>

      <Suspense fallback={<ContributionsPlaceholder />}>
        <Contributions />
      </Suspense>

      <section className={section}>
        <h2 className="font-semibold sm:pt-3.5">Tools</h2>
        <div className="min-w-0 divide-y divide-white/10">
          {tools.map(({ name, description, href, link, Demo }) => (
            <details key={name} name="tools" className="group">
              <SoundSummary
                className={`${row} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
              >
                <span>
                  <span className="font-medium">{name}</span>
                  <span className={descriptionStyle}>{description}</span>
                </span>
                <Plus
                  aria-hidden
                  className="size-4 shrink-0 text-zinc-400 group-open:rotate-45 group-open:text-accent motion-safe:transition-transform"
                />
              </SoundSummary>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
                <Demo />
                <a
                  href={href}
                  className="inline-flex items-center gap-1 py-2 text-sm text-accent hover:underline"
                >
                  {link} <ArrowUpRight aria-hidden className="size-4" />
                </a>
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className={section}>
        <h2 className="font-semibold sm:pt-3.5">Experiments</h2>
        <div className="divide-y divide-white/10">
          {experiments.map(({ name, description, href }) => (
            <Link key={name} href={href} className={row}>
              <span>
                <span className="font-medium">{name}</span>
                <span className={descriptionStyle}>{description}</span>
              </span>
              <ArrowUpRight
                aria-hidden
                className="size-4 shrink-0 text-zinc-400"
              />
            </Link>
          ))}
        </div>
      </section>

      <a className="more-link" href={`${github}?tab=repositories`}>
        More on GitHub <ArrowUpRight aria-hidden className="size-4" />
      </a>
    </div>
  );
}
