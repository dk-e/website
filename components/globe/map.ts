import { feature } from "topojson-client";
import type { MultiPolygon, Position } from "geojson";
import type { GeometryCollection, Topology } from "topojson-specification";

const RAD = Math.PI / 180;
const WIDTH = 4096;
const HEIGHT = WIDTH / 2;
const GLOW_WIDTH = 1024;

export type Vector = [number, number, number];
type Polygon = Position[][];
type GlobeMap = {
  countries: Map<string, Polygon[]>;
  /** Longitude, latitude and brightness, three numbers a city. */
  cities: Record<string, number[]>;
};
/** A country drawn small, to ask whether a point is inside it. */
type Mask = {
  west: number;
  north: number;
  scale: number;
  width: number;
  height: number;
  data: Uint8ClampedArray;
};

export type GlobeCountry = {
  code: string;
  planned: boolean;
  centre: Vector;
  /** Degrees from the centre to the far edge of its mainland. */
  reach: number;
  mask: Mask;
  /** Where its border starts in the outlines, and how many points it has. */
  outline: [start: number, count: number];
};

export function vector(lon: number, lat: number): Vector {
  const flat = Math.cos(lat * RAD);
  return [
    flat * Math.sin(lon * RAD),
    Math.sin(lat * RAD),
    flat * Math.cos(lon * RAD),
  ];
}

let loading: Promise<GlobeMap> | undefined;

export function loadMap() {
  loading ??= fetch("/globe.json")
    .then(async (response) => {
      if (!response.ok)
        throw new Error(`The globe's map returned ${response.status}`);
      const { map, cities } = (await response.json()) as {
        map: Topology<{ countries: GeometryCollection }>;
        cities: GlobeMap["cities"];
      };
      const countries = new Map(
        feature(map, map.objects.countries).features.map(({ id, geometry }) => [
          String(id),
          geometry.type === "Polygon"
            ? [geometry.coordinates]
            : (geometry as MultiPolygon).coordinates,
        ]),
      );
      return { countries, cities };
    })
    .catch((error: unknown) => {
      loading = undefined;
      throw error;
    });
  return loading;
}

function canvas(width: number, height: number, readBack = false) {
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  return element.getContext("2d", { willReadFrequently: readBack })!;
}

function fill(
  g: CanvasRenderingContext2D,
  polygons: Polygon[],
  x: (lon: number) => number,
  y: (lat: number) => number,
) {
  g.beginPath();
  for (const polygon of polygons)
    for (const ring of polygon) {
      ring.forEach(([lon, lat], i) =>
        g[i ? "lineTo" : "moveTo"](x(lon!), y(lat!)),
      );
      g.closePath();
    }
  g.fill("evenodd");
}

/** In square degrees, narrowed for latitude. */
function area(ring: Position[]) {
  let sum = 0;
  let previous = ring.at(-1)!;
  for (const point of ring) {
    sum +=
      (previous[0]! * point[1]! - point[0]! * previous[1]!) *
      Math.cos(((previous[1]! + point[1]!) / 2) * RAD);
    previous = point;
  }
  return Math.abs(sum / 2);
}

export function mainland(polygons: Polygon[]) {
  const ring = polygons
    .map((polygon) => polygon[0]!)
    .sort((a, b) => area(b) - area(a))[0]!;
  let [sum, x, y] = [0, 0, 0];
  let previous = ring.at(-1)!;
  for (const point of ring) {
    const cross = previous[0]! * point[1]! - point[0]! * previous[1]!;
    sum += cross;
    x += (previous[0]! + point[0]!) * cross;
    y += (previous[1]! + point[1]!) * cross;
    previous = point;
  }
  const centre = vector(x / (3 * sum), y / (3 * sum));
  const nearest = Math.min(
    ...ring.map(([lon, lat]) => {
      const [a, b, c] = vector(lon!, lat!);
      return a * centre[0] + b * centre[1] + c * centre[2];
    }),
  );
  return { centre, reach: Math.acos(Math.min(1, nearest)) / RAD };
}

function bounds(polygons: Polygon[]) {
  let [west, south, east, north] = [180, 90, -180, -90];
  for (const [ring] of polygons)
    for (const [lon, lat] of ring!) {
      west = Math.min(west, lon!);
      east = Math.max(east, lon!);
      south = Math.min(south, lat!);
      north = Math.max(north, lat!);
    }
  return { west, south, east, north };
}

function createMask(
  polygons: Polygon[],
  { west, south, east, north }: ReturnType<typeof bounds>,
): Mask {
  const scale = Math.min(40, 1600 / (east - west), 800 / (north - south));
  const width = Math.ceil((east - west) * scale) + 1;
  const height = Math.ceil((north - south) * scale) + 1;
  const g = canvas(width, height, true);
  fill(
    g,
    polygons,
    (lon) => (lon - west) * scale,
    (lat) => (north - lat) * scale,
  );
  return {
    west,
    north,
    scale,
    width,
    height,
    data: g.getImageData(0, 0, width, height).data,
  };
}

export function contains(
  { west, north, scale, width, height, data }: Mask,
  lon: number,
  lat: number,
) {
  const x = Math.floor((lon - west) * scale);
  const y = Math.floor((north - lat) * scale);
  return (
    x >= 0 &&
    y >= 0 &&
    x < width &&
    y < height &&
    data[(y * width + x) * 4 + 3]! > 127
  );
}

