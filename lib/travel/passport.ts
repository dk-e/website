import { travelLandmarks } from "./landmarks";
import { countries, countryByCode, currentVisitDate, isUpcoming, travelStats } from "./model";
import type { Visit } from "./model";

/** Matches HOME_AS in app/api/location/route.ts. */
export const HOME = { code: "GB", city: "Leeds", country: "United Kingdom" };
export const CONTINENT_TOTAL = 7;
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

export function hash(text: string) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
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
  const { visited, continents, latest } = travelStats(allVisits, latestCountry, today);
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

  return { visited, continents, latest, recent, groups, upcoming, lastVisit: (code: string) => last.get(code) ?? "" };
}

export type PassportSummary = ReturnType<typeof passportSummary>;

const SHAPES = ["oval", "ring", "arrived", "arch", "double", "block", "seal"] as const;
const INKS = 6;

export type Stamp = {
  code: string;
  name: string;
  detail: string;
  date: string;
  shape: (typeof SHAPES)[number];
  ink: number;
  tilt: number;
  live?: Live;
  home?: boolean;
  /** A planned trip: drawn faint and dotted until its date arrives. */
  upcoming?: string;
};

export type StampPage = {
  continent: string;
  count: number;
  part: number;
  parts: number;
  stamps: Stamp[];
  /** Country whose landmark is drawn faintly behind the stamps. */
  art?: string | undefined;
};

const stampFormat = (timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "2-digit", timeZone });
const visitFormat = stampFormat("UTC");
const liveFormat = stampFormat("Europe/London");

function stampDate(date: string) {
  return date ? visitFormat.format(new Date(`${date}T00:00:00Z`)).toUpperCase() : "";
}

export function stampFor(code: string, date: string): Stamp {
  const seed = hash(code);
  const stamp: Stamp = {
    code,
    name: countryByCode.get(code)?.name ?? code,
    detail: travelLandmarks[code]?.title ?? "",
    date: stampDate(date),
    shape: SHAPES[seed % SHAPES.length]!,
    ink: (seed >>> 4) % INKS,
    tilt: ((seed >>> 8) % 17) - 8,
  };
  return code === HOME.code ? { ...stamp, detail: HOME.city, tilt: 3, home: true } : stamp;
}

/**
 * Stamps grouped by continent, most-stamped first, split into pages.
 * A live location away from home leads its continent with a "now" stamp,
 * and planned trips trail their continent as faint "upcoming" stamps.
 */
export function stampPages(summary: PassportSummary, live: Live | null, perPage = 6): StampPage[] {
  const groups = summary.groups.map(({ continent, codes }) => ({
    continent,
    count: codes.length,
    stamps: codes.map((code) => stampFor(code, summary.lastVisit(code))),
  }));

  const liveContinent = live?.code && countryByCode.get(live.code)?.continent;
  if (live?.code && liveContinent && live.status !== "home") {
    const now: Stamp = {
      ...stampFor(live.code, ""),
      detail: live.city,
      date: liveFormat.format(new Date(live.at)).toUpperCase(),
      tilt: -6,
      live,
    };
    const group = groups.find((entry) => entry.continent === liveContinent);
    if (group) group.stamps.unshift(now);
    else groups.push({ continent: liveContinent, count: 0, stamps: [now] });
  }

  for (const visit of summary.upcoming) {
    const continent = countryByCode.get(visit.country)?.continent ?? "Elsewhere";
    const base = stampFor(visit.country, visit.date);
    const stamp: Stamp = {
      ...base,
      detail: visit.city || (base.home ? base.detail : ""),
      tilt: -2,
      home: false,
      upcoming: visit.id,
    };
    const group = groups.find((entry) => entry.continent === continent);
    if (group) group.stamps.push(stamp);
    else groups.push({ continent, count: 0, stamps: [stamp] });
  }

  return groups.flatMap(({ continent, count, stamps }) => {
    const parts = Math.max(1, Math.ceil(stamps.length / perPage));
    return Array.from({ length: parts }, (_, part) => {
      const page = stamps.slice(part * perPage, (part + 1) * perPage);
      return {
        continent,
        count,
        part: part + 1,
        parts,
        stamps: page,
        art: page.find((stamp) => !stamp.live && !stamp.upcoming && travelLandmarks[stamp.code])?.code,
      };
    });
  });
}

/** Decorative machine-readable lines for the details page. */
export function machineLines(summary: PassportSummary, live: Live | null, width = 30) {
  const line = (text: string) =>
    normalize(text).toUpperCase().replace(/[^A-Z0-9]+/g, "<").padEnd(width, "<").slice(0, width);
  const count = (n: number) => String(n).padStart(2, "0");
  const where =
    live && live.status !== "home" ? `LIVE ${live.city} ${live.code ?? ""}` : `HOME ${HOME.city} ${HOME.code}`;
  return [
    line(`P ${HOME.code} KEENAN  DAN  ${count(summary.visited.length)}CTY ${count(summary.continents)}CNT`),
    line(`${where}  LAST ${summary.latest?.country ?? ""}`),
  ];
}
