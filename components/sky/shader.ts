/**
 * Manchester, looking south over the city centre from beside the Castlefield
 * viaducts. Everything is drawn in the fragment shader, in design units: the
 * drawing is 1600 × 400, and the city stands on y = 300.
 */

const KIND = {
  glass: 0,
  deansgate: 1,
  beetham: 2,
  clock: 3,
  cis: 4,
  chimney: 5,
  block: 6,
  stadium: 7,
  crane: 8,
} as const;

// Heights are metres × 0.9. [x, half width, height, kind, depth (0 near … 1 far)]
// For a crane, the half width is the jib's reach.
const LANDMARKS: [number, number, number, number, number][] = [
  // the far side of the city, hazy
  [170, 78, 22, KIND.stadium, 0.9], // the Etihad
  [290, 9, 72, KIND.glass, 0.85],
  [322, 7, 58, KIND.glass, 0.85],
  [1255, 10, 92, KIND.glass, 0.85],
  [1292, 8, 66, KIND.glass, 0.85],
  [1430, 11, 78, KIND.glass, 0.85],
  [1525, 9, 60, KIND.glass, 0.85],
  [985, 9, 96, KIND.glass, 0.78], // Angel Gardens
  [1030, 8, 70, KIND.glass, 0.78],
  [1360, 46, 128, KIND.crane, 0.75],
  [400, 42, 136, KIND.crane, 0.7],
  // the middle: the towers everyone knows
  [1010, 52, 158, KIND.crane, 0.62],
  [556, 8, 110, KIND.deansgate, 0.55], // Deansgate Square
  [582, 10, 181, KIND.deansgate, 0.55], // its South Tower, the tallest in the city
  [609, 8, 142, KIND.deansgate, 0.55],
  [634, 8, 123, KIND.deansgate, 0.55],
  [665, 62, 205, KIND.crane, 0.52],
  [470, 2.6, 66, KIND.chimney, 0.5],
  [700, 7, 86, KIND.glass, 0.5], // Axis
  [778, 9, 135, KIND.glass, 0.48], // Elizabeth Tower
  [745, 8, 152, KIND.beetham, 0.45], // Beetham Tower
  [1100, 30, 18, KIND.block, 0.46], // the CIS's podium
  [1090, 12, 106, KIND.cis, 0.45], // the CIS Tower
  [1185, 2.2, 52, KIND.chimney, 0.5],
  [905, 52, 30, KIND.block, 0.42], // the Town Hall
  [905, 7, 77, KIND.clock, 0.4], // and its clock tower
];

export const BUILDINGS = [...LANDMARKS].sort((a, b) => b[4] - a[4]);

// At Christmas a little tree goes up on the end of the tallest crane's jib,
// as they do on the real ones.
const TALLEST_CRANE = LANDMARKS.filter((b) => b[3] === KIND.crane).sort(
  (a, b) => b[2] - a[2],
)[0]!;
const CRANE_TREE = {
  x: TALLEST_CRANE[0] + TALLEST_CRANE[1] * 0.82,
  y: 300 - TALLEST_CRANE[2] - 2.4,
  depth: TALLEST_CRANE[4],
};
const glsl = (n: number) => n.toFixed(2);

const N = BUILDINGS.length;

export const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uFocus;
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uGlow;
uniform vec3 uLit;
uniform vec3 uShade;
uniform float uNight;
uniform vec3 uSunDir;   // towards the sun: x east, y north, z up
uniform vec3 uSun;      // on screen, and how much of it is above the horizon
uniform vec4 uMoon;     // on screen, its phase, how much of it is up
uniform float uCloud;
uniform float uRain;
uniform float uSnow;
uniform float uFog;
uniform float uFestive; // 1 from December to Twelfth Night
uniform float uBanner;  // how far the Christmas banner is across, 0 to 1; off below 0
uniform float uBannerAspect;
uniform sampler2D uText; // what the banner says, white on clear
uniform vec4 uB[${N}];  // x, half width, height, kind
uniform float uBz[${N}]; // depth

const vec2 D = vec2(1600.0, 400.0);
const float GROUND = 300.0;
float PX = 1.0;          // one pixel, in design units

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hash1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return v;
}
float cover(float sd) { return 1.0 - smoothstep(-0.5 * PX, 0.5 * PX, sd); }
float box(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return max(q.x, q.y); }
float segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}

float sunUp() { return smoothstep(-0.03, 0.12, uSunDir.z) * (1.0 - uNight) * (1.0 - 0.8 * uCloud); }

// ---- the sky ----

float clouds(vec2 d, float up, out float shade) {
  vec2 q = d / vec2(330.0, 95.0) + vec2(uTime * 0.0045, 0.0);
  float n = fbm(q * vec2(1.0, 1.6));
  float th = mix(0.66, 0.3, uCloud);
  float c = smoothstep(th, th + mix(0.2, 0.38, uCloud), n + up * 0.06);
  shade = smoothstep(0.35, 0.8, fbm(q * vec2(1.0, 1.6) + vec2(0.0, 0.3)));
  // long low layers near the horizon
  float band = smoothstep(0.0, 0.25, up) * (1.0 - smoothstep(0.45, 0.8, up));
  c = max(c, smoothstep(0.55, 0.75, fbm(q * vec2(0.45, 3.0) + 40.0)) * band * (0.6 + 0.4 * uCloud));
  return c;
}

vec3 sky(vec2 d) {
  float up = clamp((GROUND - d.y) / GROUND, 0.0, 1.2);
  vec3 col = mix(uHorizon, uTop, pow(min(up, 1.0), 0.62));
  // under cloud the colour drains out of it
  float l = dot(col, vec3(0.3, 0.59, 0.11));
  col = mix(col, vec3(l) * vec3(0.96, 0.98, 1.03) * (1.0 + 0.15 * (1.0 - uNight)), uCloud * 0.65);

  // the glow round the sun, and along the horizon on its side
  float toSun = length((d - uSun.xy) * vec2(0.8, 1.3)) / D.y;
  float glare = exp(-toSun * 3.2) * (1.0 - 0.6 * uCloud);
  col += uGlow * glare * 0.7;
  col += uGlow * exp(-up * 5.0) * (0.25 + 0.5 * exp(-abs(d.x - uSun.x) / 700.0)) * (1.0 - 0.5 * uCloud);
  // the city's own orange glow, from below, stronger under cloud
  col += vec3(0.3, 0.15, 0.06) * uNight * exp(-up * 3.5) * (0.35 + 0.5 * uCloud);

  // stars, on clear nights, above the glow
  vec2 sc = floor(d / 5.0);
  float star = step(0.965, hash(sc)) * smoothstep(0.25, 0.6, up);
  float tw = 0.55 + 0.45 * sin(uTime * (1.0 + 3.0 * hash(sc + 3.0)) + hash(sc) * 40.0);
  float dot1 = smoothstep(1.1, 0.2, length(fract(d / 5.0) - 0.5) * 5.0);
  col += vec3(0.85, 0.9, 1.0) * star * dot1 * tw * uNight * uNight * (1.0 - uCloud) * (0.4 + 0.6 * hash(sc + 9.0));

  // the moon, lit on the side towards the sun
  if (uMoon.w > 0.0) {
    float r = 8.0;
    vec2 m = (d - uMoon.xy) / r;
    float disc = 1.0 - smoothstep(1.0 - 1.5 * PX / r, 1.0, length(m));
    float side = uMoon.z < 0.5 ? m.x : -m.x;
    float lit = smoothstep(-0.06, 0.06, side - cos(uMoon.z * 6.2832) * sqrt(max(0.0, 1.0 - m.y * m.y)));
    float sea = 0.82 + 0.18 * noise(m * 3.0 + 5.0);
    vec3 moon = mix(col * 0.9 + vec3(0.03), vec3(0.95, 0.93, 0.86) * sea, lit);
    col = mix(col, moon, disc * uMoon.w * (0.35 + 0.65 * uNight));
    col += vec3(0.6, 0.65, 0.75) * exp(-length(d - uMoon.xy) / 40.0) * 0.12 * uNight * uMoon.w * (1.0 - uCloud);
  }
  // the sun's disc
  float disc = 1.0 - smoothstep(9.0 - PX, 9.0, length(d - uSun.xy));
  vec3 sunC = mix(vec3(1.0, 0.62, 0.32), vec3(1.0, 0.97, 0.9), smoothstep(0.0, 0.3, uSunDir.z));
  col = mix(col, sunC * 1.15, disc * uSun.z * (1.0 - 0.7 * uCloud));

  // clouds over all of it
  float shade;
  float c = clouds(d, up, shade);
  vec3 cloudC = mix(uLit, uShade, shade);
  cloudC = mix(cloudC, vec3(dot(cloudC, vec3(0.33))) * 0.85, uCloud * 0.6);
  cloudC += uGlow * glare * 1.2;                       // lit through near the sun
  cloudC += vec3(0.32, 0.16, 0.07) * uNight * (0.5 + 0.5 * uCloud) * (1.0 - up * 0.6); // the city's glow underneath
  col = mix(col, cloudC, c * smoothstep(0.02, 0.18, up + 0.1));
  return col;
}

