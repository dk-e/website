"use client";

import useSWR from "swr";

type NowPlaying = {
  isPlaying: boolean;
  title?: string;
  artist?: string;
  trackUrl?: string | null;
  albumArt?: string | null;
};

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function Music() {
  const { data } = useSWR<NowPlaying>("/api/spotify", fetcher, {
    refreshInterval: 10_000,
    keepPreviousData: true,
  });
  // Paused or stopped: the line goes away.
  if (!data?.isPlaying) return null;

  return (
    <p className="live-line">
      <span className="live-icon mt-0.5 self-start">
        {data.albumArt ? (
          // eslint-disable-next-line @next/next/no-img-element -- 16px Spotify thumbnail; not worth the image optimiser.
          <img
            src={data.albumArt}
            alt=""
            width={16}
            height={16}
            className="block size-4 rounded-[3px] bg-zinc-800 object-cover ring-1 ring-white/8"
          />
        ) : (
          <span className="block size-4 rounded-[3px] bg-zinc-800 object-cover ring-1 ring-white/8" />
        )}
      </span>
      <span className="min-w-0 wrap-anywhere text-pretty">
        Listening to{" "}
        {data.trackUrl ? (
          <a
            href={data.trackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="link-underline text-zinc-900 dark:text-zinc-100"
          >
            {data.title}
          </a>
        ) : (
          <span className="text-zinc-900 dark:text-zinc-100">{data.title}</span>
        )}{" "}
        by {data.artist}
      </span>
    </p>
  );
}
