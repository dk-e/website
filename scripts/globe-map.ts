/**
 * Writes public/globe.json, the map behind the travel globe: country outlines and their
 * biggest cities, from Natural Earth (public domain). Only run again to change the detail:
 * bun scripts/globe-map.ts
 */
import { presimplify, simplify } from "topojson-simplify";
import { quantize } from "topojson-client";
import { topology } from "topojson-server";
import type {
  Feature,
  FeatureCollection,
  MultiPolygon,
  Point,
  Polygon,
  Position,
} from "geojson";
import type { Topology } from "topojson-specification";
import { countryByCode } from "../lib/travel/model";

const SOURCE =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson";
/** Smallest bend kept, in square degrees. */
const DETAIL = 0.003;
const CITIES = 40;

async function load<P, G extends Polygon | MultiPolygon | Point>(name: string) {
  const response = await fetch(`${SOURCE}/${name}.geojson`);
  if (!response.ok) throw new Error(`${name} returned ${response.status}`);
  return (await response.json()) as FeatureCollection<G, P>;
}

// Drawn apart on Natural Earth's map, with no ISO code of their own.
const PART_OF: Record<string, string> = { "N. Cyprus": "CY", Somaliland: "SO" };

const units = await load<
  { ISO_A2_EH: string; NAME: string },
  Polygon | MultiPolygon
>("ne_50m_admin_0_map_units");
const shapes = new Map<string, Position[][][]>();
for (const { properties, geometry } of units.features) {
  const code = PART_OF[properties.NAME] ?? properties.ISO_A2_EH;
  const polygons =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  shapes.set(code, [...(shapes.get(code) ?? []), ...polygons]);
}
const features = [...shapes].map(
  ([id, coordinates]): Feature<MultiPolygon> => ({
    type: "Feature",
    id,
    properties: null,
    geometry: { type: "MultiPolygon", coordinates },
  }),
);
const full = topology({
  countries: { type: "FeatureCollection", features } as FeatureCollection,
}) as unknown as Topology;
const map = quantize(simplify(presimplify(full as never), DETAIL), 1e4);

const places = await load<
  { iso_a2: string; pop_max: number; latitude: number; longitude: number },
  Point
>("ne_10m_populated_places_simple");
const cities: Record<string, number[]> = {};
for (const { properties } of places.features.sort(
  (a, b) => b.properties.pop_max - a.properties.pop_max,
)) {
  const { iso_a2: code, pop_max: people, latitude, longitude } = properties;
  if (!countryByCode.has(code)) continue;
  const list = (cities[code] ??= []);
  if (list.length >= CITIES * 3) continue;
  // Brightness grows slower than population, or only the capitals would show.
  const weight = Math.min(
    12,
    Math.max(1, 1.4 * (Math.max(people, 0) / 1e5) ** 0.4),
  );
  list.push(
    Number(longitude.toFixed(2)),
    Number(latitude.toFixed(2)),
    Number(weight.toFixed(1)),
  );
}

const missing = [...countryByCode.keys()].filter((code) => !shapes.has(code));
if (missing.length) throw new Error(`No outline for ${missing.join(", ")}`);
await Bun.write("public/globe.json", JSON.stringify({ map, cities }));