// ---- light on the buildings ----

// paint lit by the sky, the sun on faces that look its way, and the
// city's glow after dark. n: which way the face looks
vec3 lit(vec3 paint, vec3 n) {
  float daylight = 0.07 + 0.93 * (1.0 - uNight);
  vec3 ambient = mix(mix(uHorizon, uTop, 0.35), uLit, 0.45) * daylight;
  ambient = mix(ambient, vec3(dot(ambient, vec3(0.333))), uCloud * 0.5);
  float lam = max(0.0, dot(n, normalize(uSunDir)));
  vec3 sunC = mix(vec3(1.35, 1.0, 0.72), vec3(1.15, 1.12, 1.05), smoothstep(0.15, 0.6, uSunDir.z));
  vec3 c = paint * (ambient * 0.82 + sunC * pow(lam, 0.8) * sunUp() * 0.75);
  c += paint * vec3(0.5, 0.32, 0.2) * 0.32 * uNight;
  return c;
}

// the haze, deeper the further off
vec3 haze(vec3 c, float depth) {
  vec3 h = mix(uHorizon, uTop, 0.25) * mix(1.0, 0.85, uCloud) + vec3(0.12, 0.06, 0.03) * uNight;
  float k = pow(depth, 1.4) * mix(0.62, 0.8, uCloud) + uFog * (0.35 + 0.55 * depth);
  return mix(c, h, clamp(k, 0.0, 0.95));
}

// lit windows: more of them after dark, each on for a while then off
vec3 windows(vec2 p, vec2 size, float seed) {
  vec2 c = floor(p / size);
  vec2 f = fract(p / size);
  float pane = step(0.18, f.x) * step(f.x, 0.82) * step(0.24, f.y) * step(f.y, 0.8);
  float epoch = floor(uTime / 19.0 + hash(c + seed) * 19.0);
  float on = step(hash(c + seed * 1.37 + epoch * 2.17), 0.03 + 0.45 * uNight * uNight);
  vec3 lamp = mix(vec3(1.0, 0.78, 0.5), vec3(0.8, 0.9, 1.0), step(0.75, hash(c + seed + 0.5)));
  return lamp * pane * on * (0.25 + 1.1 * uNight);
}

// a red aviation light, slowly blinking
vec3 beacon(vec2 d, vec2 at, float seed) {
  float blink = smoothstep(0.2, 0.6, sin(uTime * 1.6 + seed * 3.0));
  float r = length(d - at);
  return vec3(1.0, 0.12, 0.06) * (smoothstep(1.6, 0.5, r) * 2.0 + exp(-r / 4.0) * 0.5) * blink * uNight;
}

// ---- Christmas lights on the buildings ----

// a fairy light's colour: red, green, gold or blue
vec3 bulb(float id) {
  float h = hash1(id * 1.7 + 3.0);
  return h < 0.25 ? vec3(1.0, 0.16, 0.1) : h < 0.5 ? vec3(0.15, 0.95, 0.35) : h < 0.75 ? vec3(1.0, 0.76, 0.22) : vec3(0.3, 0.55, 1.0);
}

const vec3 MANY = vec3(-1.0);                 // the usual mix of colours
const vec3 WARM = vec3(1.0, 0.82, 0.52);
const vec3 ICE = vec3(0.72, 0.86, 1.0);
const vec3 GOLD = vec3(1.0, 0.74, 0.28);

// a string of fairy lights from a to b, a bulb about every sp, hanging in
// swags sag deep (0: pulled straight). Gives the bulb that p is on (colour,
// how much), and adds its light to glow
vec4 lightString(vec2 p, vec2 a, vec2 b, float sp, float sag, vec3 one, float seed, float rad, inout vec3 glow) {
  vec2 ab = b - a;
  float len = length(ab);
  vec2 dir = ab / len;
  vec2 q = p - a;
  float t = dot(q, dir);
  if (t < -6.0 || t > len + 6.0 || abs(dot(q, vec2(-dir.y, dir.x))) > sag + 6.0) return vec4(0.0);
  float n = max(1.0, floor(len / sp));
  float s = len / n;
  float k = clamp(floor(t / s), 0.0, n - 1.0);
  float bt = (k + 0.5) * s;
  float f = fract(bt / (s * 4.0));
  vec2 at = a + dir * bt - vec2(0.0, sag * 4.0 * f * (1.0 - f));
  float r = length(p - at);
  float id = k + seed * 17.0;
  vec3 lc = one.r < 0.0 ? bulb(id) : one;
  float tw = 0.55 + 0.45 * sin(uTime * (1.1 + hash1(id)) + hash1(id + 7.0) * 30.0);
  glow += lc * exp(-r / (rad * 2.2)) * tw * (0.12 + 0.88 * uNight);
  return vec4(lc, 1.0 - smoothstep(rad - 0.5 * PX, rad + 0.5 * PX, r));
}

vec4 nearer(vec4 a, vec4 b) { return b.a > a.a ? b : a; }

// which buildings are dressed for Christmas, and how. p is across from the
// building's middle and up from its foot
vec4 dressed(vec2 p, float kind, float hw, float h, float depth, float seed, inout vec3 glow) {
  vec4 l = vec4(0.0);
  vec3 g = vec3(0.0);
  float rad = mix(0.8, 0.5, depth);
  if (kind < 0.5) {
    // the nearer glass towers: a string along the roofline
    if (depth > 0.6) return l;
    l = lightString(p, vec2(-hw + 0.9, h - 1.0), vec2(hw - 0.9, h - 1.0), 3.0, 0.6, MANY, seed, rad, g);
  } else if (kind < 1.5) {
    // Deansgate Square: each crown ringed in gold, top and bottom
    l = lightString(p, vec2(-hw + 0.8, h - 0.9), vec2(hw - 0.8, h - 0.9), 3.0, 0.0, GOLD, seed, rad, g);
    l = nearer(l, lightString(p, vec2(-hw + 0.8, h - 8.6), vec2(hw - 0.8, h - 8.6), 3.0, 0.0, GOLD, seed + 1.0, rad, g));
  } else if (kind < 2.5) {
    // the Beetham: icy white down both edges of the top storeys, and along
    // the ledge where they step out
    float split = h * 0.6;
    l = lightString(p, vec2(-hw + 0.8, h - 1.0), vec2(-hw + 0.8, split + 1.0), 3.0, 0.0, ICE, seed, rad, g);
    l = nearer(l, lightString(p, vec2(hw + 4.2, h - 1.0), vec2(hw + 4.2, split + 1.0), 3.0, 0.0, ICE, seed + 1.0, rad, g));
    l = nearer(l, lightString(p, vec2(-hw + 0.8, split + 0.9), vec2(hw + 4.2, split + 0.9), 3.0, 0.0, ICE, seed + 2.0, rad, g));
  } else if (kind < 3.5) {
    // the clock tower: warm white strung from the tip of the spire down to
    // the corners of the belfry, and on down the corners of the tower
    vec2 tip = vec2(0.0, h - 1.5);
    l = lightString(p, tip, vec2(-hw * 0.72, h * 0.845), 2.6, 0.0, WARM, seed, rad, g);
    l = nearer(l, lightString(p, tip, vec2(hw * 0.72, h * 0.845), 2.6, 0.0, WARM, seed + 1.0, rad, g));
    l = nearer(l, lightString(p, vec2(-hw + 0.8, h * 0.71), vec2(-hw + 0.8, 12.0), 2.8, 0.0, WARM, seed + 2.0, rad, g));
    l = nearer(l, lightString(p, vec2(hw - 0.8, h * 0.71), vec2(hw - 0.8, 12.0), 2.8, 0.0, WARM, seed + 3.0, rad, g));
  } else if (kind > 5.5 && kind < 6.5) {
    // the Town Hall: coloured lights in swags along the parapet
    l = lightString(p, vec2(-hw + 1.0, h + 0.6), vec2(hw - 1.0, h + 0.6), 3.2, 1.4, MANY, seed, rad, g);
  }
  glow += g * (1.0 - 0.4 * depth);
  return l;
}

// ---- the city ----

// the faces of a box-like building: east on the left, west on the right
// (we look south), the front towards us
vec3 faceNormal(float u) {
  if (u < -0.72) return vec3(1.0, 0.0, 0.0);
  if (u > 0.72) return vec3(-1.0, 0.0, 0.0);
  return vec3(0.0, 1.0, 0.0);
}

