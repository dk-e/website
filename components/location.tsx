"use client";

import useSWR from "swr";
import type { PublicLocation as Place } from "../app/api/location/route";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function CurrentLocation() {
  const { data } = useSWR<{ location: Place | null }>("/api/location", fetcher, {
    refreshInterval: 5 * 60_000,
    keepPreviousData: true,
  });
  const place = data?.location;
  const city = place?.city?.trim();
  const country = place?.country?.trim();
  // Without both a city and a country, show nothing at all.
  if (!place || !city || !country) return null;

  const name = `${city}, ${country}`;
  const href = `https://maps.apple.com/?q=${encodeURIComponent(name)}`;

  return (
    <p className="text-sm text-zinc-500">
      Currently in{" "}
      <a href={href} target="_blank" rel="noopener noreferrer" className="link-underline">
        {name}
      </a>.
    </p>
  );
}
