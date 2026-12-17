import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import BackLink from "../../components/back-link";
import { Contributions, ContributionsPlaceholder } from "../../components/contributions";
import { githubUsername } from "../../lib/github";
import Mugshot from "./mugshot";
import { Loft, Paperline, Presence } from "./demos";

export const metadata: Metadata = {
  title: "Projects",
  description: "A few things I’ve built, with interactive demos.",
};

export const revalidate = 3600;

const github = `https://github.com/${githubUsername}`;
const projects = [
  {
    name: "Mugshot",
    icon: "mugshot.svg",
    description: "Freeze your Mac’s screen and capture just the bit you need.",
    href: "https://trymugshot.vercel.app",
    link: "Visit Mugshot",
    Demo: Mugshot,
  },
  {
    name: "Paperline",
    icon: "paperline.png",
    description: "Read and annotate PDFs in Chrome, all on your device.",
    href: `${github}/paperline`,
    link: "View on GitHub",
    Demo: Paperline,
  },
  {
    name: "Loft",
    icon: "loft.png",
    description: "Send files to Cloudflare R2 from your Mac menu bar.",
    href: "https://loft-drive.vercel.app",
    link: "Visit Loft",
    Demo: Loft,
  },
  {
    name: "Presence",
    icon: "presence.png",
    description: "Let visitors to this site see when I’m at my Mac.",
    href: `${github}/presence`,
    link: "View on GitHub",
    Demo: Presence,
  },
];

export default function ProjectsPage() {
  return (
    <div className="space-y-9">
      <header className="space-y-4">
        <BackLink href="/" />
        <h1 className="page-title">Projects</h1>
      </header>
      <section aria-label="Contributions">
        <Suspense fallback={<ContributionsPlaceholder />}>
          <Contributions />
        </Suspense>
      </section>
      <section aria-labelledby="selected">
        <h2 id="selected" className="section-kicker mb-2">Selected projects</h2>
        {projects.map(({ name, icon, description, href, link, Demo }, index) => (
          <details key={name} name="projects" open={index === 0} className="group border-b border-zinc-800">
            <summary className="flex cursor-pointer list-none items-center gap-3 py-4 pr-1 sm:gap-4 [&::-webkit-details-marker]:hidden">
              <Image src={`/projects/${icon}`} alt="" width={40} height={40} unoptimized
                className="shrink-0 motion-safe:transition-transform motion-safe:group-has-[summary:hover]:-rotate-6" />
              <span className="flex-1">
                <span className="block font-semibold">{name}</span>
                <span className="block text-sm text-pretty text-zinc-400">{description}</span>
              </span>
              <Plus aria-hidden className="size-4 text-zinc-400 group-open:rotate-45 group-open:text-accent motion-safe:transition-transform" />
            </summary>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
              <Demo />
              <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-2 text-sm text-accent hover:underline">
                {link} <ArrowUpRight aria-hidden className="size-4" />
              </a>
            </div>
          </details>
        ))}
        <a className="more-link mt-6" href={`${github}?tab=repositories`} target="_blank" rel="noopener noreferrer">
          More on GitHub <ArrowUpRight aria-hidden className="size-4" />
        </a>
      </section>
    </div>
  );
}