vec4 building(vec2 d, vec4 b, float depth, float seed, inout vec3 lights) {
  float x = b.x, hw = b.y, h = b.z, kind = b.w;
  vec2 p = vec2(d.x - x, GROUND - d.y);  // across from its middle, up from the ground
  if (p.x < -hw * 1.5 - 8.0 || p.x > hw * 1.5 + 8.0 || p.y > h * 2.4 + 14.0 || p.y < -1.0) return vec4(0.0);
  float u = p.x / hw;
  vec3 paint;
  float sd;
  vec3 n = faceNormal(u);
  vec3 glow = vec3(0.0);
  vec2 grid = mix(vec2(2.6, 3.2), vec2(1.7, 2.1), depth);
  float glass = 0.0;
  float winOk = 0.0;

  if (kind < 0.5) {
    // an office or flats: glass or pale cladding, plant on the roof
    sd = min(box(p, vec2(0.0, h * 0.5), vec2(hw, h * 0.5)), box(p, vec2(hw * 0.1, h + 2.0), vec2(hw * 0.55, 2.0)));
    paint = mix(vec3(0.36, 0.45, 0.54), vec3(0.62, 0.6, 0.56), step(0.55, hash1(seed)));
    glass = 0.5;
    winOk = step(p.y, h - 1.5);
  } else if (kind < 1.5) {
    // Deansgate Square: dark glass, the corners stepped in, an open crown
    sd = box(p, vec2(0.0, h * 0.5), vec2(hw, h * 0.5));
    // the stepped corners catch the light in thin vertical lines
    paint = vec3(0.24, 0.27, 0.32);
    paint = mix(paint, vec3(0.5, 0.54, 0.6), step(0.55, abs(u)) * step(abs(u), 0.68));
    float rib = step(0.6, fract(p.x / 2.4)) * step(h - 8.0, p.y);
    paint = mix(paint, vec3(0.78, 0.79, 0.8), rib * 0.85);
    glass = 0.6;
    winOk = step(p.y, h - 8.0);
  } else if (kind < 2.5) {
    // the Beetham: a slim slab, its top storeys stepping out to one side,
    // and the glass blade standing up off the roof
    float split = h * 0.6;
    float low = box(p, vec2(0.0, split * 0.5), vec2(hw, split * 0.5));
    float high = box(p, vec2(2.5, (split + h) * 0.5), vec2(hw + 2.5, (h - split) * 0.5));
    float blade = box(p, vec2(hw + 3.5, h + 7.0), vec2(0.9, 7.0));
    sd = min(min(low, high), blade);
    paint = vec3(0.26, 0.33, 0.42);
    paint = mix(paint, vec3(0.7, 0.75, 0.8), step(abs(p.y - split), 0.8) * 0.8);
    paint = mix(paint, vec3(0.55, 0.65, 0.72), step(blade, 0.0) * 0.6);
    glass = 0.75;
    winOk = step(p.y, h - 1.0);
    glow += beacon(d, vec2(x + hw + 3.5, GROUND - h - 14.0), seed);
  } else if (kind < 3.5) {
    // the Town Hall's clock tower: a sandstone shaft, the belfry, the spire
    float shaft = box(p, vec2(0.0, h * 0.36), vec2(hw, h * 0.36));
    float belfry = box(p, vec2(0.0, h * 0.78), vec2(hw * 0.8, h * 0.06));
    float t = clamp((p.y - h * 0.84) / (h * 0.16), 0.0, 1.0);
    float spire = max(abs(p.x) - hw * 0.72 * (1.0 - t), max(h * 0.84 - p.y, p.y - h));
    vec2 pin = vec2(abs(p.x) - hw * 0.92, p.y - h * 0.72);
    float pinnacle = max(abs(pin.x) - 1.1 * (1.0 - clamp(pin.y / 9.0, 0.0, 1.0)), max(-pin.y, pin.y - 9.0));
    sd = min(min(shaft, belfry), min(spire, pinnacle));
    paint = vec3(0.6, 0.52, 0.42);
    paint *= 1.0 - 0.25 * step(abs(fract(p.x / 3.0) - 0.5), 0.12) * step(p.y, h * 0.84);
    // the clock, lit after dark
    float face = length(p - vec2(0.0, h * 0.66)) - hw * 0.62;
    paint = mix(paint, vec3(0.88, 0.85, 0.75), step(face, 0.0));
    glow += vec3(1.0, 0.92, 0.7) * step(face, 0.0) * 0.9 * uNight;
    n = vec3(0.0, 1.0, 0.0);
  } else if (kind < 4.5) {
    // the CIS Tower, its service tower clad in solar panels
    float slab = box(p, vec2(0.0, h * 0.5), vec2(hw, h * 0.5));
    float service = box(p, vec2(-hw * 1.25, (h + 9.0) * 0.5), vec2(hw * 0.32, (h + 9.0) * 0.5));
    sd = min(slab, service);
    paint = vec3(0.3, 0.33, 0.38);
    paint = mix(paint, vec3(0.08, 0.1, 0.16), step(service, 0.0) * step(0.35, fract(p.y / 2.4)));
    glass = 0.4;
    winOk = step(slab, 0.0) * step(p.y, h - 2.0);
    glow += beacon(d, vec2(x - hw * 1.25, GROUND - h - 10.0), seed);
  } else if (kind < 5.5) {
    // a mill chimney, tapering, with a band at the top
    float w = hw * (1.0 - 0.28 * p.y / h);
    sd = max(abs(p.x) - w, max(-p.y, p.y - h));
    sd = min(sd, box(p, vec2(0.0, h - 1.5), vec2(hw * 0.85, 1.5)));
    paint = vec3(0.44, 0.22, 0.15) * (0.85 + 0.15 * step(0.5, fract(p.y / 1.6)));
    n = vec3(0.0, 1.0, 0.0);
  } else if (kind < 6.5) {
    // a long Victorian block: stone or brick, a parapet, tall windows
    sd = box(p, vec2(0.0, h * 0.5), vec2(hw, h * 0.5));
    sd = min(sd, box(p, vec2(0.0, h + 1.0), vec2(hw, 1.0)));
    paint = mix(vec3(0.6, 0.52, 0.42), vec3(0.46, 0.25, 0.18), step(0.5, hash1(seed + 4.0)));
    grid = vec2(3.2, 4.4) * mix(1.0, 0.7, depth);
    winOk = step(p.y, h - 2.0);
    n = vec3(0.0, 1.0, 0.0);
  } else if (kind < 7.5) {
    // the Etihad: the bowl, its masts and their cables
    float rim = h * (1.0 - pow(abs(u), 5.0));
    sd = max(abs(p.x) - hw, p.y - rim);
    float masts = 1e3;
    for (int i = 0; i < 4; i++) {
      float mx = hw * (-0.9 + 0.6 * float(i));
      masts = min(masts, box(p, vec2(mx, h * 1.1), vec2(0.6, h * 1.1)));
      masts = min(masts, segment(p, vec2(mx, h * 2.2), vec2(mx + hw * 0.25, h * 0.98)) - 0.25);
      masts = min(masts, segment(p, vec2(mx, h * 2.2), vec2(mx - hw * 0.25, h * 0.98)) - 0.25);
    }
    sd = min(sd, masts);
    paint = vec3(0.45, 0.58, 0.68);
    paint = mix(paint, vec3(0.85, 0.9, 0.92), step(abs(p.y - rim + 3.0), 1.2));
    paint = mix(paint, vec3(0.55, 0.6, 0.65), step(masts, 0.0));
    glow += vec3(0.9, 0.95, 1.0) * step(abs(p.y - rim + 3.0), 1.2) * step(sd, 0.0) * 0.5 * uNight;
    n = vec3(0.0, 1.0, 0.0);
  } else {
    // a tower crane: the mast, the jib, the counter-jib and its weights,
    // the cab, the ties from the top, and the hook, which wanders
    float reach = hw;
    float mast = box(p, vec2(0.0, h * 0.5), vec2(1.5, h * 0.5));
    float jib = box(p, vec2(reach * 0.32, h + 1.2), vec2(reach * 0.68, 1.2));
    jib = min(jib, box(p, vec2(-reach * 0.18, h + 1.2), vec2(reach * 0.18, 1.2)));
    float weight = box(p, vec2(-reach * 0.3, h - 1.5), vec2(reach * 0.06, 3.0));
    float cab = box(p, vec2(3.5, h - 2.2), vec2(2.0, 2.2));
    float top = max(abs(p.x) - 1.5 * (1.0 - clamp((p.y - h - 2.4) / 9.0, 0.0, 1.0)), max(h + 2.4 - p.y, p.y - h - 11.0));
    float ties = min(segment(p, vec2(0.0, h + 11.0), vec2(reach, h + 2.4)), segment(p, vec2(0.0, h + 11.0), vec2(-reach * 0.36, h + 2.4))) - 0.18;
    float swing = 0.5 + 0.5 * sin(uTime * 0.045 + seed * 7.0);
    float tx = reach * (0.25 + 0.65 * swing);
    float drop = 18.0 + 40.0 * (0.5 + 0.5 * sin(uTime * 0.06 + seed * 3.0));
    float rope = box(p, vec2(tx, h - drop * 0.5), vec2(0.15, drop * 0.5));
    float hook = box(p, vec2(tx, h - drop - 1.0), vec2(1.0, 1.2));
    sd = min(min(min(mast, jib), min(weight, cab)), min(min(top, ties), min(rope, hook)));
    // lattice: the steel is mostly holes
    float lattice = step(abs(fract((p.x + p.y) / 3.0) - 0.5), 0.17) + step(abs(fract((p.x - p.y) / 3.0) - 0.5), 0.17);
    float edge = step(1.05, abs(p.x)) * step(mast, 0.0) + step(0.75, abs(p.y - h - 1.2)) * step(jib, 0.0);
    if ((mast < 0.0 || jib < 0.0) && lattice + edge < 0.5 && depth < 0.72) sd = 1.0;
    paint = mix(vec3(0.92, 0.78, 0.22), vec3(0.88, 0.88, 0.86), step(0.5, hash1(seed + 2.0)));
    paint = mix(paint, vec3(0.35), step(weight, 0.0) + step(rope, 0.0));
    n = vec3(0.0, 1.0, 0.0);
    glow += beacon(d, vec2(x + reach, GROUND - h - 2.4), seed) + beacon(d, vec2(x, GROUND - h - 11.5), seed + 1.0);
  }

  // at Christmas some are strung with lights; their glow goes over the
  // top of everything, with the rest of the scene's
  vec4 fairy = uFestive > 0.0 ? dressed(p, kind, hw, h, depth, seed, lights) : vec4(0.0);

  float a = cover(sd);
  if (a <= 0.0 && dot(glow, glow) < 0.0001) return vec4(0.0);

  // glass shows the sky, a little, and windows at night
  vec3 c = lit(paint, n);
  if (glass > 0.0) {
    vec3 reflection = mix(uHorizon, uTop, clamp((GROUND - d.y) / 300.0, 0.0, 1.0)) * (0.45 + 0.4 * (1.0 - uNight));
    c = mix(c, reflection, glass * 0.35 * (1.0 - abs(n.x)));
  }
  c *= 0.8 + 0.2 * smoothstep(0.0, 40.0, p.y);   // darker down among the streets
  if (winOk > 0.0) c += windows(p, grid, seed) * winOk * (1.0 - 0.6 * depth);
  // backlit, low sun: a bright rim along the top
  float backlit = max(0.0, -uSunDir.y) * sunUp() * (1.0 - smoothstep(0.15, 0.45, uSunDir.z));
  c += uGlow * backlit * (1.0 - smoothstep(0.0, 2.5, -sd)) * 0.9;
  c = haze(c, depth);
  c = mix(c, fairy.rgb, fairy.a * (1.0 - 0.35 * depth));
  return vec4(c + glow * (1.0 - 0.4 * depth), max(a, min(1.0, length(glow))));
}

