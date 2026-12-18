import type { Colour, Pen, Point } from "./pen";

/*
 * The landmarks that rise from the globe, drawn in units of their own: x from the
 * middle, y up from the ground, in daylight colours (the pen turns them to night).
 * A country without one here shows its drawing from public/travel-landmarks.
 */

type Triple = [number, number, number];
type Draw = (pen: Pen, planned: boolean) => void;

const STONE: Colour = [196, 168, 134],
  STONE_D: Colour = [140, 118, 94],
  PALE: Colour = [214, 198, 172],
  SOOT: Colour = [128, 118, 108],
  SOOT_L: Colour = [176, 162, 146];
const GLASS: Colour = [104, 126, 150],
  GLASS_D: Colour = [68, 84, 104],
  GLASS_L: Colour = [150, 170, 190],
  STEEL: Colour = [138, 154, 174];
const BRICK: Colour = [160, 88, 62],
  BRICK_D: Colour = [112, 60, 46],
  SLATE: Colour = [74, 84, 100],
  COPPER: Colour = [92, 150, 132];
const ROCK: Colour = [112, 112, 106],
  ROCK_D: Colour = [66, 70, 70],
  ROCK_L: Colour = [150, 148, 138],
  SNOW: Colour = [214, 224, 240],
  SNOW_D: Colour = [116, 132, 162];
const PINE: Colour = [56, 84, 70],
  PINE_D: Colour = [36, 56, 50],
  GOLD: Colour = [214, 150, 62],
  GOLD_D: Colour = [142, 92, 36],
  CRANE: Colour = [226, 176, 52];
const W0: Colour = [206, 184, 152],
  W1: Colour = [134, 116, 96];
const WARM: Colour = [255, 207, 138],
  AMBER: Colour = [255, 178, 92],
  COOL: Colour = [204, 226, 255],
  WHITE: Colour = [255, 238, 208];
const hash = (a: number, b = 0) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const profile = (pts: Point[]) => (y: number) => {
  for (let i = 1; i < pts.length; i++) {
    const [y0, w0] = pts[i - 1]!,
      [y1, w1] = pts[i]!;
    if (y <= y1) return lerp(w0, w1, (y - y0) / (y1 - y0));
  }
  return pts.at(-1)![1];
};
// a spire with crockets: little steps all the way up both edges
const spire = (
  b: Pen,
  col: Colour,
  x: number,
  y0: number,
  y1: number,
  hw: number,
  notch = 3.4,
  n = 0.7,
) => {
  const L: Point[] = [],
    R: Point[] = [];
  for (let y = y0; y < y1 - 2; y += notch) {
    const w = hw * (1 - (y - y0) / (y1 - y0));
    L.push(
      [x - w, y],
      [x - w - n, y + notch * 0.55],
      [x - w + 0.1, y + notch * 0.62],
    );
    R.push(
      [x + w, y],
      [x + w + n, y + notch * 0.55],
      [x + w - 0.1, y + notch * 0.62],
    );
  }
  b.p(col, [...L, [x, y1], ...R.reverse()]);
};
const pinnacle = (
  b: Pen,
  col: Colour,
  x: number,
  y: number,
  w: number,
  h: number,
) => {
  b.r(col, x - w, y, x + w, y + h * 0.4);
  b.p(col, [
    [x - w * 1.25, y + h * 0.4],
    [x, y + h],
    [x + w * 1.25, y + h * 0.4],
  ]);
};
const pine = (
  b: Pen,
  x: number,
  y: number,
  h: number,
  col: Colour,
  snow?: 1,
) => {
  const w = h * 0.23,
    n = 5;
  b.r(BRICK_D, x - 0.6, y - 1, x + 0.6, y + h * 0.2);
  for (let i = 0; i < n; i++) {
    const y0 = y + h * (0.1 + i * 0.165),
      y1 = y0 + h * 0.3,
      ww = w * (1 - i * 0.17);
    b.p(col, [
      [x - ww, y0],
      [x, y1],
      [x + ww, y0],
      [x + ww * 0.4, y0 + h * 0.035],
      [x - ww * 0.4, y0 + h * 0.035],
    ]);
    if (snow)
      b.p(SNOW, [
        [x - ww, y0],
        [x - ww * 0.12, y1 - h * 0.02],
        [x, y1],
        [x + ww * 0.25, y1 - h * 0.09],
        [x - ww * 0.22, y0 + h * 0.1],
        [x - ww * 0.42, y0 + h * 0.045],
      ]);
  }
};
const crane = (b: Pen, x: number, h: number, left: number, right: number) => {
  const m = 2.1,
    j = h;
  b.s(CRANE, 0.9, [
    [x - m, 0],
    [x - m, h],
  ]);
  b.s(CRANE, 0.9, [
    [x + m, 0],
    [x + m, h],
  ]);
  for (let y = 0, i = 0; y < h - 4; y += 5, i++)
    b.s(
      CRANE,
      0.6,
      i % 2
        ? [
            [x - m, y],
            [x + m, y + 5],
          ]
        : [
            [x + m, y],
            [x - m, y + 5],
          ],
    );
  b.r(CRANE, x + m, j - 5, x + m + 5, j);
  b.s(CRANE, 0.9, [
    [x - left, j + 1],
    [x + right, j + 1],
  ]);
  b.s(CRANE, 0.7, [
    [x - left * (right > left ? 1 : 0.96), j + 4],
    [x + right * 0.97, j + 4],
  ]);
  for (let u = -left, i = 0; u < right - 3; u += 4, i++)
    b.s(
      CRANE,
      0.5,
      i % 2
        ? [
            [x + u, j + 1],
            [x + u + 4, j + 4],
          ]
        : [
            [x + u, j + 4],
            [x + u + 4, j + 1],
          ],
    );
  b.s(CRANE, 1, [
    [x - m, j],
    [x, j + 18],
    [x + m, j],
  ]);
  b.s(CRANE, 0.45, [
    [x - left * 0.95, j + 4],
    [x, j + 18],
    [x + right * 0.7, j + 4],
  ]);
  const cw = left < right ? -1 : 1,
    cr = Math.min(left, right);
  b.r(STONE_D, x + cw * cr - 4, j - 6, x + cw * cr + 4, j + 2);
  b.beacon(x, j + 19);
  b.beacon(x - cw * Math.max(left, right), j + 4);
};

const draw: Record<string, Draw> = {};

draw.NO = (b) => {
  const edge: Point[] = [
    [-72, 0],
    [-66, 26],
    [-58, 44],
    [-54, 78],
    [-44, 98],
    [-41, 132],
    [-31, 152],
    [-28, 178],
    [-20, 190],
    [2, 201],
    [20, 199],
    [30, 190],
    [44, 186],
    [56, 170],
    [67, 165],
    [76, 148],
    [88, 139],
    [95, 118],
    [104, 106],
    [107, 86],
    [115, 74],
    [117, 52],
    [125, 38],
    [127, 16],
    [134, 0],
  ];
  b.p(ROCK_D, edge);
  // slabs facing the water catch the light; birch and grass hold on to the ledges between
  b.p(ROCK, [
    [-20, 190],
    [2, 201],
    [20, 199],
    [30, 190],
    [26, 176],
    [8, 182],
    [-6, 170],
    [-20, 174],
  ]);
  b.p(ROCK, [
    [30, 190],
    [44, 186],
    [56, 170],
    [67, 165],
    [60, 150],
    [66, 128],
    [54, 112],
    [46, 134],
    [50, 152],
    [40, 160],
  ]);
  b.p(ROCK_L, [
    [44, 186],
    [56, 170],
    [67, 165],
    [76, 148],
    [70, 134],
    [60, 150],
    [52, 160],
  ]);
  b.p(ROCK, [
    [76, 148],
    [88, 139],
    [95, 118],
    [104, 106],
    [96, 92],
    [98, 70],
    [86, 58],
    [78, 80],
    [84, 102],
    [72, 116],
  ]);
  b.p(ROCK_L, [
    [88, 139],
    [95, 118],
    [104, 106],
    [107, 86],
    [101, 74],
    [94, 94],
    [84, 112],
  ]);
  b.p(ROCK, [
    [-20, 128],
    [4, 134],
    [22, 118],
    [18, 96],
    [28, 74],
    [14, 66],
    [4, 88],
    [-20, 92],
  ]);
  b.p(ROCK, [
    [107, 86],
    [115, 74],
    [117, 52],
    [125, 38],
    [127, 16],
    [118, 10],
    [104, 24],
    [106, 46],
    [98, 58],
  ]);
  b.p(ROCK_L, [
    [115, 74],
    [117, 52],
    [125, 38],
    [127, 16],
    [120, 14],
    [112, 36],
    [110, 60],
  ]);
  b.p(ROCK, [
    [48, 92],
    [64, 98],
    [72, 78],
    [66, 56],
    [74, 36],
    [60, 34],
    [50, 56],
  ]);
  b.p(PINE, [
    [-20, 160],
    [-4, 158],
    [14, 168],
    [28, 164],
    [38, 148],
    [24, 152],
    [6, 144],
    [-20, 146],
  ]);
  b.p(PINE, [
    [44, 120],
    [60, 112],
    [74, 118],
    [84, 104],
    [70, 104],
    [58, 100],
    [46, 104],
  ]);
  b.p(PINE, [
    [-20, 76],
    [0, 74],
    [20, 60],
    [44, 58],
    [64, 46],
    [92, 50],
    [106, 44],
    [100, 30],
    [60, 26],
    [-20, 40],
  ]);
  // a waterfall
  b.p(SNOW, [
    [30, 190],
    [31.4, 189.4],
    [32.6, 168],
    [34.4, 166],
    [35.4, 140],
    [38, 137],
    [39.4, 108],
    [41.4, 104],
    [44, 26],
    [38.6, 26],
    [38, 104],
    [36, 108],
    [35, 138],
    [33, 142],
    [32.4, 166],
    [30.8, 170],
  ]);
  for (let i = 0; i < 17; i++) {
    const x = -16 + i * 7.6 + hash(i, 3) * 4,
      h = 15 + hash(i) * 15;
    pine(b, x, -1, h * 1.25, i % 2 ? PINE : PINE_D);
  }
  // boathouses and a red boat
  const hut = (x: number, w: number, h: number, c: Colour) => {
    b.r(c, x, 0, x + w, h);
    b.p(SLATE, [
      [x - 1.2, h],
      [x + w / 2, h + w * 0.42],
      [x + w + 1.2, h],
    ]);
  };
  hut(70, 15, 9, [190, 62, 46]);
  hut(90, 11, 7.5, PALE);
  hut(105, 9, 6.5, [190, 62, 46]);
  (
    [
      [73, 3],
      [79, 3],
      [93, 2.6],
      [97, 2.6],
      [108, 2.2],
    ] as Point[]
  ).forEach(([x, y], i) => b.L(x, y, 2.4, 3, { on: i % 2 ? 0 : 1 }));
  b.p(
    [206, 60, 44],
    [
      [136, 2.6],
      [139, 0],
      [150, 0],
      [154, 3],
      [148, 2.2],
    ],
  );
};

