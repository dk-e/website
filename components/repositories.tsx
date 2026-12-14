import { ArrowUpRight } from "lucide-react";
import { getRepositories, githubUsername } from "../lib/github";

const captions = new Map([
  ["inkshot", "Screenshots and screen recording for macOS"],
  ["website", "My writing, travel map and live status"],
  ["paperline", "Read and annotate PDFs in Chrome"],
  ["presence", "Live status from my Mac’s menu bar"],
]);

// Holds the list's height while it loads, so the page below doesn't jump.
const listHeight = "min-h-[9.04rem] max-[480px]:min-h-[15.96rem]";

export function RepositoryListPlaceholder() {
  return (
    <div className={listHeight} role="status">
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
      <p className={`${listHeight} home-data-reveal text-sm text-zinc-500`}>
        Repositories are temporarily unavailable. You can still browse them on GitHub below.
      </p>
    );
  }

  return (
    <ul className={`${listHeight} home-data-reveal`}>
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
                <span className="min-w-0 flex-[0_1_auto] text-right text-balance text-(--muted) max-[480px]:text-left max-[480px]:text-[.875rem] max-[480px]:text-pretty max-[480px]:text-zinc-500">{(captions.get(repo.name) ?? repo.description)?.replace(/\.$/, "")}</span>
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
      className="more-link group"
    >
      <span>All repositories</span>
      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </a>
  );
}
