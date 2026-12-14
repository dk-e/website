"use client";

import useSWR from "swr";

type Presence = {
  status: "online" | "idle" | "offline";
  app: string | null;
  lastSeen: number | null;
  call?: boolean;
};

function describe({ status, app, lastSeen, call }: Presence) {
  if (status === "offline") return lastSeen ? `last online ${ago(lastSeen)}` : null;
  if (call) return "in a call";
  return app ? `in ${app}` : null;
}

const fetcher = (url: string) => fetch(url).then((r) => r.json());
const relative = new Intl.RelativeTimeFormat("en", { style: "long" });

const label = { online: "Online", idle: "Away", offline: "Offline" };

// Online pulses a ring outward, unless the reader prefers less motion.
const dot = {
  online:
    "bg-emerald-400 motion-safe:after:absolute motion-safe:after:inset-0 motion-safe:after:rounded-full motion-safe:after:bg-inherit motion-safe:after:animate-[live-ring_1.8s_ease-out_infinite]",
  idle: "bg-amber-400",
  offline: "bg-zinc-500",
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function ago(at: number) {
  const elapsed = Date.now() - at;
  if (elapsed < MINUTE) return "just now";
  if (elapsed < HOUR) return relative.format(-Math.floor(elapsed / MINUTE), "minute");
  if (elapsed < DAY) return relative.format(-Math.floor(elapsed / HOUR), "hour");
  return relative.format(-Math.floor(elapsed / DAY), "day");
}

export default function Presence() {
  const { data } = useSWR<Presence>("/api/presence", fetcher, {
    refreshInterval: 30_000,
    keepPreviousData: true,
  });
  if (!data) return <PresencePlaceholder />;
  const { status } = data;
  const detail = describe(data);

  return (
    <p className="live-line">
      <span className="live-icon">
        <span className={`relative size-2 rounded-full ${dot[status]}`} />
      </span>
      <span className="truncate">
        <span className="text-zinc-900 dark:text-zinc-100">{label[status]}</span>
        {detail && <> · {detail}</>}
      </span>
    </p>
  );
}

// Presence always resolves to something, so hold its line with a sketch until it does.
function PresencePlaceholder() {
  return (
    <p className="live-line" role="status">
      <span className="live-icon">
        <span className="size-2 rounded-full bg-current/20 motion-safe:animate-pulse" />
      </span>
      <span className="h-2 w-28 rounded-full bg-current/20 motion-safe:animate-pulse" />
      <span className="sr-only">Loading status</span>
    </p>
  );
}