draw.PL = (b) => {
  // St Mary's, Kraków: the tall tower with its crown, the short one with its dome
  b.p(SLATE, [
    [-9, 50],
    [1, 73],
    [11, 50],
  ]);
  b.r(BRICK_D, -9, 0, 11, 50);
  b.r(BRICK, -27, 0, -8, 79);
  b.r(BRICK, 8, 0, 25, 73);
  b.r(BRICK_D, -12, 0, -8, 79);
  b.r(BRICK_D, 21, 0, 25, 73);
  for (const y of [17, 33, 49, 64]) {
    b.r(PALE, -27.6, y, -7.4, y + 1);
    if (y < 64) b.r(PALE, 7.4, y, 25.6, y + 1);
  }
  b.r(PALE, 7.4, 60, 25.6, 61);
  b.r(BRICK, -25, 79, -10, 99);
  b.r(BRICK_D, -13, 79, -10, 99);
  b.r(SLATE, -26.5, 99, -8.5, 103);
  for (const x of [-25.6, -21.8, -13.2, -9.4])
    pinnacle(b, SLATE, x, 102, 1.1, 16);
  b.p(SLATE, [
    [-23, 103],
    [-19, 119],
    [-17.8, 127],
    [-17.2, 127],
    [-16, 119],
    [-12, 103],
  ]);
  b.p(GOLD, [
    [-20.6, 127],
    [-20, 130.5],
    [-15, 130.5],
    [-14.4, 127],
  ]);
  b.s(SLATE, 1.1, [
    [-17.5, 130],
    [-17.5, 146],
  ]);
  b.e(GOLD, -17.5, 141, 1.2, 1.2);
  b.r(PALE, 7, 73, 26, 75);
  b.p(SLATE, [
    [9, 75],
    [9.4, 79],
    [12, 84],
    [16.5, 87],
    [21, 84],
    [23.6, 79],
    [24, 75],
  ]);
  b.r(SLATE, 13.4, 84, 19.6, 91);
  b.e(SLATE, 16.5, 91, 4, 5);
  b.s(SLATE, 1, [
    [16.5, 95],
    [16.5, 106],
  ]);
  for (const x of [9.4, 23.6]) {
    b.e(SLATE, x, 78, 2, 3);
    b.s(SLATE, 0.7, [
      [x, 80],
      [x, 86],
    ]);
  }
  const w = (x: number, y: number, h: number, on: number) =>
    b.L(x, y, 1.9, h, { arch: 1, on });
  for (const y of [22, 38, 53, 68]) {
    w(-22.6, y, 6, hash(y));
    w(-17.6, y, 6, hash(y, 2));
  }
  for (const y of [22, 38, 50, 64]) {
    w(12, y, 5.4, hash(y, 3));
    w(17, y, 5.4, hash(y, 4));
  }
  for (const x of [-22.6, -18.4, -14.6]) w(x, 84, 10, 1);
  for (const x of [-2.4, 0.1, 2.6])
    b.L(x, 20, 1.9, x > 0 && x < 1 ? 23 : 20, { arch: 1, on: 1 });
  // and the snowy forest road
  b.p(SNOW_D, [
    [-40, 0],
    [-30, 5],
    [0, 3.5],
    [30, 6],
    [62, 4],
    [72, 0],
  ]);
  pine(b, 62, 2, 62, PINE_D, 1);
  pine(b, 34, 2, 44, PINE_D, 1);
  pine(b, 49, 1, 78, PINE, 1);
  pine(b, -33, 1, 47, PINE, 1);
  pine(b, 68, 0, 40, PINE, 1);
  pine(b, 39, 0, 29, PINE, 1);
  pine(b, -24, 0, 25, PINE_D, 1);
  pine(b, 57, 0, 24, PINE_D, 1);
};

draw.DE = (b) => {
  const T = 188;
  // nave between the towers, its gable, and the flèche behind
  spire(b, SLATE, 0, 84, 124, 2.6);
  b.r(SOOT, -13, 0, 13, 66);
  b.p(SOOT, [
    [-13, 62],
    [0, 92],
    [13, 62],
  ]);
  b.s(SOOT_L, 1, [
    [-13, 63],
    [0, 92],
    [13, 63],
  ]);
  for (const x of [-5.2, -1.5, 2.2])
    b.L(x, 38, 3, x < 0 && x > -2 ? 25 : 20, { arch: 1.5, on: 1 });
  b.e(SOOT_L, 0, 76, 2.4, 2.4);
  b.L(-1.2, 75, 2.4, 2.4, { on: 1 });
  b.mirror((m, s) => {
    const c = 24;
    m.r(SOOT, c - 13, 0, c + 13, 84);
    m.r([100, 92, 84], s < 0 ? c - 13 : c + 6, 0, s < 0 ? c - 6 : c + 13, 84);
    // stepped buttresses with their pinnacles
    for (const [x, h] of [
      [c - 12.5, 92],
      [c, 88],
      [c + 12.5, 92],
    ] as Point[]) {
      m.r(SOOT_L, x - 1.7, 0, x + 1.7, h - 30);
      m.r(SOOT_L, x - 1.2, h - 30, x + 1.2, h - 6);
      pinnacle(m, SOOT_L, x, h - 34, 1.9, 13);
      pinnacle(m, SOOT_L, x, h - 8, 1.4, 18);
    }
    for (const y of [30, 58]) m.r(SOOT_L, c - 13.5, y, c + 13.5, y + 1);
    // gables over the windows
    for (const x of [c - 6.2, c + 6.2])
      for (const y of [26, 54])
        m.s(SOOT_L, 0.8, [
          [x - 5, y - 1],
          [x, y + 11],
          [x + 5, y - 1],
        ]);
    m.r(SOOT, c - 9.4, 84, c + 9.4, 118);
    m.r(SOOT_L, c - 10, 102, c + 10, 103);
    for (const x of [c - 9.4, c + 9.4]) pinnacle(m, SOOT_L, x, 84, 1.7, 48);
    for (const x of [c - 4.4, c + 4.4]) pinnacle(m, SOOT_L, x, 110, 1.1, 18);
    spire(m, SOOT, c, 116, T, 8.6, 4.2, 0.9);
    m.s(SOOT_L, 0.6, [
      [c - 7.6, 116],
      [c - 0.3, T - 4],
    ]);
    m.s(SOOT_L, 0.6, [
      [c + 7.6, 116],
      [c + 0.3, T - 4],
    ]);
    m.s(SOOT_L, 0.6, [
      [c, 116],
      [c, T],
    ]);
    for (let y = 126; y < 172; y += 9) {
      const w = 8.6 * (1 - (y - 116) / (T - 116));
      m.s(SOOT_L, 0.6, [
        [c - w, y],
        [c + w, y],
      ]);
    }
    m.r(SOOT_L, c - 2.4, T - 4, c + 2.4, T - 2.4);
    m.r(SOOT_L, c - 0.6, T - 6, c + 0.6, T + 4);
    const o = s > 0 ? 1 : 2;
    for (const x of [c - 6.2, c + 6.2]) {
      m.L(x - 2.1, 8, 4.2, 15, { arch: 1.5, on: 1 });
      m.L(x - 1.9, 36, 3.8, 16, { arch: 1.5, on: hash(x, o) > 0.3 ? 1 : 0 });
      m.L(x - 1.7, 63, 3.4, 14, {
        arch: 1.5,
        on: hash(x, o + 3) > 0.5 ? 1 : 0,
      });
    }
    m.L(c - 2.9, 86, 2.5, 22, { arch: 1.5, on: 1 });
    m.L(c + 0.4, 86, 2.5, 22, { arch: 1.5, on: 1 });
    for (let y = 121; y < 168; y += 9) {
      const w = 8.6 * (1 - (y - 116) / (T - 116));
      m.L(c - w * 0.55, y, w * 0.34, 3.2, { on: hash(y, o) });
      m.L(c + w * 0.2, y, w * 0.34, 3.2, { on: hash(y, o + 5) });
    }
  });
  // three portals
  b.r(SOOT, -11, 0, 11, 24);
  b.p(SOOT_L, [
    [-9, 20],
    [0, 34],
    [9, 20],
  ]);
  b.L(-4.5, 1, 9, 15, { arch: 1.4, on: 1, col: AMBER });
};

