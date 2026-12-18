import countryData from "../../data/travel-countries.json";

export const countries = countryData;
export const countryByCode = new Map(
  countries.map((country) => [country.code, country]),
);

export type Visit = {
  id: string;
  country: string;
  date: string;
  city: string;
};

export type Passport = {
  revision: string;
  visits: Visit[];
  latestCountry: string;
};

export const INITIAL_PASSPORT: Passport = {
  revision: "0",
  latestCountry: "FR",
  visits: [
    "US",
    "FR",
    "TH",
    "CH",
    "IT",
    "SA",
    "AE",
    "AT",
    "BE",
    "CY",
    "DE",
    "NO",
    "PL",
    "PT",
    "ES",
    "GB",
  ].map((country) => ({
    id: `initial-${country}`,
    country,
    date: "",
    city: "",
  })),
};

export function flag(code: string) {
  return String.fromCodePoint(
    ...[...code].map((letter) => 127397 + letter.charCodeAt(0)),
  );
}

export function formatVisitDate(date: string) {
  return date
    ? new Intl.DateTimeFormat("en-GB", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(`${date}T00:00:00Z`))
    : "Date not recorded";
}

export function currentVisitDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((value) => value.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** How far ahead a planned trip can be dated. */
const UPCOMING_YEARS = 5;

export function latestAllowedDate(today = currentVisitDate()) {
  return `${Number(today.slice(0, 4)) + UPCOMING_YEARS}${today.slice(4)}`;
}

/** A visit dated after today is a planned trip, not a stamp yet. */
export function isUpcoming(
  visit: Pick<Visit, "date">,
  today = currentVisitDate(),
) {
  return visit.date > today;
}

export function travelStats(
  allVisits: Visit[],
  latestCountry = "",
  today = currentVisitDate(),
) {
  const visits = allVisits.filter((visit) => !isUpcoming(visit, today));
  const visited = [...new Set(visits.map((visit) => visit.country))];
  const continents = new Set(
    visited.map((code) => countryByCode.get(code)?.continent).filter(Boolean),
  );
  const dated = visits
    .filter((visit) => visit.date)
    .sort((a, b) => b.date.localeCompare(a.date));
  const latest = latestCountry
    ? ([...visits]
        .filter((visit) => visit.country === latestCountry)
        .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null)
    : (dated[0] ?? null);
  return { visited, continents: continents.size, latest };
}
