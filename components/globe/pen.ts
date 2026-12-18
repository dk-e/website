export type Point = [x: number, y: number];
export type Colour = [red: number, green: number, blue: number];

type LampStyle = {
  /** How likely it is to be lit: 0.5 and over is on. */
  on?: number | undefined;
  /** Height of a pointed or rounded top, in half widths. */
  arch?: number;
  col?: Colour;
  /** Only lit once the trip has happened. */
  later?: boolean;
};
export type Lamp = {
  x: number;
  y: number;
  w: number;
  h: number;
  arch: number;
  colour: string;
  phase: number;
};

export type Pen = {
  /** A filled shape. */
  p(colour: Colour, points: Point[]): void;
  /** A filled shape with a hole in it. */
  p2(colour: Colour, points: Point[], hole: Point[]): void;
  /** A rectangle, corner to corner. */
  r(colour: Colour, x0: number, y0: number, x1: number, y1: number): void;
  /** An ellipse. */
  e(
    colour: Colour,
    x: number,
    y: number,
    rx: number,
    ry: number,
    angle?: number,
  ): void;
  /** A line. */
  s(colour: Colour, width: number, points: Point[]): void;
  /** A lit window or lamp. */
  L(x: number, y: number, w: number, h: number, style: LampStyle): void;
  beacon(x: number, y: number): void;
  mirror(draw: (pen: Pen, side: number) => void): void;
  /** The same pen, with its origin moved. */
  at(x: number, y: number): Pen;
};

const WARM: Colour = [255, 207, 138];
const css = (colour: number[]) => `rgb(${colour.map(Math.round).join(" ")})`;

function inside(points: Point[], x: number, y: number) {
  let hit = false;
  let [px, py] = points[points.length - 1]!;
  for (const [qx, qy] of points) {
    if (qy > y !== py > y && x < ((px - qx) * (y - qy)) / (py - qy) + qx)
      hit = !hit;
    [px, py] = [qx, qy];
  }
  return hit;
}

/** Draws in daylight colours on a canvas whose y runs up, toned to a floodlit night. */
export function createPen(g: CanvasRenderingContext2D, planned: boolean) {
  const lamps: Lamp[] = [];
  // Stone and brick take the orange of the streetlights; glass and snow stay cool.
  const dim = planned ? 0.62 : 1;
  const paint = (colour: Colour) => {
    const tone =
      colour[2] >= colour[0] ? [0.5, 0.53, 0.58] : [0.66, 0.55, 0.44];
    return css(colour.map((value, i) => value * tone[i]! * dim));
  };
  let count = 0;

  function make(side: number, ox: number, oy: number): Pen {
    const place = (points: Point[]) =>
      points.map(([x, y]): Point => [ox + x * side, oy + y]);
    const trace = (points: Point[]) =>
      points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    // Anything solid drawn later hides the windows behind it.
    const hide = (points: Point[]) => {
      for (let i = lamps.length; i--;) {
        const lamp = lamps[i]!;
        if (inside(points, lamp.x + lamp.w / 2, lamp.y + lamp.h / 2))
          lamps.splice(i, 1);
      }
    };
    return {
      p(colour, points) {
        const placed = place(points);
        g.fillStyle = paint(colour);
        g.beginPath();
        trace(placed);
        g.fill();
        hide(placed);
      },
      p2(colour, points, hole) {
        g.fillStyle = paint(colour);
        g.beginPath();
        trace(place(points));
        g.closePath();
        trace(place(hole));
        g.fill("evenodd");
      },
      r(colour, x0, y0, x1, y1) {
        const [a, b] = place([
          [x0, y0],
          [x1, y1],
        ]) as [Point, Point];
        g.fillStyle = paint(colour);
        g.fillRect(
          Math.min(a[0], b[0]),
          a[1],
          Math.abs(b[0] - a[0]),
          b[1] - a[1],
        );
        if (Math.min(Math.abs(x1 - x0), y1 - y0) > 3)
          hide([a, [b[0], a[1]], b, [a[0], b[1]]]);
      },
      e(colour, x, y, rx, ry, angle = 0) {
        g.fillStyle = paint(colour);
        g.beginPath();
        g.ellipse(ox + x * side, oy + y, rx, ry, -angle * side, 0, 7);
        g.fill();
      },
      s(colour, width, points) {
        g.strokeStyle = paint(colour);
        g.lineWidth = width;
        g.lineJoin = "round";
        g.beginPath();
        trace(place(points));
        g.stroke();
      },
      L(x, y, w, h, { on = 1, arch = 0, col = WARM, later }) {
        if (later ? planned : on < 0.5) return;
        const phase = (count++ * 0.618) % 1;
        lamps.push({
          x: ox + (side < 0 ? -x - w : x),
          y: oy + y,
          w,
          h,
          arch,
          colour: css(col),
          phase,
        });
      },
      beacon(x, y) {
        g.fillStyle = "rgb(255 74 58)";
        g.beginPath();
        g.arc(ox + x * side, oy + y, 1.5, 0, 7);
        g.fill();
      },
      mirror(draw) {
        for (const flip of [-1, 1]) draw(make(side * flip, ox, oy), flip);
      },
      at: (x, y) => make(side, ox + x * side, oy + y),
    };
  }
  return { pen: make(1, 0, 0), lamps };
}

export function drawLamp(
  g: CanvasRenderingContext2D,
  { x, y, w, h, arch }: Lamp,
) {
  if (!arch) return g.fillRect(x, y, w, h);
  const r = Math.min(h * 0.6, (w / 2) * arch);
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, y + h - r);
  g.quadraticCurveTo(x + w * 0.06, y + h - r * 0.25, x + w / 2, y + h);
  g.quadraticCurveTo(x + w * 0.94, y + h - r * 0.25, x + w, y + h - r);
  g.lineTo(x + w, y);
  g.fill();
}