// rows of ordinary buildings, filling the gaps: random widths and heights
// festoon: whether some of them have lights along the eaves
vec4 rooftops(vec2 d, float cellW, float hMin, float hMax, float seed, float depth, float festoon, inout vec3 glow) {
  float cx = floor(d.x / cellW);
  float f = fract(d.x / cellW);
  float w = mix(0.6, 1.0, hash(vec2(cx, seed + 1.0)));
  float left = (1.0 - w) * hash(vec2(cx, seed + 2.0));
  float r = hash(vec2(cx, seed));
  float h = mix(hMin, hMax, r * r);
  vec2 p = vec2((f - left) * cellW, GROUND - d.y);
  float sd = max(max(-p.x, p.x - w * cellW), p.y - h);
  // pitched roofs on some of the low ones
  if (hash(vec2(cx, seed + 5.0)) < 0.35 && h < 40.0) {
    float ridge = h + w * cellW * 0.22 - abs(p.x - w * cellW * 0.5) * 0.45;
    sd = max(max(-p.x, p.x - w * cellW), p.y - min(ridge, h + 6.0));
  }
  // lights along the eaves of about half of them, where they show over
  // the viaduct
  vec4 fairy = vec4(0.0);
  float strung = hash(vec2(cx, seed + 8.0));
  if (festoon > 0.0 && strung < 0.5 && h > 11.0) {
    vec3 one = strung < 0.3 ? MANY : WARM;
    fairy = lightString(p, vec2(1.2, h - 1.2), vec2(w * cellW - 1.2, h - 1.2), 2.8, 0.9, one, cx + seed, 0.75, glow);
  }
  float a = cover(sd);
  if (a <= 0.0 || p.y < -1.0) return vec4(0.0);
  float kind = hash(vec2(cx, seed + 3.0));
  vec3 paint = kind < 0.45 ? vec3(0.45, 0.25, 0.18) : kind < 0.75 ? vec3(0.58, 0.55, 0.5) : vec3(0.34, 0.42, 0.5);
  float u = p.x / (w * cellW);
  vec3 n = u < 0.12 ? vec3(1.0, 0.0, 0.0) : u > 0.88 ? vec3(-1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 c = lit(paint, n) * (0.8 + 0.2 * smoothstep(0.0, 30.0, p.y));
  c += windows(p + vec2(cx * 7.0, 0.0), mix(vec2(3.0, 3.8), vec2(1.8, 2.3), depth), seed + cx) * step(p.y, h - 2.0) * step(1.5, p.x) * step(p.x, w * cellW - 1.5) * (1.0 - 0.5 * depth);
  float backlit = max(0.0, -uSunDir.y) * sunUp() * (1.0 - smoothstep(0.15, 0.45, uSunDir.z));
  c += uGlow * backlit * (1.0 - smoothstep(0.0, 2.0, -sd)) * 0.7;
  return vec4(mix(haze(c, depth), fairy.rgb, fairy.a), a);
}

const float DECK = 292.0;   // the top of the parapet

// ---- Christmas ----

// a Christmas tree, h tall, standing on q = 0: three tiers, lights and a
// star on top. q is across from its middle and up from its foot
vec4 tree(vec2 q, float h, float depth, float seed, inout vec3 glow) {
  if (abs(q.x) > h * 0.4 || q.y < -1.0 || q.y > h * 1.14) return vec4(0.0);
  float w = h * 0.27;
  float sd = box(q, vec2(0.0, h * 0.08), vec2(w * 0.12, h * 0.08));
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float b = h * (0.12 + 0.26 * fi);
    float t = h * (0.5 + 0.25 * fi);
    float hw = w * (1.0 - 0.25 * fi);
    float slope = hw / (t - b);
    sd = min(sd, max((abs(q.x) - hw * (t - q.y) / (t - b)) / sqrt(1.0 + slope * slope), b - q.y));
  }
  vec3 paint = vec3(0.07, 0.25, 0.12) * (0.8 + 0.4 * noise(q * 0.9 + seed));
  paint = mix(paint, vec3(0.3, 0.2, 0.12), step(q.y, h * 0.12));
  // the star
  vec2 s = q - vec2(0.0, h * 1.04);
  float sa = atan(s.x, s.y);
  float sr = max(h * 0.055, 1.3);
  float star = length(s) - sr * mix(0.45, 1.0, pow(0.5 + 0.5 * cos(5.0 * sa), 3.0));
  float a = cover(min(sd, star));
  if (a <= 0.0 && length(s) > sr * 6.0) return vec4(0.0);
  vec3 c = lit(paint, vec3(0.0, 1.0, 0.0));
  vec3 gold = vec3(1.0, 0.82, 0.3);
  c = mix(c, gold * (0.7 + 0.3 * uNight), cover(star));
  glow += gold * exp(-max(length(s) - sr * 0.5, 0.0) / (sr * 1.4)) * (0.25 + 0.6 * uNight) * (0.85 + 0.15 * sin(uTime * 2.0 + seed));
  // the lights, scattered over it, each twinkling in its own time
  float cell = max(h / 13.0, 1.6);
  vec2 id = floor(q / cell);
  vec2 at = (id + 0.5 + (vec2(hash(id + seed), hash(id + seed + 4.0)) - 0.5) * 0.5) * cell;
  float inside = step(abs(at.x), w * 0.92 * (1.0 - at.y / h)) * step(h * 0.16, at.y) * step(at.y, h * 0.94);
  float on = inside * step(hash(id + seed + 9.0), 0.5);
  float r = length(q - at);
  vec3 lamp = bulb(id.x * 13.0 + id.y * 7.0 + seed);
  float tw = 0.45 + 0.55 * sin(uTime * (1.5 + 2.0 * hash(id + seed + 2.0)) + hash(id) * 30.0);
  c = mix(c, lamp, on * (1.0 - smoothstep(cell * 0.14, cell * 0.24, r)) * a);
  glow += lamp * on * exp(-r / (cell * 0.35)) * tw * (0.25 + 0.75 * uNight) * (1.0 - 0.5 * depth) * a;
  return vec4(haze(c, depth), a);
}