draw.IT = (b) => {
  // the Colosseum: the tall outer wall on the left, broken away to the right
  const R = 72,
    curve = (x: number) => Math.sqrt(Math.max(0, 1 - (x / (R * 1.12)) ** 2));
  const H = 50;
  b.p(STONE_D, [
    [-R, 0],
    [-R, 34],
    [-40, 41],
    [0, 43],
    [44, 40],
    [R, 30],
    [R, 0],
  ]);
  for (let i = 0; i < 13; i++) {
    const u = lerp(-0.1, 0.93, i / 12),
      x = R * Math.sin(u * 1.45),
      w = 5.2 * Math.cos(u * 1.3);
    b.L(x - w / 2, 30 * (0.72 + 0.28 * curve(x)), w, 5, {
      arch: 1,
      on: hash(i, 8),
      col: AMBER,
    });
  }
  // the two storeys that go all the way round
  const top2: Point[] = [];
  for (let i = 0; i <= 24; i++) {
    const x = lerp(-R, R, i / 24);
    top2.push([x, 25 * (0.74 + 0.26 * curve(x))]);
  }
  b.p(STONE, [[-R, 0], ...top2, [R, 0]]);
  // the outer wall: four storeys, ending in a buttress that slopes down
  const wall: Point[] = [];
  for (let i = 0; i <= 14; i++) {
    const x = lerp(-R, 6, i / 14);
    wall.push([x, (H + 3) * (0.74 + 0.26 * curve(x))]);
  }
  b.p(PALE, [
    [-R, 0],
    ...wall,
    [9, H - 3],
    [12, 40],
    [17, 37],
    [19, 27],
    [25, 23],
    [27, 0],
  ]);
  const xs: number[] = [];
  for (let i = 0; i < 25; i++)
    xs.push(R * 0.975 * Math.sin(lerp(-1.5, 1.5, (i + 0.5) / 25)));
  xs.forEach((x, i) => {
    const k = 0.74 + 0.26 * curve(x),
      w = Math.max(1.2, 5.6 * Math.cos(lerp(-1.5, 1.5, (i + 0.5) / 25)));
    b.L(x - w / 2, 1.5, w, 6.5 * k, { arch: 1, on: 1, col: AMBER });
    b.L(x - w / 2, 13.6 * k, w, 6 * k, {
      arch: 1,
      on: hash(i, 5) > 0.25 ? 1 : 0,
      col: AMBER,
    });
    if (x < 12)
      b.L(x - w / 2, 26 * k, w, 6 * k, {
        arch: 1,
        on: hash(i, 6) > 0.35 ? 1 : 0,
        col: AMBER,
      });
    if (x < 4 && i % 2)
      b.L(x - w * 0.22, 42 * k, w * 0.44, 3, { on: hash(i, 7), col: AMBER });
  });
  const band = (y: number, to: number, c: Colour) => {
    const a: Point[] = [];
    for (let i = 0; i <= 24; i++) {
      const x = lerp(-R, to, i / 24);
      a.push([x, y * (0.74 + 0.26 * curve(x))]);
    }
    b.s(c, 1, a);
  };
  band(12, R, STONE_D);
  band(24.4, 25, STONE_D);
  band(37.5, 13, STONE_D);
  band(H + 2.6, 6, SNOW_D);
};

draw.US = (b) => {
  const C: Colour = [186, 178, 166],
    Cd: Colour = [132, 128, 122],
    Cl: Colour = [216, 208, 194];
  const tier = (hw: number, y0: number, y1: number) => {
    b.r(C, -hw, y0, hw, y1);
    b.r(Cd, hw * 0.62, y0, hw, y1);
    b.r(Cl, -hw, y1 - 1, hw, y1);
  };
  tier(38, 0, 17);
  tier(30, 17, 42);
  tier(26, 42, 57);
  tier(21, 57, 70);
  tier(17.5, 70, 170);
  tier(15, 170, 187);
  tier(12.5, 187, 201);
  // the centre bays stand proud of the shaft
  b.r(Cl, -8.6, 57, 8.6, 190);
  b.r(C, -7.9, 57, 7.9, 189);
  // crown, mooring mast, antenna
  b.r(C, -9.5, 201, 9.5, 206);
  b.p(Cl, [
    [-7.5, 206],
    [-5.2, 215],
    [-4.6, 229],
    [4.6, 229],
    [5.2, 215],
    [7.5, 206],
  ]);
  b.p(Cd, [
    [2, 206],
    [2, 229],
    [4.6, 229],
    [5.2, 215],
    [7.5, 206],
  ]);
  b.r(C, -5.4, 229, 5.4, 232);
  b.p(Cl, [
    [-4, 232],
    [-3.4, 238],
    [-1.6, 243],
    [1.6, 243],
    [3.4, 238],
    [4, 232],
  ]);
  b.r(Cd, -1.3, 243, 1.3, 258);
  b.r(Cd, -2.1, 250, 2.1, 251);
  b.r(Cd, -0.6, 258, 0.6, 280);
  const strip = (x: number, y0: number, y1: number, p: number) => {
    for (let y = y0; y < y1; y += 3.4)
      b.L(x, y, 1.25, 2, { on: hash(x, y) < p ? 1 : 0 });
  };
  for (const x of [
    -15.6, -13.2, -10.8, -6.6, -4.2, -1.8, 0.6, 3, 5.4, 9.6, 12, 14.4,
  ])
    strip(x, 73, Math.abs(x) > 9 ? 168 : 187, 0.46);
  for (const x of [-11.2, 10]) strip(x, 172, 198, 0.5);
  for (let x = -18.6; x < 19; x += 3.1) strip(x, 59, 68, 0.4);
  for (let x = -28; x < 27; x += 3.1) strip(x, 19, 40, 0.4);
  for (let x = -24; x < 24; x += 3.1) strip(x, 44, 55, 0.4);
  for (let x = -36; x < 36; x += 3.6) {
    b.L(x, 2, 2.3, 4, { on: 1 });
    strip(x, 8.5, 15, 0.5);
  }
  // the floodlit top
  for (let x = -11; x < 11; x += 2.4)
    b.L(x, 192.5, 1.5, 6.5, { on: 1, col: WHITE });
  for (let x = -6; x < 6; x += 2.2) b.L(x, 202, 1.4, 3, { on: 1, col: WHITE });
  for (let y = 208; y < 227; y += 4.2)
    for (const x of [-3.4, -0.9, 1.6]) b.L(x, y, 1.6, 3, { on: 1, col: WHITE });
  b.L(-3.2, 233.5, 6.4, 1.6, { on: 1, col: WHITE });
  b.L(-2.2, 237, 4.4, 1.4, { on: 1, col: WHITE });
  b.beacon(0, 281);
};

draw.CH = (b) => {
  // the Matterhorn across the valley, the lit east face and the shaded north
  const out: Point[] = [
    [-124, 0],
    [-112, 22],
    [-96, 34],
    [-82, 48],
    [-70, 78],
    [-52, 98],
    [-44, 118],
    [-36, 126],
    [-33, 146],
    [-26, 152],
    [-25, 166],
    [-18, 173],
    [-17, 186],
    [-12, 197],
    [-3, 202],
    [4, 200],
    [10, 190],
    [18, 180],
    [22, 160],
    [31, 148],
    [36, 132],
    [46, 122],
    [54, 108],
    [70, 98],
    [80, 84],
    [98, 72],
    [112, 54],
    [130, 40],
    [142, 18],
    [152, 0],
  ];
  b.p(SNOW_D, out);
  b.p(SNOW, [
    [-3, 202],
    [4, 200],
    [10, 190],
    [18, 180],
    [22, 160],
    [31, 148],
    [36, 132],
    [46, 122],
    [54, 108],
    [70, 98],
    [80, 84],
    [98, 72],
    [112, 54],
    [130, 40],
    [142, 18],
    [60, 30],
    [38, 44],
    [22, 34],
    [8, 52],
    [-14, 66],
    [-22, 92],
    [-10, 112],
    [-16, 134],
    [-6, 152],
    [-8, 174],
  ]);
  // bare rock: the ridge between them, and bands across both faces
  b.p(ROCK_D, [
    [-25, 166],
    [-18, 173],
    [-17, 186],
    [-12, 197],
    [-6, 188],
    [-9, 170],
    [-14, 160],
  ]);
  b.p(ROCK_D, [
    [-36, 126],
    [-33, 146],
    [-26, 152],
    [-18, 142],
    [-21, 122],
    [-30, 112],
  ]);
  b.p(ROCK_D, [
    [-70, 78],
    [-52, 98],
    [-44, 118],
    [-34, 106],
    [-36, 84],
    [-54, 62],
    [-82, 48],
  ]);
  const rib = (c: Colour, pts: Point[]) => b.p(c, pts);
  rib(ROCK, [
    [1, 198],
    [5, 188],
    [4, 172],
    [12, 152],
    [10, 146],
    [1, 166],
    [-2, 184],
  ]);
  rib(ROCK, [
    [10, 190],
    [18, 180],
    [22, 160],
    [31, 148],
    [36, 132],
    [30, 134],
    [24, 146],
    [16, 158],
    [14, 176],
  ]);
  rib(ROCK, [
    [8, 138],
    [16, 128],
    [20, 108],
    [32, 88],
    [28, 86],
    [14, 104],
    [10, 122],
    [4, 132],
  ]);
  rib(ROCK, [
    [46, 122],
    [54, 108],
    [70, 98],
    [80, 84],
    [98, 72],
    [112, 54],
    [98, 60],
    [84, 66],
    [74, 82],
    [60, 88],
    [50, 104],
    [38, 118],
  ]);
  rib(ROCK, [
    [34, 112],
    [44, 98],
    [52, 78],
    [66, 62],
    [60, 60],
    [46, 72],
    [40, 90],
    [32, 104],
  ]);
  rib(ROCK, [
    [-8, 124],
    [-2, 110],
    [0, 88],
    [10, 66],
    [4, 66],
    [-8, 84],
    [-8, 106],
    [-12, 118],
  ]);
  b.p(ROCK_D, [
    [-124, 0],
    [-112, 22],
    [-96, 34],
    [-70, 30],
    [-48, 44],
    [-30, 26],
    [0, 30],
    [40, 16],
    [84, 26],
    [120, 14],
    [152, 0],
  ]);
  // the farmhouses
  for (const [x, w] of [
    [-96, 17],
    [-76, 13],
    [92, 16],
    [112, 13],
  ] as Point[]) {
    b.r(PALE, x + 1, 0, x + w - 1, 7);
    b.r(BRICK_D, x + 1, 6, x + w - 1, 10);
    b.p(BRICK, [
      [x - 2, 9],
      [x + w / 2, 16],
      [x + w + 2, 9],
      [x + w + 2, 7.6],
      [x + w / 2, 14],
      [x - 2, 7.6],
    ]);
    b.p(BRICK_D, [
      [x + 1, 9],
      [x + w / 2, 13.5],
      [x + w - 1, 9],
    ]);
    b.L(x + 3.2, 2, 2.2, 2.8, { on: 1 });
    b.L(x + w - 5.4, 2, 2.2, 2.8, { on: hash(x) });
    b.L(x + w / 2 - 1, 7.4, 2, 2.4, { on: hash(x, 2) });
  }
  b.L(-29, 128, 1.6, 1.6, { on: 1 }); // the Hörnli hut
};

