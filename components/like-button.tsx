"use client";

import { Heart } from "lucide-react";
import useSWR from "swr";

type Likes = { likes: number | null; liked: boolean };

const fetcher = (url: string) => fetch(url).then((r) => r.json() as Promise<Likes>);

// A heart and a count. One like per visitor (the server keys it to their address);
// pressing it again takes the like back. Shared state, so every copy on the page agrees.
export default function LikeButton({ slug, size = "sm" }: { slug: string; size?: "sm" | "lg" }) {
  const url = `/api/likes/${encodeURIComponent(slug)}`;
  const { data, mutate } = useSWR<Likes>(url, fetcher, { revalidateOnFocus: false });

  // Redis is down or not configured: leave the button out rather than show a broken one.
  if (data?.likes === null) return null;

  const toggle = () => {
    if (!data) return;
    const liked = !data.liked;
    const optimistic = { liked, likes: Math.max(0, (data.likes ?? 0) + (liked ? 1 : -1)) };
    mutate(
      fetch(url, { method: liked ? "POST" : "DELETE" }).then((r) => (r.ok ? (r.json() as Promise<Likes>) : data)),
      { optimisticData: optimistic, rollbackOnError: true, revalidate: false },
    );
  };

  const count = data?.likes ?? 0;
  const label = data
    ? `${data.liked ? "Unlike" : "Like"} this post (${count} ${count === 1 ? "like" : "likes"})`
    : "Like this post";

  if (size === "lg") {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={!data}
        aria-pressed={data?.liked ?? false}
        aria-label={label}
        className="group inline-flex items-center gap-2 rounded-full border border-zinc-800 px-4 py-2 text-sm tabular-nums text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100 aria-pressed:border-accent/50 aria-pressed:text-accent"
      >
        <Heart
          aria-hidden="true"
          className="size-4 transition-transform group-active:scale-90 group-aria-pressed:fill-current motion-safe:group-aria-pressed:animate-[like-pop_320ms_ease-out]"
        />
        {data ? (data.liked ? "Liked" : "Like") : "Like"}
        {data && <span className="text-zinc-500 group-aria-pressed:text-accent/80">{count.toLocaleString("en-GB")}</span>}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!data}
      aria-pressed={data?.liked ?? false}
      aria-label={label}
      className="group inline-flex items-center gap-1.5 tabular-nums transition-colors hover:text-zinc-200 aria-pressed:text-accent"
    >
      <Heart aria-hidden="true" className="size-3.5 group-aria-pressed:fill-current" />
      {data ? (
        <span className="motion-safe:animate-[home-fade_240ms_ease-out]">
          {count.toLocaleString("en-GB")} {count === 1 ? "like" : "likes"}
        </span>
      ) : (
        <>
          <span className="h-2 w-12 rounded-full bg-current/20 motion-safe:animate-pulse" />
          <span className="sr-only">Loading likes</span>
        </>
      )}
    </button>
  );
}
