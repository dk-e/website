const glyphs = {
  A: "0e11111f111111",
  B: "1e11111e11111e",
  C: "0f10101010100f",
  D: "1e11111111111e",
  E: "1f10101e10101f",
  F: "1f10101e101010",
  G: "0f10101711110f",
  H: "1111111f111111",
  I: "0e04040404040e",
  J: "0702020212120c",
  K: "11121418141211",
  L: "1010101010101f",
  M: "111b1515111111",
  N: "11191513111111",
  O: "0e11111111110e",
  P: "1e11111e101010",
  Q: "0e11111115120d",
  R: "1e11111e141211",
  S: "0f10100e01011e",
  T: "1f040404040404",
  U: "1111111111110e",
  V: "11111111110a04",
  W: "11111115151b11",
  X: "11110a040a1111",
  Y: "11110a04040404",
  Z: "1f01020408101f",
  0: "0e11131519110e",
  1: "040c040404040e",
  2: "0e11010204081f",
  3: "1e01010e01011e",
  4: "02060a121f0202",
  5: "1f10101e01011e",
  6: "0e10101e11110e",
  7: "1f010204080808",
  8: "0e11110e11110e",
  9: "0e11110f01010e",
  ".": "00000000000c0c",
  ",": "00000000040408",
  "!": "04040404040004",
  "?": "0e110102040004",
  "-": "0000001f000000",
  ":": "00040400040400",
  "/": "01010204081010",
  "+": "0004041f040400",
  ">": "00100804081000",
  "<": "00010204020100",
  "'": "04040800000000",
};
export function artwork() {
  const data = new Uint16Array(32768),
    symbols = {};
  let cursor = 256,
    w,
    h,
    p;
  function start(width, height, color = 0) {
    w = width;
    h = height;
    p = new Uint16Array((w * h) / 16);
    if (color) p.fill(65535);
  }
  function save(key) {
    if (cursor < 16384 && cursor + p.length > 16384) cursor = 20384;
    if (cursor < 24582 && cursor + p.length > 24576) cursor = 24582;
    symbols[key] = cursor;
    data.set(p, cursor);
    cursor += p.length;
  }
  function dot(x, y, c = 1) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const i = (x + y * w) >> 4,
      mask = 1 << (x % 16);
    if (c) p[i] |= mask;
    else p[i] &= ~mask;
  }
  function box(x, y, a, b, c = 1) {
    for (let j = 0; j < b; j++)
      for (let i = 0; i < a; i++) dot(x + i, y + j, c);
  }
  function frame(x, y, a, b, c = 1) {
    box(x, y, a, b, c);
    box(x + 1, y + 1, a - 2, b - 2, 1 - c);
  }
  function text(s, x, y, c = 1, k = 1, bold = 0) {
    for (const ch of s) {
      const g = glyphs[ch];
      if (g)
        for (let r = 0; r < 7; r++)
          for (let i = 0; i < 5; i++)
            if (parseInt(g.slice(r * 2, r * 2 + 2), 16) & (16 >> i))
              box(x + i * k, y + r * k, k + bold, k, c);
      x += 6 * k + bold;
    }
  }
  let seed = 17;
  const random = (n) => (seed = (seed * 16807) % 2147483647) % n;
  function spark(x, y, r, c) {
    box(x - r, y, 2 * r + 1, 1, c);
    box(x, y - r, 1, 2 * r + 1, c);
  }
  function stars() {
    for (let i = 0; i < 65; i++) spark(random(w), random(h), i % 9 ? 0 : 1, 0);
  }
  start(320, 200);
  for (let y = 15; y < h; y++)
    for (let x = 0; x < w; x++) if ((x + y) % 2 === 0) dot(x, y);
  box(0, 14, w, 1);
  for (let i = 0; i < 3; i++) box(7 + i * 3, 5 - i, 2, 5 + i * 2);
  text("GLASS OS", 21, 4, 1, 1, 1);
  text("DESKTOP", 269, 4);
  for (const [i, label] of ["ARCADE", "PAINT", "NOTES"].entries()) {
    const y = 30 + i * 54;
    box(36 - label.length * 3 - 3, y + 29, label.length * 6 + 5, 11, 0);
    text(label, 36 - label.length * 3, y + 31);
    if (!i) {
      box(23, y + 7, 28, 18);
      box(20, y + 10, 34, 12);
      box(22, y + 9, 29, 12, 0);
      box(24, y + 11, 25, 12, 0);
      box(25, y + 18, 7, 5);
      box(42, y + 18, 6, 5);
      box(27, y + 11, 3, 9);
      box(24, y + 14, 9, 3);
      box(40, y + 15, 3, 3);
      box(45, y + 12, 3, 3);
      box(35, y + 3, 2, 5);
      box(35, y + 2, 9, 2);
    } else {
      box(26, y + 3, 23, 25);
      frame(24, y + 1, 23, 25);
      for (let j = 0; j < 4; j++) box(28, y + 6 + j * 4, 14, 1);
      if (i === 1)
        for (let j = 0; j < 19; j++) {
          box(31 + j, y + 18 - j, 7, 7);
          box(33 + j, y + 19 - j, 3, 4, 0);
        }
      else for (let j = 0; j < 5; j++) box(22, y + 4 + j * 4, 5, 2);
    }
  }
  save("DESKTOP");
  for (const [title, key] of [
    ["STAR DRIFT", "ARCADE"],
    ["PIXEL PAINT", "PAINT"],
    ["NOTES", "NOTES"],
  ]) {
    start(224, 168);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) if ((x + y) % 2 === 0) dot(x, y);
    box(4, 4, 220, 164);
    frame(0, 0, 220, 164);
    box(0, 16, 220, 1);
    for (let y = 3; y <= 13; y += 2) box(4, y, 193, 1);
    box(104 - title.length * 3, 1, title.length * 6 + 10, 15, 0);
    text(title, 109 - title.length * 3, 5);
    frame(202, 3, 12, 11);
    for (let j = 0; j < 7; j++) {
      dot(205 + j, 5 + j);
      dot(211 - j, 5 + j);
    }
    if (key === "PAINT") text("DRAW   RIGHT ERASE   C CLEAR", 24, 151);
    if (key === "NOTES") text("TYPE A NOTE     ESC CLOSE", 24, 151);
    if (key !== "ARCADE") frame(15, 19, 194, 130);
    save(key);
  }
  start(192, 128, 1);
  stars();
  for (let y = -27; y <= 27; y++)
    for (let x = -27; x <= 27; x++) {
      const d = Math.hypot(x, y);
      if (d < 27)
        dot(
          143 + x,
          43 + y,
          d < 25 &&
            (x + y > 9 ||
              (x + y > -12 && (x + y) % 2 === 0) ||
              Math.abs(y + x * 0.34 + 11) < 2)
            ? 1
            : 0,
        );
    }
  for (let i = 0; i < 1600; i++) {
    const t = i / 250,
      x = 42 * Math.cos(t),
      y = 10 * Math.sin(t) - x * 0.39;
    if (Math.sin(t) > 0 || Math.hypot(x, y) > 27) {
      box(Math.round(143 + x), Math.round(43 + y) - 2, 1, 5, 1);
    }
  }
  for (let i = 0; i < 1600; i++) {
    const t = i / 250,
      x = 42 * Math.cos(t),
      y = 10 * Math.sin(t) - x * 0.39;
    if (Math.sin(t) > 0 || Math.hypot(x, y) > 27)
      box(Math.round(143 + x), Math.round(43 + y), 1, 2, 0);
  }
  box(8, 14, 85, 52);
  text("STAR", 13, 17, 0, 3, 1);
  text("DRIFT", 10, 44, 0, 3);
  box(49, 79, 94, 21, 0);
  frame(51, 81, 90, 17);
  text("> PLAY", 76, 86, 1, 1, 1);
  box(19, 108, 154, 12);
  text("< > MOVE   SPACE START", 31, 111, 0);
  save("TITLE");
  start(192, 128, 1);
  stars();
  text("SCORE", 5, 5, 0);
  save("SPACE");
  start(192, 128, 1);
  stars();
  box(18, 27, 156, 75);
  text("GAME OVER", 39, 34, 0, 2);
  text("SCORE", 62, 61, 0);
  box(43, 79, 106, 20, 0);
  text("PLAY AGAIN", 61, 85, 1, 1, 1);
  save("OVER");
  for (const [key, rows] of Object.entries({
    SHIP: [
      ".......##",
      "......####",
      "......####",
      ".....######",
      "..#..##..##..#",
      "..####....####",
      ".######..######",
      "################",
      "####.######.####",
      "##...##..##...##",
      ".....#....#",
      "......####",
      ".......##",
    ],
    ROCK: [
      "....######",
      "..##########",
      ".###..#######",
      "###....#######",
      "####..####..##",
      "#########...###",
      ".#########.###",
      ".###..########",
      "..############",
      "....########",
    ],
  })) {
    start(16, rows.length, 1);
    rows.forEach((s, y) =>
      [...s].forEach((ch, x) => {
        if (ch === "#") dot(x, y, 0);
      }),
    );
    save(key);
  }
  for (const x of [2, 10]) {
    start(16, 8 * 96);
    for (let i = 0; i < 96; i++) {
      const ch = String.fromCharCode(i + 32).toUpperCase();
      text(ch === " " || glyphs[ch] ? ch : "?", x, i * 8);
    }
    save(x === 2 ? "FONT" : "RIGHT_FONT");
  }
  start(16, 8 * 10, 1);
  for (let i = 0; i < 10; i++) text(String(i), 5, i * 8, 0);
  save("DIGITS");
  start(16, 16);
  for (let i = 0; i < 16; i++) dot(i, i);
  save("MASKS");
  return { data, symbols };
}
