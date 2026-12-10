import { ArrowUpRight } from "lucide-react";
import { getRepositories, githubUsername } from "../lib/github";

const captions = new Map([
  ["website", "My writing, travel map and live status"],
  ["paperline", "Read and annotate PDFs in Chrome"],
  ["presence", "Live status from my Mac’s menu bar"],
]);

export function RepositoryListPlaceholder() {
  return (
    <div className="repo-list" role="status">
      <span className="sr-only">Loading repositories</span>
    </div>
  );
}

export async function RepositoryList() {
  let repositories;
  try {
    repositories = await getRepositories();
  } catch (error) {
    console.error("Could not load GitHub repositories:", error);
    return (
      <p className="repo-list home-data-reveal text-sm text-zinc-500">
        Repositories are temporarily unavailable. You can still browse them on GitHub below.
      </p>
    );
  }

  return (
    <ul className="repo-list home-data-reveal">
      {repositories.map((repo) => (
        <li key={repo.name}>
          <a
            href={repo.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="index-row repo-row"
          >
            <span className="index-title">{repo.name}</span>
            {(captions.has(repo.name) || repo.description) && (
              <>
                <span className="index-leader" aria-hidden="true" />
                <span className="repo-caption">{(captions.get(repo.name) ?? repo.description)?.replace(/\.$/, "")}</span>
              </>
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function AllRepositoriesLink() {
  return (
    <a
      href={`https://github.com/${githubUsername}?tab=repositories`}
      target="_blank"
      rel="noopener noreferrer"
      className="repo-more group inline-flex items-center gap-1"
    >
      <span>All repositories</span>
      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </a>
  );
}