// someone up on the viaduct in a Santa hat, waving at the trains now and then
vec4 waver(vec2 d) {
  const float S = 1.35;                            // a touch larger than life, to be seen
  vec2 p = vec2(d.x - 612.0, DECK + 4.0 - d.y) / S;   // up from the walkway
  if (abs(p.x) > 12.0 || p.y < 0.0 || p.y > 24.0) return vec4(0.0);
  vec4 acc = vec4(0.0);
  float wave = smoothstep(0.55, 0.85, sin(uTime * 0.45));
  float angle = mix(2.9, 0.35 + 0.4 * sin(uTime * 8.0), wave);
  vec2 shoulder = vec2(2.3, 9.6);
  vec2 hand = shoulder + vec2(sin(angle), cos(angle)) * 5.5;
  float coat = min(box(p, vec2(0.0, 5.0), vec2(2.6, 5.0)), length(p - vec2(0.0, 9.0)) - 2.6);
  float arm = segment(p, shoulder, hand) - 0.85;
  float mitten = length(p - hand) - 1.0;
  float face = length(p - vec2(0.0, 12.8)) - 2.1;
  // the hat flops over to one side, with a bobble on the end
  vec2 ha = vec2(0.0, 16.2), hb = vec2(3.1, 19.4);
  vec2 pa = p - ha, ba = hb - ha;
  float hh = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  float hat = length(pa - ba * hh) - mix(2.1, 0.35, hh);
  float trim = box(p, vec2(0.0, 14.7), vec2(2.4, 0.55)) - 0.3;
  float bobble = length(p - vec2(3.5, 19.6)) - 1.05;
  vec3 green = vec3(0.12, 0.32, 0.2), skin = vec3(0.86, 0.66, 0.53);
  vec3 red = vec3(0.8, 0.08, 0.08), white = vec3(0.96);
  float sds[7];
  sds[0] = coat; sds[1] = arm; sds[2] = mitten; sds[3] = face; sds[4] = hat; sds[5] = trim; sds[6] = bobble;
  vec3 cols[7];
  cols[0] = green; cols[1] = green; cols[2] = red; cols[3] = skin; cols[4] = red; cols[5] = white; cols[6] = white;
  for (int i = 0; i < 7; i++) {
    float a = cover(sds[i] * S);
    vec3 col = lit(cols[i], vec3(0.0, 1.0, 0.0)) + cols[i] * 0.1;
    acc = acc * (1.0 - a) + vec4(col * a, a);
  }
  if (acc.a <= 0.0) return vec4(0.0);
  return vec4(acc.rgb / acc.a, acc.a);
}

// Father Christmas and his reindeer, Rudolph out in front, across the sky
// every so often, leaving a trail of sparkles
vec4 sleigh(vec2 d, inout vec3 glow) {
  float period = 75.0;
  float n = floor((uTime + 30.0) / period);
  float t = mod(uTime + 30.0, period) / 34.0;
  if (t > 1.0) return vec4(0.0);
  float dir = mod(n, 2.0) < 0.5 ? 1.0 : -1.0;
  float hx = mix(-90.0, D.x + 90.0, t);
  if (dir < 0.0) hx = D.x - hx;
  float hy = 48.0 + 26.0 * hash(vec2(n, 5.0)) - 16.0 * sin(3.1416 * t);
  vec2 q = vec2((d.x - hx) * dir, hy - d.y);   // forwards, and up
  if (q.x < -80.0 || q.x > 52.0 || abs(q.y) > 14.0) return vec4(0.0);

  float magic = 0.45 + 0.75 * uNight;
  // the trail: sparkles in the air where it's just been
  float behind = smoothstep(-78.0, -20.0, q.x) * (1.0 - smoothstep(-9.0, -5.0, q.x));
  float lane = exp(-abs(q.y + 1.0) / 2.2);
  vec2 cell = floor(d / 1.6);
  float spark = step(0.86, hash(cell + floor(uTime * 7.0) * 1.31)) * smoothstep(0.9, 0.1, length(fract(d / 1.6) - 0.5) * 2.0);
  glow += vec3(1.0, 0.88, 0.6) * spark * behind * lane * magic;
  if (q.x < -10.0) return vec4(0.0);

  vec4 acc = vec4(0.0);
  float nose = 1e3;
  // the reindeer, galloping
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 r = q - vec2(13.0 + 9.0 * fi, 0.8 * sin(uTime * 5.0 + fi * 0.9));
    float g = uTime * 10.0 + fi * 0.9;
    float s = (length(r / vec2(3.0, 1.4)) - 1.0) * 1.3;
    s = min(s, segment(r, vec2(2.2, 0.5), vec2(3.4, 2.6)) - 0.65);
    s = min(s, segment(r, vec2(3.4, 2.6), vec2(4.7, 2.2)) - 0.55);
    s = min(s, segment(r, vec2(2.0, -0.6), vec2(2.0 + 1.4 * sin(g), -3.0)) - 0.32);
    s = min(s, segment(r, vec2(-2.0, -0.6), vec2(-2.0 - 1.4 * sin(g), -3.0)) - 0.32);
    s = min(s, segment(r, vec2(3.3, 3.1), vec2(2.6, 5.0)) - 0.18);
    s = min(s, segment(r, vec2(2.9, 4.1), vec2(1.9, 4.6)) - 0.18);
    s = min(s, segment(r, vec2(-2.8, 0.6), vec2(-3.4, 1.2)) - 0.3);
    float a = cover(s);
    vec3 col = lit(vec3(0.38, 0.24, 0.13), vec3(0.0, 1.0, 0.0)) + vec3(0.05, 0.03, 0.02) * uNight;
    acc = acc * (1.0 - a) + vec4(col * a, a);
    if (i == 3) nose = length(r - vec2(4.9, 2.2)) - 0.6;
  }
  // the reins and the harness
  float reins = min(segment(q, vec2(2.0, 3.8), vec2(15.6, 2.0)), segment(q, vec2(15.0, 0.9), vec2(41.0, 0.9))) - 0.13;
  // the sleigh: a curl at the front, a high back, gold runners
  float body = min(box(q, vec2(0.0, 0.6), vec2(5.0, 1.8)), box(q, vec2(-4.4, 2.4), vec2(0.9, 2.2)));
  body = min(body, length(q - vec2(5.0, 1.6)) - 1.3);
  float runner = min(min(segment(q, vec2(-5.5, -2.1), vec2(5.6, -2.1)), segment(q, vec2(5.6, -2.1), vec2(7.4, 0.2))),
                     min(segment(q, vec2(-3.0, -2.1), vec2(-3.0, -1.0)), segment(q, vec2(3.0, -2.1), vec2(3.0, -1.0)))) - 0.33;
  float sack = length(q - vec2(-2.4, 3.2)) - 1.9;
  float santa = (length((q - vec2(0.9, 3.2)) / vec2(1.5, 1.9)) - 1.0) * 1.5;
  float face = length(q - vec2(1.1, 5.5)) - 0.95;
  float beard = length(q - vec2(1.7, 4.8)) - 0.95;
  float hat = segment(q, vec2(0.9, 6.3), vec2(-0.3, 7.9)) - 0.75;
  float bobble = length(q - vec2(-0.5, 8.0)) - 0.55;
  vec3 red = vec3(0.75, 0.08, 0.07), white = vec3(0.95);
  float sds[9];
  sds[0] = reins; sds[1] = sack; sds[2] = santa; sds[3] = face; sds[4] = beard; sds[5] = hat; sds[6] = bobble; sds[7] = body; sds[8] = runner;
  vec3 cols[9];
  cols[0] = vec3(0.3, 0.2, 0.12); cols[1] = vec3(0.5, 0.34, 0.2); cols[2] = red; cols[3] = vec3(0.86, 0.66, 0.53);
  cols[4] = white; cols[5] = red; cols[6] = white; cols[7] = vec3(0.6, 0.06, 0.05); cols[8] = vec3(0.9, 0.7, 0.25);
  for (int i = 0; i < 9; i++) {
    float a = cover(sds[i]);
    vec3 col = lit(cols[i], vec3(0.0, 1.0, 0.0)) + cols[i] * 0.12 * uNight;
    acc = acc * (1.0 - a) + vec4(col * a, a);
  }
  // Rudolph's nose
  vec3 rud = vec3(1.0, 0.1, 0.05);
  acc = acc * (1.0 - cover(nose)) + vec4(rud * cover(nose), cover(nose));
  glow += rud * exp(-max(nose, 0.0) / 1.8) * magic * (0.8 + 0.2 * sin(uTime * 3.0));
  if (acc.a <= 0.0) return vec4(0.0);
  return vec4(haze(acc.rgb / acc.a, 0.2), acc.a);
}

