import { landmarks } from "./landmarks";
import { createPen, drawLamp } from "./pen";

/** Empty space around a drawing, in its own units, for beacons and overhangs. */
const MARGIN = 6;

/**
 * One landmark, on a canvas of its own: the stonework is drawn once, then the windows
 * come on from the ground up as it rises.
 */
export async function createLandmark(
  code: string,
  planned: boolean,
  room: { width: number; height: number },
) {
  const art = landmarks[code];
  const left = art?.left ?? -90;
  const right = art?.right ?? 90;
  const tall = (planned ? art?.planned : undefined) ?? art?.height ?? 100;
  const width = right - left + MARGIN * 2;
  const height = tall + MARGIN;
  const scale = Math.min(1.9, room.width / width, room.height / height);
  const density = Math.min(2, window.devicePixelRatio || 1);

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width * scale * density);
  canvas.height = Math.ceil(height * scale * density);
  const g = canvas.getContext("2d")!;
  const upright = (context: CanvasRenderingContext2D) =>
    context.setTransform(
      scale * density,
      0,
      0,
      -scale * density,
      (MARGIN - left) * scale * density,
      canvas.height,
    );

  const stone = document.createElement("canvas");
  stone.width = canvas.width;
  stone.height = canvas.height;
  const base = stone.getContext("2d")!;
  const { pen, lamps } = createPen(base, planned);
  if (art) {
    upright(base);
    art.draw(pen, planned);
  } else {
    const image = new Image();
    image.src = `/travel-landmarks/${code.toLowerCase()}.svg`;
    await image.decode();
    base.drawImage(
      image,
      MARGIN * scale * density,
      MARGIN * scale * density,
      180 * scale * density,
      100 * scale * density,
    );
    base.globalCompositeOperation = "source-atop";
    base.fillStyle = `rgb(8 6 12 / ${planned ? 0.65 : 0.42})`;
    base.fillRect(0, 0, stone.width, stone.height);
  }

  return {
    canvas,
    width: width * scale,
    height: height * scale,
    /** Where the middle of its base is, from the left. */
    foot: (art ? MARGIN - left : width / 2) * scale,
    /** risen: 0 in the ground, 1 fully up and lit. */
    draw(risen: number) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(stone, 0, 0);
      upright(g);
      for (const lamp of lamps) {
        const lit = Math.min(
          1,
          Math.max(0, risen * 3.4 - 1 - (lamp.y / tall) * 1.4 - lamp.phase),
        );
        if (!lit) continue;
        g.globalAlpha = lit * (0.8 + 0.2 * lamp.phase);
        g.fillStyle = lamp.colour;
        drawLamp(g, lamp);
      }
    },
  };
}

export type Landmark = Awaited<ReturnType<typeof createLandmark>>;
