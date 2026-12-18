import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowUpRight, Archive, GitFork, Scale, Star } from "lucide-react";
import BackLink from "../../../components/back-link";
import { LanguageBar } from "../../../components/language";
import {
  getCommits,
  getLanguages,
  getReadme,
  getRepository,
} from "../../../lib/github";
import { prepareReadme } from "../../../lib/readme";

type Props = { params: Promise<{ name: string }> };

// Build each project's page the first time it's visited, then keep it for an hour.
export async function generateStaticParams() {
  return [];
}
export const revalidate = 3600;

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const repo = await getRepository(
    decodeURIComponent((await params).name),
  ).catch(() => null);
  if (!repo) return {};
  return {
    title: repo.name,
    description: repo.description ?? `${repo.name}, a project by Dan Keenan.`,
    openGraph: {
      title: repo.name,
      description: repo.description ?? undefined,
      url: `/projects/${repo.name}`,
    },
  };
}

export default async function Project({ params }: Props) {
  const repo = await getRepository(decodeURIComponent((await params).name));
  if (!repo) notFound();

  // The README matters most; the rest of the page still renders if these fail.
  const [languages, commits, readme] = await Promise.all([
    getLanguages(repo.name).catch(() => []),
    getCommits(repo.name).catch(() => []),
    getReadme(repo.name).then((html) => html && prepareReadme(html, repo)),
  ]);

  const homepage = repo.homepage?.trim() || null;
  const meta = "inline-flex items-center gap-1.5";

  return (
    <div className="space-y-10 [--rule:color-mix(in_srgb,currentColor_24%,transparent)]">
      <section className="space-y-4">
        <BackLink href="/projects" />
        <div className="space-y-2">
          <h1 className="page-title">{repo.name}</h1>
          {repo.description && (
            <p className="text-pretty leading-relaxed text-zinc-600 dark:text-zinc-400">
              {repo.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-[1.125rem] gap-y-1.5 text-sm tabular-nums text-zinc-500">
          {repo.archived && (
            <span className={meta}>
              <Archive aria-hidden="true" className="size-3.5" />
              Archived
            </span>
          )}
          <span className={meta}>
            <Star aria-hidden="true" className="size-3.5" />
            {repo.stargazers_count}{" "}
            {repo.stargazers_count === 1 ? "star" : "stars"}
          </span>
          {repo.forks_count > 0 && (
            <span className={meta}>
              <GitFork aria-hidden="true" className="size-3.5" />
              {repo.forks_count} {repo.forks_count === 1 ? "fork" : "forks"}
            </span>
          )}
          {repo.license && repo.license.spdx_id !== "NOASSERTION" && (
            <span className={meta}>
              <Scale aria-hidden="true" className="size-3.5" />
              {repo.license.spdx_id}
            </span>
          )}
          <span>
            Updated{" "}
            <time dateTime={repo.pushed_at}>{formatDate(repo.pushed_at)}</time>
          </span>
        </div>

        {repo.topics && repo.topics.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Topics">
            {repo.topics.map((topic) => (
              <li
                key={topic}
                className="rounded-full border border-zinc-200 px-2 py-0.5 text-xs text-zinc-500 dark:border-zinc-800"
              >
                {topic}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {homepage && (
            <a
              href={homepage}
              target="_blank"
              rel="noopener noreferrer"
              className="more-link group"
            >
              <span>
                {homepage.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </a>
          )}
          <a
            href={repo.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="more-link group"
          >
            <span>View on GitHub</span>
            <ArrowUpRight
              aria-hidden="true"
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </a>
        </div>
      </section>

      {languages.length > 0 && (
        <section className="space-y-4">
          <h2 className="section-kicker">Languages</h2>
          <LanguageBar languages={languages} />
        </section>
      )}

      {commits.length > 0 && (
        <section className="space-y-3">
          <h2 className="section-kicker">Recent commits</h2>
          <ul>
            {commits.map((commit) => (
              <li key={commit.sha}>
                <a
                  href={commit.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="index-row"
                >
                  <span className="index-title min-w-0 truncate">
                    {commit.commit.message.split("\n")[0]}
                  </span>
                  <span className="index-leader" aria-hidden="true" />
                  <span className="shrink-0 font-mono text-xs text-zinc-500">
                    {commit.sha.slice(0, 7)}
                  </span>
                  {commit.commit.author && (
                    <time
                      dateTime={commit.commit.author.date}
                      className="shrink-0 text-xs tabular-nums text-zinc-500 max-[480px]:hidden"
                    >
                      {formatDate(commit.commit.author.date)}
                    </time>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {readme && (
        <section className="space-y-4">
          <h2 className="section-kicker">Readme</h2>
          <article
            className="readme prose prose-zinc max-w-none dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: readme }}
          />
        </section>
      )}
    </div>
  );
}