// On Christmas Day and New Year's Day a little red plane tows a banner
// across, behind the towers, with lights along its edges for after dark
vec4 banner(vec2 d, inout vec3 glow) {
  const float H = 28.0, PLANE = 22.0, ROPE = 18.0;
  float len = H * uBannerAspect;
  float hx = mix(-30.0, D.x + PLANE + ROPE + len + 30.0, uBanner);
  // high in whatever part of the sky is showing: wide views crop the top
  float hy = max(D.y - uRes.y * PX, 0.0) + 46.0 + 3.0 * sin(uTime * 0.5);
  vec2 q = vec2(d.x - hx, hy - d.y);   // forwards from the nose, and up
  if (q.x > 3.0 || q.x < -(PLANE + ROPE + len + 4.0) || abs(q.y) > H * 0.5 + 9.0) return vec4(0.0);

  vec4 acc = vec4(0.0);
  float bx = -(q.x + PLANE + ROPE);    // back along the banner from its pole
  if (bx > -ROPE - 1.0) {
    // it flaps more the further back it goes
    float phase = bx * 0.075 - uTime * 5.0;
    float by = q.y - (0.4 + 2.6 * clamp(bx / len, 0.0, 1.0)) * sin(phase);
    float cloth = max(max(-bx, bx - len), abs(by) - H * 0.5);
    float pole = box(vec2(bx, by), vec2(0.0, 0.0), vec2(0.45, H * 0.5 + 0.8));
    float bridle = min(segment(q, vec2(-PLANE, 0.6), vec2(-PLANE - ROPE, H * 0.45)),
                       segment(q, vec2(-PLANE, 0.6), vec2(-PLANE - ROPE, -H * 0.45))) - 0.15;
    vec3 c = vec3(0.97, 0.95, 0.9);
    c = mix(c, vec3(0.1, 0.42, 0.2), step(H * 0.5 - 1.8, abs(by)));
    float ink = texture2D(uText, vec2(1.0 - bx / len, 0.5 - by / H)).a;
    c = mix(c, vec3(0.78, 0.08, 0.07), ink);
    c *= 0.82 + 0.18 * cos(phase);
    c = lit(c, vec3(0.0, 1.0, 0.0)) + c * 0.45 * uNight;
    float a = cover(cloth);
    acc = vec4(c * a, a);
    float rig = cover(min(pole, bridle));
    acc = acc * (1.0 - rig) + vec4(vec3(0.15) * rig, rig);
    // the lights along the top and bottom edges
    float k = floor(bx / 4.5);
    float r = length(vec2(bx - (k + 0.5) * 4.5, abs(by) - H * 0.5));
    float on = step(0.0, bx) * step(bx, len);
    vec3 lamp = bulb(k);
    float tw = 0.6 + 0.4 * sin(uTime * (1.3 + hash1(k)) + hash1(k + 7.0) * 30.0);
    acc = mix(acc, vec4(lamp, 1.0), (1.0 - smoothstep(0.5, 0.9, r)) * on);
    glow += lamp * exp(-r / 1.4) * on * tw * (0.15 + 0.85 * uNight);
  }

  // the plane: a high wing, red with a white tail, its propeller a blur
  float body = (length((q - vec2(-10.5, 0.0)) / vec2(10.5, 2.6)) - 1.0) * 2.6;
  float fin = max(abs(q.x + 19.5 + (q.y - 1.0) * 0.45) - 1.5, max(1.0 - q.y, q.y - 6.5));
  float tailplane = segment(q, vec2(-22.0, 1.0), vec2(-16.0, 1.0)) - 0.6;
  float wing = segment(q, vec2(-14.0, 2.9), vec2(-5.5, 2.9)) - 0.8;
  float strut = segment(q, vec2(-10.0, 2.6), vec2(-11.5, -1.2)) - 0.3;
  float gear = min(length(q - vec2(-7.5, -3.6)) - 1.1, segment(q, vec2(-7.0, -1.5), vec2(-7.5, -3.6)) - 0.3);
  float window = (length((q - vec2(-6.2, 1.2)) / vec2(2.2, 0.9)) - 1.0) * 0.9;
  float prop = (length((q - vec2(0.8, 0.0)) / vec2(0.5, 4.2)) - 1.0) * 0.5;
  vec3 red = vec3(0.78, 0.09, 0.08), white = vec3(0.95);
  float sds[7];
  sds[0] = strut; sds[1] = gear; sds[2] = body; sds[3] = fin; sds[4] = tailplane; sds[5] = wing; sds[6] = window;
  vec3 cols[7];
  cols[0] = vec3(0.3); cols[1] = vec3(0.12); cols[2] = red; cols[3] = white; cols[4] = white; cols[5] = white; cols[6] = vec3(0.55, 0.7, 0.85);
  for (int i = 0; i < 7; i++) {
    float a = cover(sds[i]);
    vec3 col = lit(cols[i], vec3(0.0, 1.0, 0.0)) + cols[i] * 0.12 * uNight;
    acc = acc * (1.0 - a) + vec4(col * a, a);
  }
  float blur = cover(prop) * 0.35;
  acc = acc * (1.0 - blur) + vec4(vec3(0.2) * blur, blur);
  // a beacon on the tail, after dark
  float beat = step(0.85, fract(uTime * 0.9));
  glow += vec3(1.0, 0.15, 0.1) * exp(-length(q - vec2(-20.5, 6.8)) / 1.5) * beat * (0.2 + 1.2 * uNight);
  if (acc.a <= 0.0) return vec4(0.0);
  return vec4(haze(acc.rgb / acc.a, 0.35), acc.a);
}

// ---- the viaduct, and what runs along it ----


