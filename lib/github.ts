export const githubUsername = "dk-e";

const pinnedRepository: string | null = "website";

/** Repositories left out of /projects: the profile README isn't a project. */
const hidden = new Set([githubUsername]);

export type Repository = {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  pushed_at: string;
  fork: boolean;
  private: boolean;
  archived: boolean;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  topics?: string[];
  default_branch: string;
  license: { spdx_id: string; name: string } | null;
};

/** The repository is private, so it has no project page: link to its own site instead. */
const privateProject = {
  name: "inkshot",
  description: null,
  href: "https://tryinkshot.vercel.app",
};

export type Commit = {
  sha: string;
  html_url: string;
  commit: { message: string; author: { date: string } | null };
};

export class GitHubError extends Error {
  constructor(public status: number) {
    super(`GitHub returned ${status}`);
  }
}

const REVALIDATE = 3600;

function headers(accept = "application/vnd.github+json") {
  return {
    Accept: accept,
    // Unauthenticated limit is 60/hour per IP.
    ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }),
  };
}

async function githubRequest(path: string, accept?: string) {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: headers(accept),
    next: { revalidate: REVALIDATE },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new GitHubError(response.status);
  return response;
}

async function githubFetch<T>(path: string): Promise<T> {
  return (await githubRequest(path)).json() as Promise<T>;
}

/** Every public, non-fork repository, most recently pushed first. */
export async function getAllRepositories() {
  const repositories: Repository[] = [];
  for (let page = 1; ; page++) {
    const batch = await githubFetch<Repository[]>(
      `/users/${githubUsername}/repos?sort=pushed&direction=desc&per_page=100&page=${page}`,
    );
    repositories.push(...batch.filter((repo) => !repo.fork && !hidden.has(repo.name)));
    if (batch.length < 100) return repositories;
  }
}

/** How many repositories the homepage lists. */
const SHOWN = 4;

export async function getRepositories() {
  const [all, pinnedResult] = await Promise.all([
    getAllRepositories(),
    pinnedRepository
      ? getRepository(pinnedRepository).catch((error: unknown) => {
          console.error("Could not load pinned GitHub repository:", error);
          return null;
        })
      : Promise.resolve(null),
  ]);

  return [
    ...(pinnedResult ? [pinnedResult] : []),
    privateProject,
    ...all.filter((repo) => repo.name !== pinnedResult?.name && !repo.archived),
  ].slice(0, SHOWN);
}

/** One of my own repositories, or null if there's no such (non-fork) repository. */
export async function getRepository(name: string) {
  try {
    const repo = await githubFetch<Repository>(
      `/repos/${githubUsername}/${encodeURIComponent(name)}`,
    );
    // GitHub follows renames, so check the name too, and only show my own work.
    if (repo.private || repo.fork || hidden.has(repo.name) || repo.name.toLowerCase() !== name.toLowerCase())
      return null;
    return repo;
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return null;
    throw error;
  }
}

/** Bytes of code per language, largest first. */
export async function getLanguages(name: string) {
  const languages = await githubFetch<Record<string, number>>(
    `/repos/${githubUsername}/${encodeURIComponent(name)}/languages`,
  );
  return Object.entries(languages).sort(([, a], [, b]) => b - a);
}

export async function getCommits(name: string, count = 5) {
  try {
    return await githubFetch<Commit[]>(
      `/repos/${githubUsername}/${encodeURIComponent(name)}/commits?per_page=${count}`,
    );
  } catch (error) {
    // 409: the repository is empty.
    if (error instanceof GitHubError && error.status === 409) return [];
    throw error;
  }
}

/** The README as GitHub renders (and sanitises) it, or null if there isn't one. */
export async function getReadme(name: string) {
  try {
    const response = await githubRequest(
      `/repos/${githubUsername}/${encodeURIComponent(name)}/readme`,
      "application/vnd.github.html+json",
    );
    return response.text();
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return null;
    throw error;
  }
}

export type ContributionDay = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 };

const levels = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
} as const;

/**
 * The last year of contributions, as weeks of days (Sunday first).
 * Uses the GraphQL API when there's a GITHUB_TOKEN (it requires one), and
 * otherwise reads the public calendar GitHub draws on the profile page.
 */
export async function getContributions(): Promise<ContributionDay[][]> {
  if (process.env.GITHUB_TOKEN) {
    const response = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        query: `query($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar {
          weeks { contributionDays { date contributionCount contributionLevel } }
        } } } }`,
        variables: { login: githubUsername },
      }),
      next: { revalidate: REVALIDATE },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new GitHubError(response.status);
    const { data } = (await response.json()) as {
      data: { user: { contributionsCollection: { contributionCalendar: { weeks: {
        contributionDays: { date: string; contributionCount: number; contributionLevel: keyof typeof levels }[];
      }[] } } } };
    };
    return data.user.contributionsCollection.contributionCalendar.weeks.map((week) =>
      week.contributionDays.map((day) => ({
        date: day.date,
        count: day.contributionCount,
        level: levels[day.contributionLevel],
      })),
    );
  }

  const response = await fetch(`https://github.com/users/${githubUsername}/contributions`, {
    next: { revalidate: REVALIDATE },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new GitHubError(response.status);
  const html = await response.text();

  // Each day is a <td data-date data-level id>, with a <tool-tip for=id> saying "N contributions on …".
  const counts = new Map<string, number>();
  for (const [, id, text] of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)</g))
    counts.set(id!, Number.parseInt(text!.replace(/,/g, ""), 10) || 0);

  const days: ContributionDay[] = [];
  for (const [cell] of html.matchAll(/<td[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const date = /data-date="([^"]+)"/.exec(cell)![1]!;
    const level = Number(/data-level="(\d)"/.exec(cell)?.[1] ?? 0) as ContributionDay["level"];
    const id = /\bid="([^"]+)"/.exec(cell)?.[1];
    days.push({ date, level, count: (id && counts.get(id)) || 0 });
  }
  if (days.length === 0) throw new Error("GitHub's contribution calendar changed shape");

  // The table is laid out by weekday row; regroup it into weeks.
  days.sort((a, b) => a.date.localeCompare(b.date));
  const weeks: ContributionDay[][] = [];
  for (const day of days) {
    if (new Date(`${day.date}T00:00:00Z`).getUTCDay() === 0 || weeks.length === 0) weeks.push([]);
    weeks.at(-1)!.push(day);
  }
  return weeks;
}

// GitHub's own language colours (github-linguist), for the ones I write in.
const languageColors: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Swift: "#F05138",
  Go: "#00ADD8",
  Python: "#3572A5",
  Shell: "#89e051",
  HTML: "#e34c26",
  CSS: "#663399",
  Rust: "#dea584",
  C: "#555555",
  "C++": "#f34b7d",
  Java: "#b07219",
  Ruby: "#701516",
  Lua: "#000080",
  Dockerfile: "#384d54",
  MDX: "#fcb32c",
  SCSS: "#c6538c",
  Astro: "#ff5a03",
  Svelte: "#ff3e00",
  Vue: "#41b883",
  Nix: "#7e7eff",
  PowerShell: "#012456",
  Makefile: "#427819",
};

export function languageColor(language: string) {
  return languageColors[language] ?? "#8b8b93";
}