draw.TH = (b) => {
  const PR: Colour = [206, 196, 178],
    PRd: Colour = [150, 142, 130],
    PRl: Colour = [232, 222, 202];
  const prang = (x: number, y0: number, h: number, k: number) => {
    // terraces, a niche storey, then the fluted corncob and its trident
    const steps: Point[] = [
      [0, 25],
      [0.1, 23],
      [0.1, 22],
      [0.2, 19.5],
      [0.2, 18.5],
      [0.29, 15.5],
      [0.29, 14.6],
      [0.37, 12],
      [0.37, 11.2],
      [0.44, 9],
      [0.44, 8.4],
      [0.6, 7.2],
      [0.6, 8],
      [0.63, 8],
      [0.63, 5.6],
      [0.74, 5.5],
      [0.84, 4.7],
      [0.9, 3.4],
      [0.935, 1.6],
      [0.945, 0.6],
      [1, 0.35],
    ];
    b.p(PR, [
      ...steps.map(([t, w]): Point => [x - w * k, y0 + t * h]),
      ...steps
        .slice()
        .reverse()
        .map(([t, w]): Point => [x + w * k, y0 + t * h]),
    ]);
    b.p(PRd, [
      [x + 3 * k, y0],
      ...steps
        .filter((s) => s[0] < 0.9)
        .map(([t, w]): Point => [x + w * k, y0 + t * h]),
      [x + 1.4 * k, y0 + 0.9 * h],
    ]);
    for (const t of [0.1, 0.2, 0.29, 0.37, 0.44])
      b.r(
        PRl,
        x - profile(steps)(t - 0.005) * k,
        y0 + t * h - 1.1 * k,
        x + profile(steps)(t - 0.005) * k,
        y0 + t * h,
      );
    if (k > 0.5) {
      for (const t of [0.67, 0.7, 0.735, 0.77, 0.805, 0.84])
        b.r(PRl, x - 5.5 * k, y0 + t * h, x + 5.3 * k, y0 + t * h + 0.7);
      b.s(PRl, 0.6, [
        [x - 2, y0 + 0.955 * h],
        [x - 1.8, y0 + 0.985 * h],
      ]);
      b.s(PRl, 0.6, [
        [x + 2, y0 + 0.955 * h],
        [x + 1.8, y0 + 0.985 * h],
      ]);
      b.s(PRl, 0.6, [
        [x - 2, y0 + 0.955 * h],
        [x + 2, y0 + 0.955 * h],
      ]);
    }
  };
  prang(-45, 0, 62, 0.48);
  prang(45, 0, 62, 0.48);
  prang(-57, 0, 50, 0.36);
  prang(57, 0, 50, 0.36);
  b.r(PRd, -40, 0, 40, 8);
  prang(0, 6, 134, 1.28);
  // the steep stair up the middle, and the side niches
  b.p(PRl, [
    [-4.6, 0],
    [-3.2, 62],
    [3.2, 62],
    [4.6, 0],
  ]);
  for (let y = 3; y < 60; y += 3) b.r(PRd, -3.6, y, 3.6, y + 0.9);
  b.L(-2.4, 69, 4.8, 12, { arch: 1.4, on: 1, col: AMBER });
  for (const [t, w] of [
    [0.045, 25],
    [0.145, 20],
    [0.245, 16.6],
    [0.33, 13],
    [0.405, 10],
  ] as Point[]) {
    const n = Math.floor((w * 1.28) / 3.1);
    for (let i = -n; i <= n; i++)
      if (Math.abs(i * 3.1) > 5)
        b.L(i * 3.1 - 0.8, 6 + t * 134 - 2.6, 1.6, 3.4, {
          on: hash(i, t * 9) > 0.35 ? 1 : 0,
          col: i % 3 ? WARM : AMBER,
        });
  }
  for (const t of [0.655, 0.72, 0.755, 0.79, 0.825])
    for (const x of [-4.2, -1.4, 1.4, 4])
      b.L(x - 0.6, 6 + t * 134 + 0.6, 1.2, 2.4, {
        on: hash(x, t) > 0.45 ? 1 : 0,
      });
  for (const x of [-45, 45]) {
    for (const y of [9, 16, 22])
      for (const o of [-4, 0, 4])
        b.L(x + o - 0.7, y, 1.4, 2, { on: hash(x + o, y) });
    b.L(x - 1, 31, 2, 5, { arch: 1, on: 1, col: AMBER });
  }
};

draw.FR = (b) => {
  const H = 248,
    k = H / 330,
    out = profile(
      (
        [
          [0, 62.5],
          [20, 52],
          [40, 42.5],
          [57, 35.4],
          [80, 27],
          [115, 19],
          [150, 12.6],
          [190, 8.2],
          [230, 5.6],
          [276, 4],
        ] as Point[]
      ).map(([y, w]): Point => [y * k, w * k]),
    );
  const inn = profile(
    (
      [
        [0, 37.5],
        [20, 30.5],
        [40, 24.4],
        [57, 19],
        [80, 12.4],
        [115, 5.6],
        [150, 1.6],
        [168, 0],
      ] as Point[]
    ).map(([y, w]): Point => [y * k, w * k]),
  );
  const lat = (y0: number, y1: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const a = lerp(y0, y1, i / n),
        c = lerp(y0, y1, (i + 1) / n);
      for (const s of [-1, 1]) {
        const A: Point = [s * out(a), a],
          B: Point = [s * inn(a), a],
          C: Point = [s * out(c), c],
          E: Point = [s * inn(c), c];
        b.s(GOLD, 0.75, [A, E]);
        b.s(GOLD, 0.75, [B, C]);
        b.s(GOLD, 0.75, [C, E]);
        const t = hash(i, y0 + s);
        b.L((A[0] + E[0]) / 2 - 0.8, (a + c) / 2 - 0.8, 1.6, 1.6, { on: 1 });
        b.L(A[0] - 0.7, a, 1.4, 1.4, { on: t > 0.4 ? 1 : 0 });
        b.L(B[0] - 0.7, a, 1.4, 1.4, { on: t < 0.5 ? 1 : 0 });
      }
    }
  };
  const leg = (y0: number, y1: number) => {
    for (const s of [-1, 1]) {
      const L: Point[] = [],
        R: Point[] = [];
      for (let i = 0; i <= 12; i++) {
        const y = lerp(y0, y1, i / 12);
        L.push([s * out(y), y]);
        R.unshift([s * inn(y), y]);
      }
      b.p(GOLD_D, [...L, ...R]);
      b.s(GOLD, 1.5, L);
      b.s(GOLD, 1.2, R);
    }
  };
  leg(0, 57 * k);
  leg(57 * k, 115 * k);
  leg(115 * k, 276 * k);
  lat(2, 53 * k, 5);
  lat(62 * k, 112 * k, 5);
  lat(119 * k, 270 * k, 15);
  // the arch under the first platform
  const arc = (r: number) => {
    const a: Point[] = [];
    for (let i = 0; i <= 22; i++) {
      const t = lerp(-1, 1, i / 22);
      a.push([t * 33 * k, (r - 21 * Math.pow(Math.abs(t), 2.3)) * k]);
    }
    return a;
  };
  b.s(GOLD, 1.4, arc(44));
  b.s(GOLD, 0.9, arc(49));
  for (let i = 1; i < 22; i++) b.s(GOLD, 0.5, [arc(44)[i]!, arc(49)[i]!]);
  const deck = (y: number, w: number, h: number) => {
    b.r(GOLD_D, -w * k, y * k, w * k, (y + h) * k);
    b.r(
      GOLD,
      -(w + 1.5) * k,
      (y + h - 1.4) * k,
      (w + 1.5) * k,
      (y + h + 0.4) * k,
    );
    for (let x = -w * k + 1.6; x < w * k - 1.6; x += 3)
      b.L(x, (y + h * 0.28) * k, 1.6, h * 0.34 * k, {
        on: hash(x, y) > 0.2 ? 1 : 0,
      });
  };
  deck(53, 39, 8.5);
  deck(112, 21.5, 7);
  deck(272, 7.6, 5.5);
  b.p(GOLD, [
    [-4 * k, 277 * k],
    [-3.4 * k, 287 * k],
    [-1.6 * k, 294 * k],
    [1.6 * k, 294 * k],
    [3.4 * k, 287 * k],
    [4 * k, 277 * k],
  ]);
  b.r(GOLD, -0.7, 294 * k, 0.7, 320 * k);
  b.r(GOLD, -0.35, 318 * k, 0.35, H);
  b.L(-1.4, 285 * k, 2.8, 2.2, { on: 1, col: WHITE });
  for (const s of [-1, 1])
    b.r(
      STONE_D,
      s > 0 ? 36 * k : -64.5 * k,
      0,
      s > 0 ? 64.5 * k : -36 * k,
      2.6,
    );
};

