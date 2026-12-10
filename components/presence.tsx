"use client";

import useSWR from "swr";

type Presence = { status: "online" | "idle" | "offline"; app: string | null; lastSeen: number | null };

const fetcher = (url: string) => fetch(url).then((r) => r.json());
const relative = new Intl.RelativeTimeFormat("en", { style: "long" });

const label = { online: "Online", idle: "Away", offline: "Offline" };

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

  const detail =
    status === "online" && app ? `in ${app}` : status === "offline" && lastSeen ? `last online ${ago(lastSeen)}` : null;

  return (
    <p className="live-line">
      <span className="live-icon">
        <span className={`status-dot status-dot-${status}`} />
      </span>
      <span className="truncate">
        <span className="text-zinc-900 dark:text-zinc-100">{label[status]}</span>
        {detail && <> · {detail}</>}
      </span>
    </p>
  );
}
