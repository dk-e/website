"use client";

import { Eye } from "lucide-react";
import { useEffect, useState } from "react";

// Posts already counted in this tab, so a remount (Strict Mode, or coming back
// to the post with the back button) doesn't count the same reader twice.
const counted = new Map<string, Promise<number | null>>();

function load(slug: string, count: boolean) {
  const url = `/api/views/${encodeURIComponent(slug)}`;
  const request = () =>
    fetch(url, { method: count ? "POST" : "GET" })
      .then((r) => r.json() as Promise<{ views: number | null }>)
      .then((body) => body.views)
      .catch(() => null);

  if (!count) return request();
  if (!counted.has(slug)) counted.set(slug, request());
  return counted.get(slug)!;
}

// The view count for a post. With `count`, opening the page adds a view.
export default function Views({ slug, count = false }: { slug: string; count?: boolean }) {
  const [views, setViews] = useState<number | null | undefined>(undefined);

  useEffect(() => {
    let live = true;
    load(slug, count).then((v) => live && setViews(v));
    return () => {
      live = false;
    };
  }, [slug, count]);

  // Redis is down or not configured: leave the count out rather than show a wrong one.
  if (views === null) return null;

  return (
    <span className="inline-flex items-center gap-1.5">
      <Eye aria-hidden="true" className="size-3.5" />
      {views === undefined ? (
        <>
          <span className="h-2 w-14 rounded-full bg-current/20 motion-safe:animate-pulse" />
          <span className="sr-only">Loading views</span>
        </>
      ) : (
        <span className="motion-safe:animate-[home-fade_240ms_ease-out]">
          {views.toLocaleString("en-GB")} {views === 1 ? "view" : "views"}
        </span>
      )}
    </span>
  );
}