draw.GB = (b) => {
  // the Beetham as it stands in the header, close up: slab, overhang, blade
  const h = 176,
    hw = 12.5,
    split = h * 0.5;
  b.r(GLASS_D, -hw, 0, hw, split);
  b.r(GLASS, -hw, split, hw + 6, h);
  b.r(GLASS_D, hw + 1, split, hw + 6, h);
  b.r(GLASS_L, -hw, split - 1.2, hw + 6, split + 1.2);
  b.r(GLASS_L, -hw, split, -hw + 0.8, h);
  b.r(GLASS_L, hw + 3.6, h, hw + 5.4, h + 24);
  b.r(GLASS_D, -hw + 3, h, hw - 1, h + 3);
  b.r(GLASS, -hw - 15, 0, -hw, 19);
  b.r(GLASS_L, -hw - 15, 18, -hw, 19);
  for (let y = 5; y < h - 3; y += 3.9) {
    if (Math.abs(y - split) < 3) continue;
    const r = y > split ? hw + 5 : hw - 1;
    for (let x = -hw + 1.8; x < r - 1; x += 2.9)
      b.L(x, y, 1.7, 2.2, {
        on: hash(x, y * 1.3) < (y > split ? 0.5 : 0.56) ? 1 : 0,
        col: hash(y, x) > 0.78 ? COOL : WARM,
      });
  }
  for (let x = -hw - 13.4; x < -hw - 2; x += 3.2)
    for (const y of [2, 7, 12])
      b.L(x, y, 2, 2.8, { on: hash(x, y) > 0.4 ? 1 : 0 });
  b.beacon(hw + 4.5, h + 25);
};

draw.PT = (b) => {
  // Dom Luís I: two decks and the crescent arch, with a metro on the top one
  const Y = 60,
    S = 80,
    up = (x: number) => 55.5 - 41 * Math.pow(Math.abs(x) / S, 2),
    lo = (x: number) => 48.5 - 48.5 * Math.pow(Math.abs(x) / (S - 11), 2.1);
  b.r(STONE_D, -S - 15, 0, -S + 3, 17);
  b.r(STONE_D, S - 3, 0, S + 15, 17);
  b.r(STONE, -S - 16, 16, -S + 4, 18.4);
  b.r(STONE, S - 4, 16, S + 16, 18.4);
  const A: Point[] = [],
    B: Point[] = [];
  for (let i = 0; i <= 30; i++) {
    const x = lerp(-S, S, i / 30);
    A.push([x, up(x)]);
    const z = lerp(-S + 11, S - 11, i / 30);
    B.push([z, lo(z)]);
  }
  for (let i = 0; i < 30; i++) {
    b.s(STEEL, 0.7, [A[i]!, B[i + 1]!]);
    b.s(STEEL, 0.7, [B[i]!, A[i + 1]!]);
    b.s(STEEL, 0.6, [A[i]!, B[i]!]);
  }
  b.s(GLASS_L, 1.7, A);
  b.s(GLASS_L, 1.5, B);
  b.s(STEEL, 1, [A[0]!, B[0]!]);
  b.s(STEEL, 1, [A[30]!, B[30]!]);
  // lower deck, hung from the arch; upper deck, on its piers
  b.r(STEEL, -S - 14, 17, S + 14, 18.6);
  b.r(STEEL, -S - 14, 20.4, S + 14, 21.2);
  for (let x = -S - 14; x < S + 14; x += 4)
    b.s(STEEL, 0.5, [
      [x, 17],
      [x + 4, 21],
    ]);
  for (const x of [-38, -19, 0, 19, 38]) {
    b.s(STEEL, 0.8, [
      [x - 1, 20],
      [x - 1, lo(x)],
    ]);
    b.s(STEEL, 0.8, [
      [x + 1, 20],
      [x + 1, lo(x)],
    ]);
  }
  for (const x of [-S - 6, S + 6]) {
    b.s(STEEL, 1.2, [
      [x - 4, 18],
      [x - 2, Y],
    ]);
    b.s(STEEL, 1.2, [
      [x + 4, 18],
      [x + 2, Y],
    ]);
    for (let y = 20, i = 0; y < Y - 8; y += 8, i++) {
      b.s(STEEL, 0.6, [
        [x - 4, y],
        [x + 4, y + 8],
      ]);
      b.s(STEEL, 0.6, [
        [x + 4, y],
        [x - 4, y + 8],
      ]);
    }
  }
  for (const x of [-48, 48]) {
    b.s(STEEL, 0.9, [
      [x - 1.6, up(x)],
      [x - 1, Y],
    ]);
    b.s(STEEL, 0.9, [
      [x + 1.6, up(x)],
      [x + 1, Y],
    ]);
  }
  const E = S + 24;
  b.r(GLASS_D, -E, Y - 4, E, Y);
  b.r(GLASS_L, -E, Y, E, Y + 1.3);
  b.r(STEEL, -E, Y - 5, E, Y - 4);
  for (let x = -E; x < E; x += 4)
    b.s(STEEL, 0.5, [
      [x, Y - 4],
      [x + 4, Y],
    ]);
  for (let x = -E + 8; x < E; x += 16) {
    b.s(STEEL, 0.6, [
      [x, Y + 1],
      [x, Y + 9],
    ]);
    b.L(x - 0.9, Y + 8.6, 1.8, 1.6, { on: 1 });
  }
  for (let x = -S - 8; x < S + 14; x += 9) b.L(x, 22, 1.5, 1.3, { on: 1 });
  for (let i = 2; i < 29; i += 2)
    b.L(A[i]![0] - 0.6, A[i]![1] - 2.4, 1.3, 1.3, {
      on: hash(i, 1) > 0.65 ? 1 : 0,
    });
  tram(b.at(34, 61.3));
};

draw.SA = (b) => {
  // Kingdom Centre: the opening at the top and the sky bridge across it
  const h = 200,
    hw = profile([
      [0, 24],
      [60, 23.4],
      [130, 21],
      [200, 16.5],
    ]);
  const L: Point[] = [],
    R: Point[] = [];
  for (let i = 0; i <= 20; i++) {
    const y = (h * i) / 20;
    L.push([-hw(y), y]);
    R.unshift([hw(y), y]);
  }
  const hole: Point[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = lerp(-1, 1, i / 24);
    hole.push([t * 13.2, 136 + 56 * Math.pow(Math.abs(t), 2.25)]);
  }
  b.p2(GLASS_D, [...L, ...R], hole);
  b.p(GLASS, [...L, [-hw(192) + 2, 192], [-20, 100], [-19, 0]]);
  b.s(GLASS_L, 1.5, [...hole, hole[0]!]);
  b.r(GLASS, -31, 0, 31, 14);
  b.r(GLASS_L, -31, 13, 31, 14.2);
  for (let y = 18; y < 126; y += 4.2) {
    const w = hw(y) - 3;
    for (let x = -w; x < w - 1; x += 3.3)
      b.L(x, y, 2.2, 1.7, {
        on: hash(x * 0.37 + 1, y) < (hash(y, 9) > 0.72 ? 0.95 : 0.22) ? 1 : 0,
        col: hash(y) > 0.6 ? COOL : WARM,
      });
  }
  for (let i = 0; i <= 24; i++)
    b.L(hole[i]![0] - 0.8, hole[i]![1] - 0.8, 1.6, 1.6, { on: 1, col: COOL });
  for (let x = -11.5; x < 11; x += 2.6)
    b.L(x, 190.6, 1.6, 1.7, { on: 1, col: WHITE });
  for (let x = -29; x < 29; x += 3.4)
    for (const y of [2.5, 7.5])
      b.L(x, y, 2.2, 2.8, { on: hash(x, y) > 0.45 ? 1 : 0 });
};

