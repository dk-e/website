import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Star } from "lucide-react";
import BackLink from "../../components/back-link";
import { Contributions, ContributionsPlaceholder } from "../../components/contributions";
import { LanguageDot } from "../../components/language";
import { getAllRepositories, githubUsername, type Repository } from "../../lib/github";

export const metadata: Metadata = {
  title: "Projects",
  description: "Things I've built, straight from GitHub.",
};

// GitHub data is cached for an hour; rebuild the page on the same beat.
export const revalidate = 3600;

const formatMonth = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

function ProjectRow({ repo }: { repo: Repository }) {
  return (
    <li>
      <Link href={`/projects/${encodeURIComponent(repo.name)}`} className="index-row group block! py-2.5!">
        <span className="flex items-baseline gap-[.65rem]">
          <span className="index-title">{repo.name}</span>
          <span className="index-leader" aria-hidden="true" />
          <span className="flex shrink-0 items-center gap-3 text-xs tabular-nums text-zinc-500">
            {repo.stargazers_count > 0 && (
              <span className="inline-flex items-center gap-1" aria-label={`${repo.stargazers_count} stars`}>
                <Star aria-hidden="true" className="size-3" />
                {repo.stargazers_count}
              </span>
            )}
            {repo.language && (
              <span className="inline-flex items-center gap-1.5 max-[480px]:hidden">
                <LanguageDot language={repo.language} />
                {repo.language}
              </span>
            )}
            <time dateTime={repo.pushed_at}>{formatMonth(repo.pushed_at)}</time>
          </span>
        </span>
        {repo.description && (
          <span className="mt-0.5 block text-sm text-pretty text-(--muted)">
            {repo.description.replace(/\.$/, "")}
          </span>
        )}
      </Link>
    </li>
  );
}

export default async function ProjectsPage() {
  let repositories: Repository[] | null = null;
  try {
    repositories = await getAllRepositories();
  } catch (error) {
    console.error("Could not load GitHub repositories:", error);
  }

  const active = repositories?.filter((repo) => !repo.archived) ?? [];
  const archived = repositories?.filter((repo) => repo.archived) ?? [];
  const years = Map.groupBy(active, (repo) => new Date(repo.pushed_at).getFullYear());

  return (
    <div className="space-y-10 [--muted:var(--color-zinc-500)] [--rule:color-mix(in_srgb,currentColor_24%,transparent)] dark:[--muted:var(--color-zinc-400)]">
      <section className="space-y-4">
        <BackLink href="/" />
        <h1 className="page-title">Projects</h1>
        <p className="text-sm leading-relaxed text-(--muted)">
          Everything I’ve made public on{" "}
          <a href={`https://github.com/${githubUsername}`} target="_blank" rel="noopener noreferrer" className="link-underline">
            GitHub
          </a>
          , most recently worked on first.
        </p>
      </section>

      <section aria-label="Contributions">
        <Suspense fallback={<ContributionsPlaceholder />}>
          <Contributions />
        </Suspense>
      </section>

      {repositories === null ? (
        <p className="text-sm text-zinc-500">
          Projects are temporarily unavailable. You can still browse them on{" "}
          <a href={`https://github.com/${githubUsername}?tab=repositories`} target="_blank" rel="noopener noreferrer" className="link-underline">
            GitHub
          </a>
          .
        </p>
      ) : (
        <div className="space-y-7">
          {[...years].map(([year, repos]) => (
            <section key={year} aria-label={String(year)} className="grid grid-cols-[4rem_minmax(0,1fr)] items-baseline max-[480px]:grid-cols-1 max-[480px]:gap-1">
              <h2 className="text-sm font-medium tabular-nums tracking-[0.04em] text-zinc-500">{year}</h2>
              <ul>
                {repos.map((repo) => <ProjectRow key={repo.name} repo={repo} />)}
              </ul>
            </section>
          ))}
          {archived.length > 0 && (
            <section aria-label="Archived" className="space-y-1 pt-3">
              <h2 className="text-sm font-medium tracking-[0.04em] text-zinc-500">Archived</h2>
              <ul className="pl-16 opacity-70 max-[480px]:pl-0">
                {archived.map((repo) => <ProjectRow key={repo.name} repo={repo} />)}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