// The Metrolink tram (grey and yellow, two sections, a pantograph up to the
// wire) and the Northern train (deep blue, yellow cab ends), coming along
// the viaduct in turn
vec4 vehicle(vec2 d, float head, float dir, float kind, inout vec3 glow) {
  float len = kind < 0.5 ? 150.0 : 372.0;
  float u = dir > 0.0 ? head - d.x : d.x - head;   // back from the front
  float v = DECK + 4.0 - d.y;                       // up from the rails
  if (u < -2.0 || u > len + 2.0 || v < -1.0 || v > 38.0) return vec4(0.0);
  float top = 25.0;
  float cars = kind < 0.5 ? 2.0 : 3.0;
  float carLen = len / cars;
  float cu = mod(u, carLen);
  float gap = step(cu, 1.2) * step(1.0, u);           // between the cars
  // a rounded nose at each end
  float nose = min(u, len - u);
  float body = max(max(-u, u - len), max(-v + 3.0, v - top));
  float roundness = 6.0;
  if (nose < roundness) body = max(body, length(vec2(roundness - nose, max(v - (top - roundness), 0.0))) - roundness);
  float sd = body;
  float panto = 1e3;
  if (kind < 0.5) {
    // the pantograph, folded up to the wire like a Z
    float pu = carLen * 0.5;
    panto = min(segment(vec2(u, v), vec2(pu - 4.0, top), vec2(pu + 3.0, top + 7.0)),
                segment(vec2(u, v), vec2(pu + 3.0, top + 7.0), vec2(pu - 2.0, top + 13.0))) - 0.35;
    panto = min(panto, box(vec2(u, v), vec2(pu - 2.0, top + 13.0), vec2(4.0, 0.35)));
    sd = min(sd, panto);
  }
  float a = cover(sd) * (1.0 - gap * 0.7);
  if (a <= 0.0) return vec4(0.0);

  vec3 c;
  vec3 inside = vec3(0.92, 0.94, 1.0);
  float window = step(12.0, v) * step(v, 20.5) * step(0.3, fract(cu / 11.0)) * step(4.0, cu) * step(cu, carLen - 4.0);
  float doorAt = abs(cu - carLen * 0.33) < 3.5 || abs(cu - carLen * 0.72) < 3.5 ? 1.0 : 0.0;
  if (kind < 0.5) {
    c = vec3(0.7, 0.72, 0.74);
    c = mix(c, vec3(0.1, 0.1, 0.11), step(11.0, v) * step(v, 21.5));     // the black window band
    c = mix(c, vec3(0.98, 0.78, 0.08), doorAt * step(4.0, v) * step(v, 22.0)); // yellow doors
    c = mix(c, vec3(0.98, 0.78, 0.08), step(nose, 9.0));                  // yellow ends
    c = mix(c, vec3(0.2, 0.2, 0.22), step(v, 5.0));
  } else {
    c = vec3(0.13, 0.15, 0.36);
    c = mix(c, vec3(0.06, 0.07, 0.12), step(11.0, v) * step(v, 21.5));
    c = mix(c, vec3(0.45, 0.72, 0.95), step(abs(v - 8.0), 0.8));           // a pale stripe
    c = mix(c, vec3(0.3, 0.5, 0.85), doorAt * step(4.0, v) * step(v, 22.0) * 0.8);
    c = mix(c, vec3(0.98, 0.82, 0.12), step(nose, 7.0) * step(v, 22.0));  // yellow warning panels
  }
  vec3 glassC = mix(mix(uHorizon, uTop, 0.6) * 0.4, inside * 0.85, uNight);
  c = mix(c, glassC, window * (1.0 - doorAt) + doorAt * step(10.0, v) * step(v, 20.0) * 0.8);
  glow += inside * window * 0.2 * uNight;
  if (panto < 0.4) c = vec3(0.18);
  c = lit(c, vec3(0.0, 1.0, 0.0)) + c * 0.12 * (1.0 - uNight);
  // head lights at the front, red at the back
  float front = step(u, 1.5) * step(abs(v - 7.0), 1.6);
  float back = step(len - 1.5, u) * step(abs(v - 7.0), 1.6);
  glow += (vec3(1.0, 0.96, 0.85) * front + vec3(1.0, 0.1, 0.06) * back) * (0.5 + 2.0 * uNight);
  if (uFestive > 0.0 && kind > 0.5) {
    // at Christmas the train's dressed up: a wreath on the front, and lights
    // strung in swags along the roof, chasing each other
    float wreath = abs(length(vec2(u - 3.6, v - 15.5)) - 2.0) - 0.75;
    float bow = length(vec2(u - 3.6, v - 13.4)) - 0.8;
    c = mix(c, lit(vec3(0.08, 0.35, 0.14), vec3(0.0, 1.0, 0.0)) + vec3(0.02, 0.06, 0.03) * uNight, cover(wreath));
    c = mix(c, vec3(0.85, 0.1, 0.08), cover(bow));
    float sp = 3.25;
    float k = floor(u / sp);
    float bu = (k + 0.5) * sp;
    float bs = fract(bu / 13.0);
    float bv = top - 1.6 - 8.8 * bs * (1.0 - bs);
    float r = length(vec2(u - bu, v - bv));
    float lamp = step(4.0, bu) * step(bu, len - 4.0);
    float chase = 0.3 + 0.7 * step(0.5, fract(k / 4.0 - uTime * 1.2));
    vec3 lc = bulb(mod(k, 4.0));
    float sw = 4.0 * fract(u / 13.0) * (1.0 - fract(u / 13.0));
    float wire = abs(v - (top - 1.6 - 2.2 * sw)) - 0.12;
    c = mix(c, vec3(0.05), cover(wire) * lamp * 0.8);
    c = mix(c, lc, (1.0 - smoothstep(0.5, 0.85, r)) * lamp);
    glow += lc * exp(-r / 1.3) * lamp * chase * (0.35 + 1.0 * uNight);
  }
  return vec4(c, a);
}

vec4 viaduct(vec2 d, inout vec3 glow) {
  if (d.y < DECK - 0.5) return vec4(0.0);
  float span = 96.0, pier = 15.0;
  float fx = mod(d.x + 20.0, span) - span * 0.5;
  float arch = floor((d.x + 20.0) / span);
  float open = span * 0.5 - pier;
  float spring = 352.0;
  float hole = max(abs(fx) - open, -(d.y - spring));
  hole = min(hole, length(vec2(fx, d.y - spring)) - open);
  // brick, in courses
  float course = floor(d.y / 1.7);
  float joint = step(0.82, fract(d.y / 1.7)) + step(0.92, fract((d.x + mod(course, 2.0) * 2.0) / 4.2));
  vec3 brick = vec3(0.47, 0.25, 0.18) * (0.88 + 0.16 * hash(vec2(floor((d.x + mod(course, 2.0) * 2.0) / 4.2), course)));
  brick = mix(brick, brick * 0.72, min(1.0, joint) * 0.6);
  // the stone coping along the top, and a cornice
  brick = mix(brick, vec3(0.6, 0.56, 0.5), step(d.y, DECK + 2.5));
  brick = mix(brick, brick * 0.6, step(abs(d.y - DECK - 3.0), 0.5));
  brick = mix(brick, vec3(0.55, 0.5, 0.45), step(abs(d.y - 312.0), 1.4));
  // snow lying along the top, at Christmas
  brick = mix(brick, vec3(0.9, 0.93, 0.97), step(d.y, DECK + 1.1) * uFestive);
  vec3 c = lit(brick, vec3(0.0, 1.0, 0.0));
  // the voussoirs round each arch, a ring of darker brick
  c *= 1.0 - 0.25 * (1.0 - smoothstep(0.0, 1.0, abs(hole + 3.0) - 1.5));
  // inside the arches: dark, but some are bars, lit warm after dark
  float lamp = hash(vec2(arch, 4.0));
  float open1 = step(0.45, lamp);
  vec3 within = vec3(0.025, 0.022, 0.024) + vec3(0.035) * (1.0 - uNight);
  vec3 tint = lamp < 0.85 ? vec3(1.0, 0.62, 0.3) : vec3(0.9, 0.42, 0.5);
  // lit from low down, like a bar's doorway
  float inner = smoothstep(0.0, 14.0, -hole) * smoothstep(330.0, 395.0, d.y);
  within += tint * (0.05 + 0.5 * uNight) * open1 * inner;
  c = mix(c, within, cover(hole));
  // and their light spilling out onto the brick round them
  glow += tint * open1 * exp(-max(hole, 0.0) / 5.0) * 0.1 * uNight * step(0.0, hole) * smoothstep(330.0, 390.0, d.y);
  if (uFestive > 0.0 && d.y < DECK + 14.0) {
    // fairy lights hung in swags under the coping
    float swag = 32.0;
    float sx = fract(d.x / swag);
    float wire = abs(d.y - (DECK + 5.0 + 14.0 * sx * (1.0 - sx))) - 0.15;
    c = mix(c, vec3(0.06), cover(wire) * 0.8);
    float k = floor(d.x / 4.0);
    float bx = (k + 0.5) * 4.0;
    float bs = fract(bx / swag);
    float r = length(vec2(d.x - bx, d.y - (DECK + 5.9 + 14.0 * bs * (1.0 - bs))));
    vec3 lc = bulb(k);
    float tw = 0.5 + 0.5 * sin(uTime * (1.2 + hash1(k)) + hash1(k + 7.0) * 30.0);
    c = mix(c, lc, 1.0 - smoothstep(0.55, 0.95, r));
    glow += lc * exp(-r / 1.6) * tw * (0.2 + 0.8 * uNight);
  }
  return vec4(c, 1.0);
}

// the overhead wire and its masts
vec4 overhead(vec2 d) {
  float mx = mod(d.x - 90.0, 220.0) - 110.0;
  float mast = box(vec2(mx, d.y), vec2(0.0, (DECK + 252.0) * 0.5), vec2(0.9, (DECK - 252.0) * 0.5));
  float arm = box(vec2(mx, d.y), vec2(-8.0, 254.0), vec2(8.0, 0.5));
  float wire = abs(d.y - 257.0 + 0.00012 * mx * mx) - 0.2;  // sagging between masts
  float sd = min(min(mast, arm), wire);
  float a = cover(sd) * mix(0.45, 0.9, step(min(mast, arm), 0.0));
  return vec4(lit(vec3(0.3, 0.32, 0.34), vec3(0.0, 1.0, 0.0)), a);
}