draw.AE = (b) => {
  // the Marina's towers, twist and all, then the Burj in front
  const tw: Point[] = [];
  const tw2: Point[] = [];
  for (let i = 0; i <= 22; i++) {
    const y = (126 * i) / 22,
      a = (i / 22) * 1.57;
    const w = 9.4 * Math.abs(Math.cos(a)) + 7.4 * Math.abs(Math.sin(a));
    tw.push([52 - w, y]);
    tw2.unshift([52 + w, y]);
  }
  b.p(GLASS_D, [...tw, ...tw2]);
  b.p(
    GLASS,
    (() => {
      const l: Point[] = [],
        r: Point[] = [];
      for (let i = 0; i <= 22; i++) {
        const y = (126 * i) / 22,
          t = i / 22;
        l.push([52 + lerp(-9, 5, t), y]);
        r.unshift([52 + lerp(2, 8, t), y]);
      }
      return [...l, ...r];
    })(),
  );
  b.r(GLASS_D, 63, 0, 79, 92);
  b.r(GLASS, 63, 0, 68, 92);
  b.r(GLASS_D, 66, 92, 76, 99);
  b.s(GLASS_D, 1, [
    [71, 99],
    [71, 112],
  ]);
  for (let y = 4; y < 122; y += 4)
    for (let i = 0; i < 5; i++)
      b.L(52 - 6.4 + i * 3 + Math.sin((y / 126) * 3) * 0.9, y, 1.6, 1.8, {
        on: hash(i + 40, y) < 0.42 ? 1 : 0,
        col: hash(y, i) > 0.6 ? COOL : WARM,
      });
  for (let y = 4; y < 90; y += 4)
    for (let x = 65; x < 77; x += 3)
      b.L(x, y, 1.7, 2, { on: hash(x, y) < 0.45 ? 1 : 0 });
  // three wings stepping back in a spiral, each step a rounded tube
  const tubes: Triple[] = [
    [-31, 3.6, 22],
    [31, 3.6, 36],
    [-26, 3.6, 54],
    [26, 3.6, 72],
    [-21, 3.6, 94],
    [21, 3.6, 112],
    [-16, 3.6, 134],
    [16, 3.6, 152],
    [-11, 3.6, 176],
    [11, 3.6, 196],
    [-6, 3.8, 218],
    [6, 3.6, 236],
    [0, 4.6, 262],
  ];
  tubes.forEach(([x, w, h], i) => {
    b.r(i % 2 ? GLASS_D : GLASS, x - w, 0, x + w, h);
    b.e(i % 2 ? GLASS_D : GLASS, x, h, w, 2.4);
    b.r(GLASS_L, x - w, 0, x - w + 0.9, h);
    b.r(GLASS_D, x + w * 0.45, 0, x + w, h);
  });
  b.r(GLASS_L, -2.6, 262, 2.6, 284);
  b.r(GLASS_D, 0.8, 262, 2.6, 284);
  b.p(GLASS_L, [
    [-1.5, 284],
    [-0.9, 306],
    [-0.4, 336],
    [0.4, 336],
    [0.9, 306],
    [1.5, 284],
  ]);
  for (const y of [60, 118, 176, 226]) {
    const w = y < 70 ? 25 : y < 120 ? 19 : y < 180 ? 11 : 5;
    b.r([44, 54, 68], -w, y, w, y + 2.6);
  }
  tubes.forEach(([x, , h]) => {
    for (let y = 4; y < h - 1; y += 4.1)
      for (const o of [-1.9, 0.9])
        b.L(x + o, y, 1.3, 2.4, {
          on: hash(x + o, y) < 0.4 ? 1 : 0,
          col: hash(y, x) > 0.7 ? COOL : WARM,
        });
  });
  for (let y = 265; y < 283; y += 4) b.L(-0.9, y, 1.8, 2, { on: 1, col: COOL });
  b.beacon(0, 337);
  b.beacon(71, 113);
};

draw.ES = (b) => {
  const S1: Colour = [190, 160, 124],
    S2: Colour = [150, 126, 98],
    S3: Colour = [216, 188, 150];
  const tower = (
    x: number,
    h: number,
    w: number,
    c: Colour,
    d: Colour,
    seed: number,
  ) => {
    const L: Point[] = [],
      R: Point[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16,
        ww = w * Math.pow(1 - t, 0.62) * (1 - 0.06 * t) + 0.7;
      L.push([x - ww, h * t]);
      R.unshift([x + ww, h * t]);
    }
    b.p(c, [...L, ...R]);
    b.p(d, [[x + w * 0.35, 0], ...R.slice().reverse(), [x + 0.3, h]]);
    for (let y = h * 0.34, i = 0; y < h * 0.9; y += 5.2, i++) {
      const ww = w * Math.pow(1 - y / h, 0.62);
      for (const o of w > 9 ? [-0.62, -0.2, 0.22, 0.6] : [-0.5, 0, 0.5])
        b.L(x + o * ww - 0.65, y, 1.3, 3, {
          on: hash(x + o, y + seed) > 0.48 ? 1 : 0,
        });
    }
  };
  const finial = (x: number, h: number) => {
    b.s(S3, 1, [
      [x, h - 2],
      [x, h + 5],
    ]);
    b.e(GOLD, x, h + 5, 1.9, 1.9);
    b.e(PALE, x, h + 8, 1.1, 1.4);
  };
  // nave to the left, the two evangelists and Mary's tower behind
  b.r(S2, -62, 0, -28, 46);
  for (let i = 0; i < 5; i++) {
    b.p(S1, [
      [-62 + i * 7, 46],
      [-58.5 + i * 7, 60],
      [-55 + i * 7, 46],
    ]);
    b.L(-59.8 + i * 7, 14, 2.6, 9, { arch: 1, on: hash(i) > 0.3 ? 1 : 0 });
    b.L(-59.8 + i * 7, 31, 2.6, 8, { arch: 1, on: hash(i, 2) > 0.4 ? 1 : 0 });
  }
  tower(-15, 148, 9, S2, STONE_D, 1);
  tower(17, 146, 9, S2, STONE_D, 2);
  finial(-15, 148);
  finial(17, 146);
  // the tower of Jesus and its four-armed cross
  tower(1, 178, 14, S1, S2, 3);
  b.r(S3, -1.2, 176, 3.2, 200);
  b.r(S3, -6.5, 187, 8.5, 191.6);
  b.r(S3, -6.8, 186.2, -4.6, 192.4);
  b.r(S3, 6.6, 186.2, 8.8, 192.4);
  for (const [x, y] of [
    [0.2, 195],
    [0.2, 188.4],
    [-4.4, 188.4],
    [4.6, 188.4],
    [0.2, 181],
  ] as Point[])
    b.L(x, y, 1.8, 1.8, { on: 1, col: WHITE });
  // the four bell towers of the Nativity façade
  tower(-28, 108, 8.4, S1, S2, 4);
  tower(30, 108, 8.4, S1, S2, 5);
  tower(-10.5, 120, 8.6, S3, S1, 6);
  tower(12.5, 120, 8.6, S3, S1, 7);
  finial(-28, 107);
  finial(30, 107);
  finial(-10.5, 119);
  finial(12.5, 119);
  // the three porches
  b.p(S2, [
    [-37, 0],
    [-35, 30],
    [-27, 46],
    [-19, 34],
    [-9, 48],
    [1, 72],
    [11, 48],
    [21, 34],
    [29, 46],
    [37, 30],
    [39, 0],
  ]);
  b.s(S3, 1, [
    [-35, 30],
    [-27, 46],
    [-19, 34],
    [-9, 48],
    [1, 72],
    [11, 48],
    [21, 34],
    [29, 46],
    [37, 30],
  ]);
  b.L(-5.5, 1, 13, 26, { arch: 2, on: 1, col: AMBER });
  b.L(-31, 1, 8, 15, { arch: 2, on: 1, col: AMBER });
  b.L(25, 1, 8, 15, { arch: 2, on: 1, col: AMBER });
  b.r(S2, 0.4, 0, 1.6, 26);
  b.L(-0.4, 48, 2.8, 2.8, { on: 1 });
};

draw.BE = (b) => {
  const G: Colour = [212, 202, 184],
    Gd: Colour = [160, 150, 136],
    Gl: Colour = [236, 226, 206];
  const x0 = -50,
    x1 = 44,
    t = 8;
  b.p(SLATE, [
    [x0 + 2, 45],
    [x0 + 7, 68],
    [x1 - 5, 68],
    [x1 - 1, 45],
  ]);
  b.r(Gd, x0 + 6, 67.4, x1 - 4, 68.8);
  for (let x = x0 + 9; x < x1 - 6; x += 6.2)
    for (const y of [49, 57]) {
      if (Math.abs(x - t) < 12) continue;
      b.p(Gd, [
        [x - 1.7, y],
        [x - 1.7, y + 3],
        [x, y + 6],
        [x + 1.7, y + 3],
        [x + 1.7, y],
      ]);
      b.L(x - 0.7, y + 0.6, 1.4, 2.4, { on: hash(x, y) > 0.6 ? 1 : 0 });
    }
  b.r(G, x0, 0, x1, 45);
  b.r(Gd, x1 - 4, 0, x1, 45);
  b.r(Gl, x0, 45, x1, 46.6);
  for (let x = x0 + 1; x < x1; x += 3) b.r(Gl, x, 46.6, x + 1.5, 48.4);
  b.r(Gl, x0, 15, x1, 16);
  b.r(Gl, x0, 30, x1, 31);
  for (let x = x0 + 5; x < x1 - 5; x += 6.2) {
    if (Math.abs(x + 1.6 - t) < 9) continue;
    b.L(x - 0.2, 0, 4.2, 9, { arch: 1.2, on: 1, col: AMBER });
    b.L(x + 0.4, 18.5, 2.8, 7.6, { arch: 1, on: hash(x, 1) > 0.4 ? 1 : 0 });
    b.L(x + 0.4, 33, 2.8, 7, { arch: 1, on: hash(x, 2) > 0.5 ? 1 : 0 });
  }
  for (const x of [x0, x1]) {
    b.r(Gl, x - 2.8, 0, x + 2.8, 58);
    b.r(Gd, x + 1, 0, x + 2.8, 58);
    b.r(Gl, x - 3.5, 57, x + 3.5, 59);
    spire(b, Gd, x, 59, 80, 2.8);
    b.L(x - 0.9, 49, 1.8, 6, { arch: 1, on: 1 });
  }
  // the tower, a little off centre as it is, and St Michael on top
  b.r(G, t - 9, 0, t + 9, 88);
  b.r(Gd, t + 4.5, 0, t + 9, 88);
  for (const y of [15, 30, 46, 66, 87]) b.r(Gl, t - 9.6, y, t + 9.6, y + 1.2);
  b.L(t - 3.4, 0, 6.8, 11, { arch: 1.4, on: 1, col: AMBER });
  for (const y of [19, 34, 51, 71])
    for (const x of [t - 6, t - 1.4, t + 3.2])
      b.L(x, y, 2.6, y > 50 ? 11 : 7, {
        arch: 1.2,
        on: hash(x, y) > 0.35 ? 1 : 0,
      });
  for (const x of [t - 9, t + 9]) {
    b.r(Gl, x - 1.7, 84, x + 1.7, 102);
    spire(b, Gl, x, 102, 116, 2, 3);
  }
  b.r(G, t - 6.4, 88, t + 6.4, 112);
  b.r(Gd, t + 3, 88, t + 6.4, 112);
  b.r(Gl, t - 7, 111, t + 7, 112.4);
  for (const x of [t - 4, t + 1.2]) b.L(x, 91.5, 2.9, 14, { arch: 1.4, on: 1 });
  for (const x of [t - 6, t + 6]) pinnacle(b, Gl, x, 110, 0.9, 13);
  b.r(G, t - 4.8, 112, t + 4.8, 130);
  b.r(Gd, t + 2, 112, t + 4.8, 130);
  b.r(Gl, t - 5.4, 129, t + 5.4, 130.3);
  for (const x of [t - 3.2, t + 1])
    b.L(x, 114.5, 2.2, 11, { arch: 1.4, on: 1 });
  for (const x of [t - 4.6, t + 4.6]) pinnacle(b, Gl, x, 129, 0.8, 11);
  spire(b, G, t, 130, 166, 4.4, 3.6);
  for (const y of [134, 141, 148, 154]) b.L(t - 0.8, y, 1.6, 3, { on: 1 });
  b.e(GOLD, t, 168, 1.1, 2.6);
  b.s(GOLD, 0.9, [
    [t - 2.6, 169],
    [t + 2.2, 171.6],
  ]);
};

