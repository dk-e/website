/**
 * The sky over Manchester: where the sun and moon are, and what colour that
 * makes everything. Shared by the WebGL scene and the time-of-day dial.
 */

export const MANCHESTER = {
  latitude: 53.479,
  longitude: -2.245,
  timeZone: "Europe/London",
};

/** The drawing, in design units: 1600 wide, the city standing on y = 300. */
export const VIEW = { width: 1600, height: 400, horizon: 300 };

// We look south over the city, so the sun climbs from the left (east) and
// sets on the right (west). 75° either side of south fills the width.
const VIEW_AZIMUTH = Math.PI;
const HALF_FOV = (75 * Math.PI) / 180;
const UNITS_PER_DEGREE = 7.5;

const RAD = Math.PI / 180;
const J2000 = Date.UTC(2000, 0, 1, 12);
const DAY_MS = 86_400_000;
// A known new moon, and the length of a lunar month.
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const SYNODIC_DAYS = 29.530588;

type Rgb = [number, number, number];

export type Weather = {
  /** 0 clear … 1 overcast */
  cloud: number;
  /** 0 … 1, how hard it's raining */
  rain: number;
  snow: number;
  fog: number;
  label: string;
};

export const FAIR_WEATHER: Weather = {
  cloud: 0.35,
  rain: 0,
  snow: 0,
  fog: 0,
  label: "",
};

type Body = { altitude: number; azimuth: number };

function horizontal(hourAngle: number, declination: number): Body {
  const lat = MANCHESTER.latitude * RAD;
  const altitude = Math.asin(
    Math.sin(lat) * Math.sin(declination) +
      Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle),
  );
  // From north, eastwards.
  const azimuth = Math.atan2(
    -Math.sin(hourAngle),
    Math.tan(declination) * Math.cos(lat) - Math.sin(lat) * Math.cos(hourAngle),
  );
  return { altitude, azimuth: (azimuth + 2 * Math.PI) % (2 * Math.PI) };
}

/** The sun, from the low-precision almanac formulas (good to a minute or so). */
export function sunAt(date: Date) {
  const d = (date.getTime() - J2000) / DAY_MS;
  const g = (357.529 + 0.98560028 * d) * RAD;
  const q = 280.459 + 0.98564736 * d;
  const lambda = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = (23.439 - 0.00000036 * d) * RAD;
  const rightAscension = Math.atan2(
    Math.cos(tilt) * Math.sin(lambda),
    Math.cos(lambda),
  );
  const declination = Math.asin(Math.sin(tilt) * Math.sin(lambda));
  const siderealDegrees = 280.46061837 + 360.98564736629 * d;
  const hourAngle =
    (siderealDegrees + MANCHESTER.longitude) * RAD - rightAscension;
  return { ...horizontal(hourAngle, declination), hourAngle, declination };
}

/** 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. */
export function moonPhase(date: Date) {
  const cycles = (date.getTime() - NEW_MOON) / DAY_MS / SYNODIC_DAYS;
  return cycles - Math.floor(cycles);
}

/**
 * Roughly where the moon is: it trails the sun by its phase, and swings to
 * the other side of the equator when full (high in winter, low in summer).
 */
function moonAt(date: Date) {
  const sun = sunAt(date);
  const phase = moonPhase(date);
  const angle = phase * 2 * Math.PI;
  return {
    ...horizontal(sun.hourAngle - angle, sun.declination * Math.cos(angle)),
    phase,
  };
}

function toScreen({ altitude, azimuth }: Body): [number, number] {
  let off = azimuth - VIEW_AZIMUTH;
  off = Math.atan2(Math.sin(off), Math.cos(off));
  return [
    VIEW.width / 2 + (off / HALF_FOV) * (VIEW.width / 2),
    VIEW.horizon - (altitude / RAD) * UNITS_PER_DEGREE,
  ];
}

// ---- Local time ----

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: MANCHESTER.timeZone,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const zone = new Intl.DateTimeFormat("en-GB", {
  timeZone: MANCHESTER.timeZone,
  timeZoneName: "shortOffset",
});

/** The hour of the day in Manchester, as a fraction (14.5 is half two). */
export function localHour(date = new Date()) {
  const parts = clock.formatToParts(date);
  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  return get("hour") + get("minute") / 60 + date.getSeconds() / 3600;
}

/** Today in Manchester at the given hour. */
export function dateAtHour(hour: number, now = new Date()) {
  return new Date(now.getTime() + (hour - localHour(now)) * 3_600_000);
}

