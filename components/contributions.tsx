import type React from "react";
import { getContributions, type ContributionDay } from "../lib/github";

const formatDay = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

// Lavender (the site's accent) at four strengths, on a faint empty square.
const fills = [
  "color-mix(in srgb, currentColor 9%, transparent)",
  "color-mix(in srgb, var(--color-accent) 32%, transparent)",
  "color-mix(in srgb, var(--color-accent) 55%, transparent)",
  "color-mix(in srgb, var(--color-accent) 78%, transparent)",
  "var(--color-accent)",
];

// Holds the graph's height while it loads, so the page below doesn't jump.
const height =
  "min-h-[calc((100cqw-52*var(--gap))/53*7+6*var(--gap)+1.0625rem)]";
const frame = "[container-type:inline-size] [--gap:1px] sm:[--gap:3px]";

export function ContributionsPlaceholder() {
  return (
    <div className={frame}>
      <div className={height} role="status">
        <span className="sr-only">Loading contributions</span>
      </div>
    </div>
  );
}

export async function Contributions() {
  let weeks: ContributionDay[][];
  try {
    weeks = await getContributions();
  } catch (error) {
    console.error("Could not load GitHub contributions:", error);
    return null;
  }

  const days = weeks.flat();
  const total = days.reduce((sum, day) => sum + day.count, 0);
  // The first week can start midweek: pad it so every column runs Sunday to Saturday.
  const offset = days.length
    ? new Date(`${days[0]!.date}T00:00:00Z`).getUTCDay()
    : 0;

  // A month's name over the first full week that starts in it.
  const months = weeks.map((week, i) => {
    const first = week[0];
    if (!first || (i === 0 && offset > 0)) return null;
    const date = new Date(`${first.date}T00:00:00Z`);
    if (date.getUTCDate() > 7) return null;
    return {
      label: date.toLocaleDateString("en-GB", {
        month: "short",
        timeZone: "UTC",
      }),
      compact: date.getUTCMonth() % 2 === 0 && weeks.length - i >= 4,
    };
  });

  const grid = {
    gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`,
  } satisfies React.CSSProperties;

  return (
    <figure className={`${frame} home-data-reveal space-y-2`}>
      <div className={height}>
        <div
          aria-hidden="true"
          className="grid gap-x-(--gap) pb-1.5 text-[.6875rem] leading-none text-zinc-500"
          style={grid}
        >
          {months.map((month, i) => (
            <span
              key={i}
              className={month?.compact ? "" : "invisible sm:visible"}
            >
              {month?.label}
            </span>
          ))}
        </div>
        <div
          role="img"
          aria-label={`${total.toLocaleString("en-GB")} contributions on GitHub in the last year`}
          className="grid grid-flow-col grid-rows-[repeat(7,auto)] gap-(--gap)"
          style={grid}
        >
          {Array.from({ length: offset }, (_, i) => (
            <span key={`pad-${i}`} />
          ))}
          {days.map((day) => (
            <span
              key={day.date}
              title={`${day.count || "No"} contribution${day.count === 1 ? "" : "s"} on ${formatDay(day.date)}`}
              className="aspect-square rounded-[2px] sm:rounded-[3px]"
              style={{ background: fills[day.level] }}
            />
          ))}
        </div>
      </div>
      <figcaption className="flex items-center justify-between gap-4 text-xs tabular-nums text-zinc-500">
        <span>
          {total.toLocaleString("en-GB")} contributions in the last year
        </span>
        <span aria-hidden="true" className="flex items-center gap-1">
          <span className="hidden sm:inline">Less</span>
          {fills.map((fill) => (
            <span
              key={fill}
              className="size-2.5 rounded-[2px]"
              style={{ background: fill }}
            />
          ))}
          <span className="hidden sm:inline">More</span>
        </span>
      </figcaption>
    </figure>
  );
}
