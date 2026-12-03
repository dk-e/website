"use client";

import useSWR from "swr";

type Presence = { status: "online" | "idle" | "offline"; app: string | null; lastSeen: number | null };

const fetcher = (url: string) => fetch(url).then((r) => r.json());
const relative = new Intl.RelativeTimeFormat("en", { style: "long" });

const statusClass = {
  online: "text-emerald-800/80 dark:text-emerald-400/70",
  idle: "text-amber-800/80 dark:text-amber-400/70",
  offline: "",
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
  if (!data) return null;
  const { status, app, lastSeen } = data;

  return (
    <p className="text-sm text-zinc-500">
      I&apos;m currently <span className={statusClass[status]}>{status}</span>
      {status === "online" && app && <> in {app}</>}
      {status === "offline" && lastSeen && <>, last online {ago(lastSeen)}</>}.
    </p>
  );
}