export function formatHour(hour: number) {
  const minutes = Math.round(hour * 60) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

const clockWithSeconds = new Intl.DateTimeFormat("en-GB", {
  timeZone: MANCHESTER.timeZone,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** The time in Manchester, to the second: "05:30:22". */
export function clockTime(date = new Date()) {
  return clockWithSeconds.format(date);
}

/** How far Manchester's clocks are ahead of the reader's, in hours. */
function hoursAhead(date = new Date()) {
  const here = date.getHours() + date.getMinutes() / 60;
  const there = Math.floor(localHour(date) * 60) / 60;
  return Math.round((((there - here + 36) % 24) - 12) * 4) / 4;
}

/** "Same time as you", "1 hour ahead of you", "5½ hours behind you". */
export function relativeToReader(date = new Date()) {
  const ahead = hoursAhead(date);
  if (ahead === 0) return "Same time as you";
  const size = Math.abs(ahead);
  const whole = Math.floor(size);
  const part =
    size - whole === 0.5
      ? "½"
      : size - whole === 0.25
        ? "¼"
        : size - whole === 0.75
          ? "¾"
          : "";
  const amount = `${whole || ""}${part}`;
  return `${amount} ${size === 1 ? "hour" : "hours"} ${ahead > 0 ? "ahead of" : "behind"} you`;
}

/** GMT or BST. */
export function zoneName(date = new Date()) {
  const offset = zone
    .formatToParts(date)
    .find((part) => part.type === "timeZoneName")?.value;
  return offset === "GMT+1" ? "BST" : "GMT";
}

/** Today's sunrise and sunset, in local hours. */
export function sunTimes(now = new Date()) {
  const horizon = -0.833 * RAD;
  let rise = 6;
  let set = 18;
  let previous = sunAt(dateAtHour(0, now)).altitude;
  for (let minute = 5; minute <= 1440; minute += 5) {
    const altitude = sunAt(dateAtHour(minute / 60, now)).altitude;
    if (previous < horizon && altitude >= horizon) rise = minute / 60;
    if (previous >= horizon && altitude < horizon) set = minute / 60;
    previous = altitude;
  }
  return { rise, set };
}

// ---- Colour ----

type Palette = {
  top: Rgb;
  horizon: Rgb;
  glow: Rgb;
  lit: Rgb;
  shade: Rgb;
  night: number;
};

// By the sun's altitude in degrees: night, nautical twilight, blue hour,
// sunset, golden hour, day.
const KEYS: [number, Palette][] = [
  [
    -18,
    {
      top: [0.015, 0.02, 0.05],
      horizon: [0.05, 0.055, 0.1],
      glow: [0.3, 0.17, 0.09],
      lit: [0.12, 0.11, 0.14],
      shade: [0.05, 0.05, 0.08],
      night: 1,
    },
  ],
  [
    -10,
    {
      top: [0.03, 0.05, 0.12],
      horizon: [0.14, 0.14, 0.24],
      glow: [0.36, 0.2, 0.14],
      lit: [0.24, 0.2, 0.28],
      shade: [0.08, 0.09, 0.14],
      night: 0.92,
    },
  ],
  [
    -4,
    {
      top: [0.12, 0.17, 0.34],
      horizon: [0.55, 0.42, 0.48],
      glow: [0.62, 0.3, 0.22],
      lit: [0.68, 0.46, 0.5],
      shade: [0.22, 0.23, 0.34],
      night: 0.62,
    },
  ],
  [
    1,
    {
      top: [0.25, 0.36, 0.58],
      horizon: [0.98, 0.66, 0.44],
      glow: [0.9, 0.42, 0.18],
      lit: [1, 0.7, 0.52],
      shade: [0.42, 0.4, 0.52],
      night: 0.22,
    },
  ],
  [
    9,
    {
      top: [0.3, 0.48, 0.74],
      horizon: [0.92, 0.8, 0.68],
      glow: [0.45, 0.26, 0.11],
      lit: [1, 0.9, 0.78],
      shade: [0.56, 0.58, 0.68],
      night: 0.04,
    },
  ],
  [
    28,
    {
      top: [0.27, 0.48, 0.8],
      horizon: [0.72, 0.82, 0.92],
      glow: [0.12, 0.09, 0.05],
      lit: [0.98, 0.97, 0.95],
      shade: [0.6, 0.65, 0.74],
      night: 0,
    },
  ],
];

const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export function palette(altitudeDegrees: number): Palette {
  const i = KEYS.findIndex(([at]) => altitudeDegrees <= at);
  if (i === 0) return KEYS[0]![1];
  if (i === -1) return KEYS[KEYS.length - 1]![1];
  const [from, a] = KEYS[i - 1]!;
  const [to, b] = KEYS[i]!;
  const linear = (altitudeDegrees - from) / (to - from);
  const t = linear * linear * (3 - 2 * linear);
  return {
    top: mixRgb(a.top, b.top, t),
    horizon: mixRgb(a.horizon, b.horizon, t),
    glow: mixRgb(a.glow, b.glow, t),
    lit: mixRgb(a.lit, b.lit, t),
    shade: mixRgb(a.shade, b.shade, t),
    night: a.night + (b.night - a.night) * t,
  };
}

/** Everything the scene needs to draw the sky at a moment. */
export function skyAt(date: Date) {
  const sun = sunAt(date);
  const moon = moonAt(date);
  const colours = palette(sun.altitude / RAD);
  const up = (altitude: number) =>
    Math.min(1, Math.max(0, (altitude / RAD + 1.5) / 3));
  return {
    ...colours,
    // towards the sun: x east, y north, z up
    sunDirection: [
      Math.sin(sun.azimuth) * Math.cos(sun.altitude),
      Math.cos(sun.azimuth) * Math.cos(sun.altitude),
      Math.sin(sun.altitude),
    ] as Rgb,
    sun: [...toScreen(sun), up(sun.altitude)] as Rgb,
    moon: [...toScreen(moon), moon.phase, up(moon.altitude)] as [
      number,
      number,
      number,
      number,
    ],
  };
}

/** A single colour for an hour, for the dial: the sky between top and horizon, warmed at dusk. */
export function swatch(date: Date) {
  const { top, horizon, glow, night } = skyAt(date);
  const dusk = Math.max(0, 1 - Math.abs(night - 0.5) * 2.2);
  const rgb = top.map(
    (value, i) => value * 0.55 + horizon[i]! * 0.3 + glow[i]! * 0.5 * dusk,
  );
  const mean = (rgb[0]! + rgb[1]! + rgb[2]!) / 3;
  const channel = (value: number) =>
    Math.round(Math.min(1, 0.07 + (mean + (value - mean) * 1.3) * 0.93) * 255);
  return `rgb(${rgb.map(channel).join(",")})`;
}