draw.CZ = (b, planned) => {
  const V: Colour = [150, 134, 116],
    Vd: Colour = [108, 98, 88],
    Vl: Colour = [186, 168, 146],
    RED: Colour = [176, 90, 62];
  const hill = 16;
  // St Vitus behind the castle: the west spires done, the great tower not yet
  for (const x of [-46, -27]) {
    b.r(V, x - 7, hill, x + 7, 92);
    b.r(Vd, x + 3, hill, x + 7, 92);
    for (const o of [-7, 7]) pinnacle(b, Vl, x + o, 84, 1.2, 20);
    spire(b, Vd, x, 92, 136, 5.6);
    b.s(Vl, 0.8, [
      [x, 134],
      [x, 141],
    ]);
    b.L(x - 3.6, 66, 2.6, 17, { arch: 1.4, on: 1 });
    b.L(x + 0.6, 66, 2.6, 17, { arch: 1.4, on: x < -30 ? 0 : 1 });
    b.r(Vl, x - 7.4, 60, x + 7.4, 61.2);
  }
  b.r(V, -40, hill, -33, 70);
  b.p(Vl, [
    [-40, 69],
    [-36.5, 80],
    [-33, 69],
  ]);
  b.L(-38.4, 60, 3.8, 3.8, { on: 1 });
  b.r(V, -20, hill, 64, 62);
  b.p(SLATE, [
    [-20, 62],
    [-19, 80],
    [52, 80],
    [64, 62],
  ]);
  for (let x = -17; x < 60; x += 8) {
    pinnacle(b, Vl, x, 56, 1, 17);
    b.L(x + 2.6, 42, 3, 13, {
      arch: 1.4,
      on: hash(x) > 0.55 ? 1 : 0,
      later: true,
    });
  }
  // the tower: finished as far as the gallery
  b.r(V, 4, hill, 28, 95);
  b.r(Vd, 20, hill, 28, 95);
  b.r(Vl, 3, 94, 29, 96.4);
  b.r(Vl, 3.4, 68, 28.6, 69.2);
  for (const x of [4, 28]) pinnacle(b, Vl, x, 70, 1.5, 22);
  b.L(9, 73, 5, 14, { arch: 1.4, on: 1, later: true });
  b.L(17.4, 73, 5, 14, { arch: 1.4, on: 0, later: true });
  b.L(12, 48, 8, 13, { arch: 1.4, on: 0, later: true });
  if (planned) {
    // scaffolding round what comes next
    for (let x = 1; x <= 31; x += 6)
      b.s(CRANE, 0.45, [
        [x, 62],
        [x, 112],
      ]);
    for (let y = 64; y <= 112; y += 8)
      b.s(CRANE, 0.45, [
        [1, y],
        [31, y],
      ]);
    for (let i = 0; i < 5; i++)
      b.s(CRANE, 0.35, [
        [1 + i * 6, 96],
        [7 + i * 6, 104],
      ]);
    crane(b, 76, 206, 84, 24);
    b.s(CRANE, 0.5, [
      [16, 207],
      [16, 187],
    ]);
    cap(b.at(16, 133));
    b.s(CRANE, 0.45, [
      [6, 135],
      [16, 187],
      [26, 135],
    ]);
  } else cap(b.at(16, 96.4));
  // the long palace front, and the red roofs under it
  b.p(Vd, [
    [-82, 0],
    [-76, 10],
    [-60, hill],
    [66, hill],
    [84, 9],
    [92, 0],
  ]);
  b.r(PALE, -72, 12, 70, 34);
  b.r(STONE_D, -72, 33, 70, 34.4);
  b.p(RED, [
    [-73, 34],
    [-69, 41],
    [67, 41],
    [71, 34],
  ]);
  b.r(PALE, 40, 12, 56, 40);
  b.p(RED, [
    [39, 40],
    [48, 49],
    [57, 40],
  ]);
  for (let x = -69; x < 67; x += 5.2)
    for (const y of [16, 23.5])
      b.L(x, y, 2.3, 3.8, {
        on: x < 12 && hash(x, y) > 0.42 ? 1 : 0,
        later: x > 12,
      });
  for (const [x, w, h] of [
    [-80, 20, 12],
    [-57, 17, 9],
    [-36, 22, 13],
    [-11, 18, 10],
    [10, 24, 13],
    [37, 18, 9],
    [58, 24, 12],
  ] as Triple[]) {
    b.r(STONE, x, 0, x + w, h - 4);
    b.p(RED, [
      [x - 1, h - 4],
      [x + 3, h + 2],
      [x + w - 3, h + 2],
      [x + w + 1, h - 4],
    ]);
    for (let u = x + 3; u < x + w - 3; u += 4.6)
      b.L(u, 2, 2, 3, {
        on: u < 20 && hash(u, 4) > 0.5 ? 1 : 0,
        later: u > 20,
      });
  }
};

draw.CN = (b, planned) => {
  const H1: Colour = [84, 102, 80],
    H2: Colour = [60, 74, 64],
    W: Colour = [206, 184, 152],
    Wd: Colour = [134, 116, 96];
  b.p(H2, [
    [-112, 0],
    [-96, 18],
    [-74, 34],
    [-52, 62],
    [-34, 78],
    [-12, 74],
    [8, 88],
    [30, 106],
    [50, 96],
    [70, 74],
    [92, 50],
    [112, 22],
    [124, 0],
  ]);
  b.p(H1, [
    [-112, 0],
    [-90, 14],
    [-66, 26],
    [-44, 22],
    [-20, 46],
    [4, 40],
    [30, 62],
    [52, 46],
    [78, 34],
    [104, 14],
    [124, 0],
  ]);
  // the wall, widening as it comes down towards you; a stretch is missing
  const run = (top: Point[], w0: number, w1: number, part: number) => {
    const A = top.map(([x, y], i): Point => [
      x,
      y + lerp(w0, w1, i / (top.length - 1)),
    ]);
    b.p(W, [...A, ...top.slice().reverse()]);
    b.p(Wd, [
      ...top,
      ...top
        .slice()
        .reverse()
        .map(([x, y], i): Point => [
          x,
          y + lerp(w0, w1, 1 - i / (top.length - 1)) * 0.34,
        ]),
    ]);
    for (let i = 0; i < A.length - 1; i++) {
      const [xa, ya] = A[i]!,
        [xb, yb] = A[i + 1]!,
        len = Math.hypot(xb - xa, yb - ya),
        n = Math.max(1, Math.round(len / 3.6)),
        w = lerp(w0, w1, i / (A.length - 1));
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n,
          x = lerp(xa, xb, t),
          y = lerp(ya, yb, t);
        b.r(W, x - 0.95, y - 0.5, x + 0.95, y + w * 0.22 + 0.8);
        if (j % 2 === 0)
          b.L(x - 0.7, y - w * 0.42, 1.4, 1.5, { on: part, later: !part });
      }
    }
  };
  const tower = (x: number, y: number, w: number, h: number, done: number) => {
    b.p(W, [
      [x - w / 2 - 0.8, y],
      [x - w / 2, y + h],
      [x + w / 2, y + h],
      [x + w / 2 + 0.8, y],
    ]);
    b.p(Wd, [
      [x + w * 0.2, y],
      [x + w * 0.2, y + h],
      [x + w / 2, y + h],
      [x + w / 2 + 0.8, y],
    ]);
    b.r(W, x - w / 2 - 1, y + h - 1, x + w / 2 + 1, y + h);
    for (let u = x - w / 2 - 0.6; u < x + w / 2 - 0.4; u += w / 4.3)
      b.r(W, u, y + h, u + w / 8, y + h + w * 0.12);
    for (let i = 0; i < 3; i++)
      b.L(x - w * 0.36 + i * w * 0.27, y + h * 0.46, w * 0.15, h * 0.24, {
        arch: 1,
        on: done,
        later: !done,
        col: AMBER,
      });
  };
  run(
    [
      [-40, 70],
      [-32, 74],
      [-14, 70],
      [6, 84],
      [20, 97],
    ],
    5.5,
    6.5,
    1,
  );
  run(
    [
      [34, 99],
      [48, 92],
      [60, 80],
      [72, 64],
    ],
    6.5,
    8,
    1,
  );
  tower(-42, 66, 15, 21, 1);
  tower(27, 96, 18, 24, 1);
  run(
    [
      [72, 63],
      [60, 50],
      [38, 44],
      [22, 34],
    ],
    8,
    11,
    1,
  );
  tower(75, 54, 21, 27, 1);
  // here the builders are still at it
  run(
    [
      [-22, 24],
      [-42, 16],
      [-66, 10],
      [-92, 2],
    ],
    12,
    16,
    0,
  );
  b.p(Wd, [
    [22, 34],
    [22, 45],
    [18, 45],
    [18, 41],
    [14, 41],
    [14, 37],
    [9, 37],
    [9, 31],
  ]);
  b.p(W, [
    [-42, 12],
    [-42, 38],
    [-38, 38],
    [-38, 43],
    [-28, 43],
    [-28, 35],
    [-18, 35],
    [-18, 12],
  ]);
  b.p(Wd, [
    [-24, 12],
    [-24, 35],
    [-18, 35],
    [-18, 12],
  ]);
  for (let i = 0; i < 2; i++)
    b.L(-38 + i * 8, 22, 4, 8, { arch: 1, on: 0, later: true, col: AMBER });
  if (planned) {
    for (let x = -46; x <= -12; x += 6.8)
      b.s(CRANE, 0.45, [
        [x, 6],
        [x, 56],
      ]);
    for (let y = 14; y <= 56; y += 8.4)
      b.s(CRANE, 0.45, [
        [-46, y],
        [-12, y],
      ]);
    for (let i = 0; i < 5; i++)
      b.s(CRANE, 0.35, [
        [-46 + i * 6.8, 47.6],
        [-39.2 + i * 6.8, 56],
      ]);
    crane(b, -62, 150, 22, 92);
    b.s(CRANE, 0.5, [
      [0, 151],
      [0, 80],
    ]);
    b.s(CRANE, 0.45, [
      [-8, 68],
      [0, 80],
      [8, 68],
    ]);
    block(b.at(0, 58));
  } else
    b.p(W, [
      [-18, 12],
      [-18, 35],
      [22, 45],
      [22, 34],
    ]);
};