// a plane coming down into Manchester Airport, now and then
vec4 plane(vec2 d) {
  float n = floor(uTime / 80.0);
  float t = mod(uTime, 80.0) / 60.0;
  if (hash(vec2(n, 2.0)) < 0.3 || t > 1.0) return vec4(0.0);
  float dir = hash(vec2(n, 9.0)) < 0.6 ? -1.0 : 1.0;
  vec2 from = vec2(dir < 0.0 ? D.x + 30.0 : -30.0, 60.0 + 40.0 * hash(vec2(n, 4.0)));
  vec2 vel = normalize(vec2(dir, 0.06));
  vec2 head = from + vel * (D.x + 60.0) * t;
  vec2 rel = d - head;
  float along = dot(rel, vel), across = dot(rel, vec2(-vel.y, vel.x));
  float body = max(abs(across) - 0.55, max(-along - 7.0, along));
  float wing = max(abs(along + 3.5 + across * 0.4) - 0.8, abs(across) - 3.0);
  float fin = max(abs(along + 6.5) - 0.8, max(across, -across - 2.2));
  float a = cover(min(body, min(wing * 3.0, fin))) * (1.0 - uNight * 0.6);
  vec3 c = mix(vec3(0.85, 0.86, 0.88) * mix(vec3(1.0), uLit, 0.4) * (1.0 - uNight * 0.9), vec3(0.2), 0.15);
  // landing lights and strobes after dark
  float land = exp(-length(rel) / 2.0) * (0.7 + 0.3 * sin(uTime * 3.0));
  float strobe = step(0.9, fract(uTime * 0.8)) * smoothstep(1.4, 0.2, length(rel + vel * 3.5));
  vec3 e = (vec3(1.0, 0.97, 0.9) * land * 1.4 + vec3(1.0) * strobe * 1.8) * mix(0.2, 1.0, uNight);
  return vec4(c + e, min(1.0, a + length(e)));
}

// ---- weather ----

float rainLayer(vec2 d, float size, float speed, float seed) {
  vec2 p = vec2(d.x + d.y * 0.22, d.y) / size;
  float col = floor(p.x / 2.2);
  float off = hash(vec2(col, seed));
  float y = p.y / 18.0 - uTime * speed - off * 13.0;
  float f = fract(y);
  float x = abs(fract(p.x / 2.2) - 0.5 - (off - 0.5) * 0.5);
  float streak = smoothstep(0.0, 0.08, f) * (1.0 - smoothstep(0.08, 0.32, f));
  float thin = 1.0 - smoothstep(0.03, 0.07 + 0.3 * PX / size, x);
  return streak * thin * step(hash(vec2(col, floor(y) + seed)), 0.25 + 0.6 * uRain);
}

float snowLayer(vec2 d, float size, float speed, float seed) {
  vec2 p = d / size;
  p.y -= uTime * speed;
  p.x += sin(p.y * 0.25 + seed + uTime * 0.6) * 1.2;
  vec2 c = floor(p / 6.0);
  vec2 f = fract(p / 6.0) - 0.5 - (vec2(hash(c + seed), hash(c + seed + 1.0)) - 0.5) * 0.6;
  return step(hash(c + seed * 3.0), 0.2 + 0.5 * uSnow) * smoothstep(0.1, 0.03, length(f));
}

// ---- all of it ----

// by day, a warm film look; at night, left alone
vec3 grade(vec3 c) {
  float day = 1.0 - uNight;
  vec3 g = c * vec3(1.03, 1.0, 0.95);
  float l = dot(g, vec3(0.299, 0.587, 0.114));
  g = mix(vec3(l), g, 1.1);
  g = mix(g, g * g * (3.0 - 2.0 * g), 0.2);
  g -= max(g - 0.82, 0.0) * vec3(0.3, 0.38, 0.5);
  return mix(c, clamp(g, 0.0, 1.0), day);
}

vec3 scene(vec2 d) {
  vec3 col = sky(d);
  vec4 pl = plane(d);
  col = mix(col, pl.rgb, pl.a);
  vec3 glow = vec3(0.0);
  if (uFestive > 0.0) {
    vec4 s = sleigh(d, glow);
    col = mix(col, s.rgb, s.a);
  }
  if (uBanner >= 0.0) {
    // its lights' glow kept to it, so they don't shine through the towers
    vec3 lights = vec3(0.0);
    vec4 b = banner(d, lights);
    col = mix(col, b.rgb, b.a) + lights;
  }

  // the far hills, then the city from the back forwards
  float hills = GROUND - 16.0 - 14.0 * fbm(vec2(d.x / 260.0, 3.0)) - 6.0 * noise(vec2(d.x / 60.0, 1.0));
  float hillA = cover(hills - d.y);
  col = mix(col, haze(lit(vec3(0.32, 0.38, 0.3), vec3(0.0, 1.0, 0.0)), 0.97), hillA);

  vec4 far = rooftops(d + vec2(7.0, 0.0), 21.0, 18.0, 74.0, 11.0, 0.88, 0.0, glow);
  col = mix(col, far.rgb, far.a);
  for (int i = 0; i < ${N}; i++) {
    if (uBz[i] < 0.6) continue;
    vec4 b = building(d, uB[i], uBz[i], float(i) + 1.0, glow);
    col = mix(col, b.rgb, clamp(b.a, 0.0, 1.0));
  }
  vec4 mid = rooftops(d + vec2(3.0, 0.0), 26.0, 14.0, 52.0, 23.0, 0.62, 0.0, glow);
  col = mix(col, mid.rgb, mid.a);
  for (int i = 0; i < ${N}; i++) {
    if (uBz[i] >= 0.6) continue;
    vec4 b = building(d, uB[i], uBz[i], float(i) + 1.0, glow);
    col = mix(col, b.rgb, clamp(b.a, 0.0, 1.0));
  }
  if (uFestive > 0.0) {
    vec4 ct = tree(vec2(d.x - ${glsl(CRANE_TREE.x)}, ${glsl(CRANE_TREE.y)} - d.y), 10.0, ${glsl(CRANE_TREE.depth)}, 3.0, glow);
    col = mix(col, ct.rgb, ct.a);
  }
  // (none behind the Albert Square tree, whose lights are enough there)
  vec4 near = rooftops(d, 34.0, 6.0, 30.0, 37.0, 0.3, uFestive * step(40.0, abs(d.x - 968.0)), glow);
  col = mix(col, near.rgb, near.a);
  if (uFestive > 0.0) {
    // the Christmas tree in Albert Square, in front of the Town Hall
    vec4 xt = tree(vec2(d.x - 968.0, GROUND - d.y), 60.0, 0.3, 11.0, glow);
    col = mix(col, xt.rgb, xt.a);
  }

  // what's on the viaduct: a 100 s timetable, the tram each way and a
  // train between
  float t = mod(uTime, 100.0);
  if (t < 20.0) {
    vec4 v = vehicle(d, -60.0 + 100.0 * t, 1.0, 0.0, glow);
    col = mix(col, v.rgb, v.a);
  } else if (t >= 38.0 && t < 56.0) {
    vec4 v = vehicle(d, D.x + 60.0 - 125.0 * (t - 38.0), -1.0, 1.0, glow);
    col = mix(col, v.rgb, v.a);
  } else if (t >= 72.0 && t < 92.0) {
    vec4 v = vehicle(d, D.x + 60.0 - 100.0 * (t - 72.0), -1.0, 0.0, glow);
    col = mix(col, v.rgb, v.a);
  }
  vec4 wires = overhead(d);
  col = mix(col, wires.rgb, wires.a);
  if (uFestive > 0.0) {
    vec4 w = waver(d);
    col = mix(col, w.rgb, w.a);
  }
  vec4 via = viaduct(d, glow);
  col = mix(col, via.rgb, via.a);
  col += glow;

  // the weather, nearest last
  if (uRain > 0.0) {
    float r = rainLayer(d, 1.0, 0.9, 1.0) * 0.5 + rainLayer(d, 1.6, 0.75, 7.0) * 0.8 + rainLayer(d, 2.6, 0.6, 13.0);
    vec3 drop = mix(uHorizon, vec3(0.85, 0.9, 1.0), 0.5) * (0.35 + 0.4 * (1.0 - uNight)) + vec3(0.18, 0.1, 0.05) * uNight;
    col = mix(col, drop, clamp(r * (0.18 + 0.32 * uRain), 0.0, 1.0));
  }
  if (uSnow > 0.0) {
    float s = snowLayer(d, 1.0, 6.0, 2.0) * 0.6 + snowLayer(d, 1.7, 9.0, 5.0) + snowLayer(d, 2.6, 13.0, 9.0);
    col = mix(col, vec3(0.92, 0.94, 0.97) * (0.4 + 0.6 * (1.0 - uNight)), clamp(s, 0.0, 1.0) * 0.8);
  }
  return grade(col);
}

void main() {
  // the drawing covers the view, cropped at the sides around the focus and
  // from the top when the view is wide; the street at the bottom stays
  float k = max(uRes.x / D.x, uRes.y / D.y);
  PX = 1.0 / k;
  float halfW = uRes.x * 0.5 / k;
  float focus = clamp(uFocus, halfW, D.x - halfW);
  vec2 d = vec2((gl_FragCoord.x - uRes.x * 0.5) / k + focus, D.y - gl_FragCoord.y / k);
  gl_FragColor = vec4(scene(d), 1.0);
}
`;
