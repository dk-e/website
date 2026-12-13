import { CalendarDays, Clock } from "lucide-react";
import { formatDate, readingTime } from "../lib/blog";
import LikeButton from "./like-button";
import Views from "./views";

type Props = {
  slug: string;
  date: string;
  content: string;
  month?: "short" | "long";
  // Count this render as a view: true on the post itself, false where it's only listed.
  count?: boolean;
  // Show the like button too: on the post itself.
  likes?: boolean;
};

// Date, read time, views and likes, in one quiet line under a post's title.
export default function PostMeta({ slug, date, content, month = "short", count = false, likes = false }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-x-[1.125rem] gap-y-1.5 text-sm tabular-nums text-zinc-500">
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays aria-hidden="true" className="size-3.5" />
        <time dateTime={new Date(date).toISOString()}>{formatDate(date, month)}</time>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Clock aria-hidden="true" className="size-3.5" />
        {readingTime(content)} min read
      </span>
      <Views slug={slug} count={count} />
      {likes && <LikeButton slug={slug} />}
    </div>
  );
}