/** Everything the globe draws, for these countries: their lights, borders and land. */
export function prepare(
  map: GlobeMap,
  trips: { code: string; planned: boolean }[],
) {
  // Seeded, so the same lights come on every visit.
  let seed = 53479;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const x = (lon: number) => ((lon + 180) / 360) * WIDTH;
  const y = (lat: number) => ((90 - lat) / 180) * HEIGHT;
  const land = canvas(WIDTH, HEIGHT);
  land.fillStyle = "#000";
  land.fillRect(0, 0, WIDTH, HEIGHT);
  land.fillStyle = "#f00";
  for (const polygons of map.countries.values()) fill(land, polygons, x, y);
  land.globalCompositeOperation = "lighter";
  land.fillStyle = "#0f0";

  const glow = canvas(GLOW_WIDTH, GLOW_WIDTH / 2);
  glow.fillStyle = "#000";
  glow.fillRect(0, 0, GLOW_WIDTH, GLOW_WIDTH / 2);
  glow.globalCompositeOperation = "lighter";

  const lights: number[] = [];
  const outlines: number[] = [];
  const countries: GlobeCountry[] = [];

  for (const { code, planned } of trips) {
    const polygons = map.countries.get(code);
    if (!polygons) continue;
    const index = countries.length;
    const box = bounds(polygons);
    const mask = createMask(polygons, box);
    const cities: Vector[] = [];
    const list = map.cities[code] ?? [];
    for (let i = 0; i < list.length; i += 3)
      cities.push([list[i]!, list[i + 1]!, list[i + 2]!]);
    const thousands =
      polygons.reduce((sum, polygon) => sum + area(polygon[0]!), 0) * 12.36;

    // Every light carries a rank: low ones always show, higher ones join as the globe comes closer.
    const add = (lon: number, lat: number, core: number, rank: number) => {
      const r = random();
      const brightness = planned
        ? 0.18 + 0.4 * r * r
        : Math.min(1, 0.16 + 0.5 * r * r + core * 0.55 * random());
      const size = planned ? 0.9 + r * 0.5 : 0.7 + r * r * 0.55 + core * 0.5;
      lights.push(...vector(lon, lat), size, brightness, random(), index, rank);
    };

    const spread = planned
      ? Math.min(420, 30 + thousands * 0.25)
      : Math.min(15000, thousands * (thousands > 1000 ? 1.9 : 3.4) + 60);
    const [low, high] = [Math.sin(box.south * RAD), Math.sin(box.north * RAD)];
    for (let n = 0, tries = 0; n < spread && tries < spread * 60; tries++) {
      const lon = box.west + (box.east - box.west) * random();
      const lat = Math.asin(low + (high - low) * random()) / RAD;
      if (!contains(mask, lon, lat)) continue;
      n++;
      // Deserts and ice stay dark: lights thin out away from the cities.
      const nearest = cities.reduce(
        (best, [cx, cy]) =>
          Math.min(
            best,
            Math.hypot((cx - lon) * Math.cos(lat * RAD), cy - lat),
          ),
        cities.length ? Infinity : 0,
      );
      if (random() < 0.12 + 0.88 * Math.exp(-((nearest / 3) ** 2)))
        add(lon, lat, 0, n / spread);
    }

    const total = cities.reduce((sum, city) => sum + city[2], 0);
    for (const [cx, cy, weight] of cities) {
      const count = Math.ceil((spread * 1.15 * weight) / total);
      const size = 0.2 + 0.075 * weight;
      for (let n = 0, tries = 0; n < count && tries < count * 12; tries++) {
        const distance = -Math.log(1 - random()) * 0.8;
        const angle = random() * 2 * Math.PI;
        const lat = cy + Math.sin(angle) * distance * size;
        const lon =
          cx + (Math.cos(angle) * distance * size) / Math.cos(lat * RAD);
        if (contains(mask, lon, lat))
          add(
            lon,
            lat,
            Math.exp(-distance * 1.6) * Math.min(1, weight / 8),
            n++ / count,
          );
      }
      if (planned) continue;
      const r = 2.2 + weight * 0.55;
      glow.save();
      glow.translate(
        ((cx + 180) / 360) * GLOW_WIDTH,
        ((90 - cy) / 360) * GLOW_WIDTH,
      );
      glow.scale(1 / Math.cos(cy * RAD), 1);
      const gradient = glow.createRadialGradient(0, 0, 0, 0, 0, r);
      gradient.addColorStop(0, `rgb(255 255 255 / ${0.1 + weight * 0.035})`);
      gradient.addColorStop(
        0.4,
        `rgb(255 255 255 / ${0.035 + weight * 0.012})`,
      );
      gradient.addColorStop(1, "rgb(255 255 255 / 0)");
      glow.fillStyle = gradient;
      glow.fillRect(-r, -r, 2 * r, 2 * r);
      glow.restore();
    }

    if (!planned) fill(land, polygons, x, y);
    const start = outlines.length / 3;
    for (const polygon of polygons)
      for (const ring of polygon)
        for (let i = 1; i < ring.length; i++) {
          const [a, b] = [ring[i - 1]!, ring[i]!];
          // Countries over the date line are cut along it on the map, not in life.
          if (Math.abs(a[0]!) > 179.9 && Math.abs(b[0]!) > 179.9) continue;
          outlines.push(...vector(a[0]!, a[1]!), ...vector(b[0]!, b[1]!));
        }
    countries.push({
      code,
      planned,
      mask,
      ...mainland(polygons),
      outline: [start, outlines.length / 3 - start],
    });
  }

  return {
    countries,
    lights: new Float32Array(lights),
    outlines: new Float32Array(outlines),
    land: land.canvas,
    glow: glow.canvas,
  };
}
