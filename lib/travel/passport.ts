import { countries, countryByCode, currentVisitDate, isUpcoming, travelStats } from "./model";
import type { Visit } from "./model";

/** Matches HOME_AS in app/api/location/route.ts. */
export const HOME = { code: "GB", city: "Leeds", country: "United Kingdom" };
const STALE_AFTER_MS = 12 * 60 * 60_000;

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[’'.]/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();
}

// OpenStreetMap names that differ from data/travel-countries.json.
const aliases: Record<string, string> = {
  usa: "US",
  "united states of america": "US",
  uk: "GB",
  "great britain": "GB",
  england: "GB",
  scotland: "GB",
  wales: "GB",
  "northern ireland": "GB",
  turkey: "TR",
  china: "CN",
  "czech republic": "CZ",
  myanmar: "MM",
  "democratic republic of the congo": "CD",
  "congo-kinshasa": "CD",
  "republic of the congo": "CG",
  "congo-brazzaville": "CG",
  congo: "CG",
  "palestinian territory": "PS",
  palestine: "PS",
  "cabo verde": "CV",
  "east timor": "TL",
  "ivory coast": "CI",
  "cote divoire": "CI",
  "federated states of micronesia": "FM",
  "the netherlands": "NL",
  vatican: "VA",
};

const codeByName = new Map<string, string>([
  ...countries.map(({ code, name }) => [normalize(name), code] as const),
  ...Object.entries(aliases),
]);

export function countryCodeFromName(name: string | null | undefined) {
  if (!name) return undefined;
  const key = normalize(name);
  const code = codeByName.get(key) ?? key.toUpperCase();
  return countryByCode.has(code) ? code : undefined;
}

export type LivePlace = { city: string | null; country: string | null; at: number };

export type Live = {
  city: string;
  country: string;
  code?: string | undefined;
  at: number;
  stale: boolean;
  /** new: a country not in the visits yet. */
  status: "home" | "visited" | "new" | "unknown";
};

export function liveStatus(
  place: LivePlace | null | undefined,
  visited: ReadonlySet<string>,
  now = Date.now(),
): Live | null {
  const city = place?.city?.trim();
  const country = place?.country?.trim();
  if (!place || !city || !country) return null;
  const code = countryCodeFromName(country);
  const home = code === HOME.code && normalize(city) === normalize(HOME.city);
  return {
    city,
    country,
    code,
    at: place.at,
    stale: now - place.at > STALE_AFTER_MS,
    status: home ? "home" : !code ? "unknown" : visited.has(code) ? "visited" : "new",
  };
}

export function passportSummary(allVisits: Visit[], latestCountry = "", today = currentVisitDate()) {
  const { visited, latest } = travelStats(allVisits, latestCountry, today);
  const visits = allVisits.filter((visit) => !isUpcoming(visit, today));
  /** Planned trips, soonest first. */
  const upcoming = allVisits
    .filter((visit) => isUpcoming(visit, today))
    .sort((a, b) => a.date.localeCompare(b.date) || a.country.localeCompare(b.country));
  const last = new Map<string, string>();
  for (const { country, date } of visits) {
    if (date >= (last.get(country) ?? "")) last.set(country, date);
  }
  const name = (code: string) => countryByCode.get(code)?.name ?? code;
  const recent = [...visited].sort(
    (a, b) => last.get(b)!.localeCompare(last.get(a)!) || name(a).localeCompare(name(b)),
  );
  const latestIndex = latest ? recent.indexOf(latest.country) : -1;
  if (latestIndex > 0) recent.unshift(...recent.splice(latestIndex, 1));

  const grouped = new Map<string, string[]>();
  for (const code of recent) {
    const continent = countryByCode.get(code)?.continent ?? "Elsewhere";
    grouped.set(continent, [...(grouped.get(continent) ?? []), code]);
  }
  const groups = [...grouped]
    .map(([continent, codes]) => ({ continent, codes }))
    .sort((a, b) => b.codes.length - a.codes.length || a.continent.localeCompare(b.continent));

  return { visited, latest, recent, groups, upcoming, lastVisit: (code: string) => last.get(code) ?? "" };
}

export type PassportSummary = ReturnType<typeof passportSummary>;

export type Trip = {
  id: string;
  code: string;
  name: string;
  /** YYYY-MM-DD, or "" when not recorded. */
  date: string;
  planned: boolean;
};

/** Planned trips, then each visited country by its last visit: newest first throughout. */
export function tripList({ recent, upcoming, lastVisit }: PassportSummary): Trip[] {
  const name = (code: string) => countryByCode.get(code)?.name ?? code;
  return [
    ...upcoming
      .map(({ id, country, date }) => ({ id, code: country, name: name(country), date, planned: true }))
      .reverse(),
    ...recent.map((code) => ({ id: code, code, name: name(code), date: lastVisit(code), planned: false })),
  ];
}
