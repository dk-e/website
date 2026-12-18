import { CalendarDays, Clock } from "lucide-react";
import { formatDate, readingTime } from "../lib/blog";
import Views from "./views";

type Props = {
  slug: string;
  date: string;
  content: string;
};

// Date, read time and views, in one quiet line under a post's title.
export default function PostMeta({ slug, date, content }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-x-[1.125rem] gap-y-1.5 text-sm tabular-nums text-zinc-500">
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays aria-hidden="true" className="size-3.5" />
        <time dateTime={new Date(date).toISOString()}>
          {formatDate(date, "long")}
        </time>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Clock aria-hidden="true" className="size-3.5" />
        {readingTime(content)} min read
      </span>
      <Views slug={slug} />
    </div>
  );
}
