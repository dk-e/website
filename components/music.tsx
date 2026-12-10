"use client";

import useSWR from "swr";

type NowPlaying = { isPlaying: boolean; title?: string; artist?: string; trackUrl?: string | null };

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function Music() {
  const { data } = useSWR<NowPlaying>("/api/spotify", fetcher, {
    refreshInterval: 10_000,
    keepPreviousData: true,
  });
  if (!data?.isPlaying) return null;

  return (
    <p className="text-sm text-zinc-400">
      Listening to{" "}
      {data.trackUrl ? (
        <a href={data.trackUrl} target="_blank" rel="noopener noreferrer" className="link-underline">
          {data.title}
        </a>
      ) : (
        data.title
      )}{" "}
      by {data.artist}.
    </p>
  );
}