// what the cranes are holding, standing on y = 0
const cap = (b: Pen) => {
  const c = 0,
    y = 0;
  b.p(COPPER, [
    [c - 11, y],
    [c - 10, y + 3],
    [c - 8.4, y + 9],
    [c - 4.4, y + 13],
    [c - 4, y + 19],
    [c - 5.4, y + 22],
    [c - 4.4, y + 26],
    [c - 1.8, y + 29],
    [c - 1.5, y + 34],
    [c, y + 46],
    [c + 1.5, y + 34],
    [c + 1.8, y + 29],
    [c + 4.4, y + 26],
    [c + 5.4, y + 22],
    [c + 4, y + 19],
    [c + 4.4, y + 13],
    [c + 8.4, y + 9],
    [c + 10, y + 3],
    [c + 11, y],
  ]);
  b.r([70, 116, 104], c - 11.6, y, c + 11.6, y + 1.6);
};
const block = (b: Pen) => {
  b.r(W0, -9, 0, 9, 9);
  for (const u of [-9, -3.6, 1.8, 6.4]) b.r(W0, u, 9, u + 2.6, 12);
  b.r(W1, -9, 0, 9, 2.6);
};
// a yellow metro, as they run over the top deck
const tram = (b: Pen) => {
  const T: Colour = [255, 207, 54],
    K: Colour = [40, 44, 52];
  for (const x of [-19, 0.6]) {
    b.r(T, x, 1, x + 18.4, 7.4);
    b.r(K, x + 1, 3.4, x + 17.4, 6.2);
    b.r(K, x + 2, 0, x + 6, 1.2);
    b.r(K, x + 12, 0, x + 16, 1.2);
    for (let u = x + 1.6; u < x + 17; u += 3) b.L(u, 3.7, 2.1, 2.2, { on: 1 });
  }
  b.r(K, -0.8, 1.6, 0.8, 6.8);
  b.s(STEEL, 0.5, [
    [-9, 7.4],
    [-7, 10],
    [-9, 12],
  ]);
};

draw.CY = (b) => {
  // Aphrodite's Rock off the beach, the hut and the prickly pears in front
  const A: Colour = [206, 190, 160],
    Ad: Colour = [140, 126, 106],
    Al: Colour = [232, 216, 186];
  b.p(Ad, [
    [-46, 0],
    [-47, 16],
    [-43, 29],
    [-34, 33],
    [-30, 38],
    [-17, 36],
    [-4, 40],
    [9, 37],
    [14, 28],
    [12, 20],
    [17, 8],
    [18, 0],
  ]);
  b.p(A, [
    [-46, 0],
    [-47, 16],
    [-43, 29],
    [-34, 33],
    [-30, 38],
    [-17, 36],
    [-20, 24],
    [-14, 14],
    [-18, 0],
  ]);
  b.p(Al, [
    [-43, 29],
    [-34, 33],
    [-30, 38],
    [-17, 36],
    [-4, 40],
    [9, 37],
    [4, 33],
    [-10, 33],
    [-24, 31],
    [-34, 27],
  ]);
  b.p(Ad, [
    [24, 0],
    [23, 11],
    [27, 24],
    [34, 27],
    [40, 21],
    [42, 10],
    [45, 0],
  ]);
  b.p(A, [
    [24, 0],
    [23, 11],
    [27, 24],
    [34, 27],
    [32, 14],
    [34, 0],
  ]);
  b.p(Ad, [
    [19, 0],
    [20, 6],
    [24, 7],
    [26, 0],
  ]);
  b.p(STONE_D, [
    [-92, 0],
    [-84, 5],
    [-60, 6],
    [-30, 3.5],
    [0, 2],
    [50, 0],
  ]);
  b.p(SLATE, [
    [-78, 17],
    [-73, 23],
    [-52, 23],
    [-48, 17],
  ]);
  b.r(PALE, -76, 5, -50, 17);
  b.r(STONE_D, -56, 5, -50, 17);
  for (let y = 8; y < 17; y += 3) b.r(STONE_D, -76, y, -50, y + 0.4);
  b.L(-72, 9, 4.4, 4.6, { on: 1 });
  b.L(-64, 9, 4.4, 4.6, { on: 1 });
  const pad = (
    x: number,
    y: number,
    w: number,
    h: number,
    a: number,
    c: Colour,
  ) => b.e(c, x, y, w, h, a);
  const P: Colour = [92, 128, 84],
    Q: Colour = [62, 94, 66];
  (
    [
      [-97, 6, 5, 8, 0.2, Q],
      [-91, 5, 5, 7.5, -0.4, P],
      [-101, 17, 4.4, 7, 0.35, P],
      [-92, 17, 4.6, 7.4, -0.15, Q],
      [-85, 13, 4, 6.4, -0.7, P],
      [-105, 27, 3.4, 5.4, 0.5, Q],
      [-96.6, 28.5, 3.8, 6, 0.1, P],
      [-87.6, 27, 3.4, 5.6, -0.5, P],
      [-82, 21, 3, 5, -0.9, Q],
      [-99, 38, 2.6, 4.2, 0.3, Q],
    ] as Parameters<typeof pad>[]
  ).forEach((a) => pad(...a));
  for (const [x, y] of [
    [-107, 32.6],
    [-104.4, 33],
    [-98, 34.8],
    [-95, 34.8],
    [-85, 32.4],
    [-78.6, 24],
    [-100, 42.4],
  ] as Point[])
    b.e([214, 84, 62], x, y, 1, 1.5);
};

type Landmark = {
  left: number;
  right: number;
  height: number;
  planned?: number;
  draw: Draw;
};

/** How far each one reaches. A planned trip can stand taller, under its crane. */
export const landmarks: Partial<Record<string, Landmark>> = {
  AE: { left: -35, right: 79, height: 338, draw: draw.AE! },
  BE: { left: -54, right: 48, height: 172, draw: draw.BE! },
  CH: { left: -124, right: 152, height: 203, draw: draw.CH! },
  CN: { left: -112, right: 124, height: 124, planned: 170, draw: draw.CN! },
  CY: { left: -108, right: 45, height: 46, draw: draw.CY! },
  CZ: { left: -84, right: 102, height: 144, planned: 226, draw: draw.CZ! },
  DE: { left: -39, right: 39, height: 193, draw: draw.DE! },
  ES: { left: -63, right: 40, height: 201, draw: draw.ES! },
  FR: { left: -49, right: 49, height: 249, draw: draw.FR! },
  GB: { left: -28, right: 19, height: 203, draw: draw.GB! },
  IT: { left: -73, right: 73, height: 54, draw: draw.IT! },
  NO: { left: -72, right: 155, height: 203, draw: draw.NO! },
  PL: { left: -42, right: 78, height: 147, draw: draw.PL! },
  PT: { left: -105, right: 105, height: 72, draw: draw.PT! },
  SA: { left: -32, right: 32, height: 201, draw: draw.SA! },
  TH: { left: -66, right: 66, height: 141, draw: draw.TH! },
  US: { left: -39, right: 39, height: 283, draw: draw.US! },
};
