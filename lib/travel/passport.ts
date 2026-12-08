import shapes from "../../data/travel-map.json";
import { travelLandmarks } from "./landmarks";
import { countries, countryByCode, travelStats } from "./model";
import type { Visit } from "./model";
import { project } from "./projection";
import type { MapPoint } from "./projection";

/** Home, for the live location. Matches HOME_AS in app/api/location/route.ts. */
export const HOME = { code: "GB", city: "Leeds", country: "United Kingdom", point: project([-1.55, 53.8]) };
export const CONTINENT_TOTAL = 7;
export const STALE_AFTER_MS = 12 * 60 * 60_000;

const anchorByCode = new Map(
  shapes.map((shape) => [shape.code, shape.anchor as MapPoint]),
);

export function anchorOf(code: string) {
  return anchorByCode.get(code);
}

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[’'.]/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();
}

// Names OpenStreetMap uses that differ from data/travel-countries.json.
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
  "vatican": "VA",
};

const codeByName = new Map<string, string>();
for (const { code, name } of shapes) codeByName.set(normalize(name), code);
for (const { code, name } of countries) codeByName.set(normalize(name), code);
for (const [name, code] of Object.entries(aliases)) codeByName.set(name, code);

export function countryCodeFromName(name: string | null | undefined) {
  if (!name) return undefined;
  const key = normalize(name);
  return codeByName.get(key) ?? (/^[a-z]{2}$/.test(key) && countryByCode.has(key.toUpperCase())
    ? key.toUpperCase()
    : undefined);
}

export type LivePlace = { city: string | null; country: string | null; at: number };

export type Live = {
  city: string;
  country: string;
  code?: string | undefined;
  at: number;
  stale: boolean;
  /** home: inside the home radius; visited: already stamped; new: a country not in the visits. */
  status: "home" | "visited" | "new" | "unknown";
  point?: MapPoint | undefined;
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
    point: home ? HOME.point : code ? anchorOf(code) : undefined,
  };
}

export function lastVisitDate(visits: Visit[], code: string) {
  return visits.reduce(
    (last, visit) => (visit.country === code && visit.date > last ? visit.date : last),
    "",
  );
}

export type ContinentGroup = { continent: string; codes: string[] };

export function passportSummary(visits: Visit[], latestCountry = "") {
  const { visited, continents, latest } = travelStats(visits, latestCountry);
  const last = new Map(visited.map((code) => [code, lastVisitDate(visits, code)]));
  const name = (code: string) => countryByCode.get(code)?.name ?? code;
  const byRecency = (a: string, b: string) =>
    last.get(b)!.localeCompare(last.get(a)!) || name(a).localeCompare(name(b));

  const recent = [...visited].sort(byRecency);
  const latestIndex = latest ? recent.indexOf(latest.country) : -1;
  if (latestIndex > 0) recent.unshift(...recent.splice(latestIndex, 1));

  const grouped = new Map<string, string[]>();
  for (const code of recent) {
    const continent = countryByCode.get(code)?.continent ?? "Elsewhere";
    grouped.set(continent, [...(grouped.get(continent) ?? []), code]);
  }
  const groups: ContinentGroup[] = [...grouped]
    .map(([continent, codes]) => ({ continent, codes }))
    .sort((a, b) => b.codes.length - a.codes.length || a.continent.localeCompare(b.continent));

  return { visited, continents, latest, recent, groups, lastVisit: (code: string) => last.get(code) ?? "" };
}

export type PassportSummary = ReturnType<typeof passportSummary>;

function hash(text: string) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

export const STAMP_SHAPES = 7;
export const STAMP_INKS = 6;

export type Stamp = {
  code: string;
  name: string;
  detail: string;
  date: string;
  shape: number;
  ink: number;
  tilt: number;
  live?: Live;
  /** The home country's stamp, drawn as a home stamp with the home city. */
  home?: boolean;
};

export type StampPage = {
  continent: string;
  count: number;
  part: number;
  parts: number;
  stamps: Stamp[];
  /** A country on the page whose landmark illustration sits faintly behind the stamps. */
  art?: string | undefined;
};

export function stampDate(date: string) {
  return date
    ? new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "2-digit", timeZone: "UTC" })
        .format(new Date(`${date}T00:00:00Z`))
        .toUpperCase()
    : "";
}

export function liveStampDate(at: number) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
    timeZone: "Europe/London",
  })
    .format(new Date(at))
    .toUpperCase();
}

function stampFor(code: string, date: string): Stamp {
  const seed = hash(code);
  if (code === HOME.code) {
    return { code, name: HOME.country, detail: HOME.city, date: stampDate(date), shape: 0, ink: 0, tilt: 3, home: true };
  }
  return {
    code,
    name: countryByCode.get(code)?.name ?? code,
    detail: travelLandmarks[code]?.title ?? "",
    date: stampDate(date),
    shape: seed % STAMP_SHAPES,
    ink: (seed >>> 4) % STAMP_INKS,
    tilt: ((seed >>> 8) % 17) - 8,
  };
}

/**
 * Stamps grouped by continent, most-stamped continent first, split into pages.
 * A live location away from home adds a "now" stamp at the front of its continent.
 */
export function stampPages(summary: PassportSummary, live: Live | null, perPage = 6): StampPage[] {
  const groups = summary.groups.map((group) => ({
    continent: group.continent,
    count: group.codes.length,
    stamps: group.codes.map((code) => stampFor(code, summary.lastVisit(code))),
  }));

  const liveContinent = live?.code && countryByCode.get(live.code)?.continent;
  if (live && live.code && liveContinent && live.status !== "home") {
    const nowStamp: Stamp = { ...stampFor(live.code, ""), detail: live.city, date: liveStampDate(live.at), tilt: -6, live };
    const group = groups.find((entry) => entry.continent === liveContinent);
    if (group) group.stamps.unshift(nowStamp);
    else groups.push({ continent: liveContinent, count: 0, stamps: [nowStamp] });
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
        art: page.find((stamp) => !stamp.live && travelLandmarks[stamp.code])?.code,
      };
    });
  });
}

/** Two decorative machine-readable lines for the data page. */
export function machineLines(summary: PassportSummary, live: Live | null, width = 30) {
  const clean = (text: string) =>
    normalize(text).toUpperCase().replace(/[^A-Z0-9]+/g, "<");
  const line = (text: string) => clean(text).padEnd(width, "<").slice(0, width);
  const count = (n: number) => String(n).padStart(2, "0");
  return [
    line(`P ${HOME.code} DAN  TRAVEL  ${count(summary.visited.length)}CTY ${count(summary.continents)}CNT`),
    line(
      `${live && live.status !== "home" ? `LIVE ${live.city} ${live.code ?? ""}` : `HOME ${HOME.city} ${HOME.code}`}  LAST ${summary.latest?.country ?? ""}`,
    ),
  ];
}
