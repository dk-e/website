import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Post } from "../lib/blog";
import { formatDate } from "../lib/blog";

function Card({
  post,
  direction,
}: {
  post: Post;
  direction: "older" | "newer";
}) {
  const Arrow = direction === "older" ? ArrowLeft : ArrowRight;
  return (
    <Link
      href={`/blog/${post.slug}`}
      rel={direction === "older" ? "prev" : "next"}
      className={`group flex flex-col gap-1.5 rounded-xl border border-zinc-800 bg-[#0f0f11] px-5 py-4 transition-colors hover:border-zinc-700 ${
        direction === "newer" ? "sm:col-start-2 sm:items-end sm:text-right" : ""
      }`}
    >
      <span className="section-kicker inline-flex items-center gap-1.5">
        {direction === "older" && (
          <Arrow
            aria-hidden="true"
            className="size-3 transition-transform group-hover:-translate-x-0.5"
          />
        )}
        {direction === "older" ? "Older" : "Newer"}
        {direction === "newer" && (
          <Arrow
            aria-hidden="true"
            className="size-3 transition-transform group-hover:translate-x-0.5"
          />
        )}
      </span>
      <span className="font-semibold text-zinc-50 transition-colors group-hover:text-accent">
        {post.metadata.title}
      </span>
      <span className="text-xs tabular-nums text-zinc-500">
        {formatDate(post.metadata.date)}
      </span>
    </Link>
  );
}

// The posts either side of this one, at the foot of the page.
export default function PostNav({
  older,
  newer,
}: {
  older: Post | undefined;
  newer: Post | undefined;
}) {
  if (!older && !newer) return null;
  return (
    <nav aria-label="More posts" className="grid gap-3 sm:grid-cols-2">
      {older && <Card post={older} direction="older" />}
      {newer && <Card post={newer} direction="newer" />}
    </nav>
  );
}
