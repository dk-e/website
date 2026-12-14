export const githubUsername = "dk-e";

const pinnedRepository: string | null = "website";

type Repository = {
  name: string;
  description: string | null;
  html_url: string;
  pushed_at: string;
  fork: boolean;
};

/** The repository is private, so this links to the project's site instead. */
const privateProject = {
  name: "inkshot",
  description: null,
  html_url: "https://tryinkshot.vercel.app",
};

async function githubFetch<T>(path: string): Promise<T> {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      // Unauthenticated limit is 60/hour per IP.
      ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }),
    },
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`GitHub returned ${response.status}`);
  }

  return response.json() as Promise<T>;
}

/** How many repositories the homepage lists. */
const SHOWN = 4;

async function getLatestRepositories() {
  const repositories: Repository[] = [];
  for (let page = 1; repositories.length < SHOWN; page++) {
    const batch = await githubFetch<Repository[]>(
      `/users/${githubUsername}/repos?sort=pushed&direction=desc&per_page=100&page=${page}`,
    );
    repositories.push(...batch.filter((repo) => !repo.fork));
    if (batch.length < 100) break;
  }
  return repositories.slice(0, SHOWN);
}

export async function getRepositories() {
  const [latest, pinnedResult] = await Promise.all([
    getLatestRepositories(),
    pinnedRepository
      ? githubFetch<Repository>(
          `/repos/${githubUsername}/${encodeURIComponent(pinnedRepository)}`,
        ).catch((error: unknown) => {
          console.error("Could not load pinned GitHub repository:", error);
          return null;
        })
      : Promise.resolve(null),
  ]);
  const pinned = pinnedResult && !pinnedResult.fork ? pinnedResult : null;

  return [
    ...(pinned ? [pinned] : []),
    privateProject,
    ...latest.filter((repo) => repo.name !== pinned?.name),
  ].slice(0, SHOWN);
}
