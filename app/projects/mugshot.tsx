"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Download, Scan, Undo2 } from "lucide-react";
import styles from "./demos.module.css";

type Point = { x: number; y: number };
type Crop = Point & { width: number; height: number };

function draw(
  canvas: HTMLCanvasElement,
  pointer: Point | null,
  blink: boolean,
  caught: boolean,
) {
  const c = canvas.getContext("2d")!;
  const w = canvas.width / 2;
  const h = canvas.height / 2;
  c.setTransform(2, 0, 0, 2, 0, 0);
  const ink = "#16201b";
  function box(
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
    color: string,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, width, height, radius);
    c.fill();
  }
  box(0, 0, w, h, 0, "#cfddd4");
  c.font = "bold 11px monospace";
  for (let y = h - 22; y > 0; y -= 42) {
    box(0, y, w, 1, 0, "#afc4b6");
    box(w - 14, y - 21, 14, 1, 0, "#afc4b6");
    c.fillStyle = "#526f61";
    c.fillText(String(h - y - 22), w - 32, y - 5);
  }
  c.translate(w / 2, h - 203);
  const dx = pointer ? Math.tanh((pointer.x - w / 2) / 90) : 0;
  const dy = pointer ? Math.tanh((pointer.y - h + 155) / 70) : 0;
  box(-74, 116, 166, 145, 40, "#9eb7a7");
  box(-83, 109, 166, 145, 40, "#ff5a1f");
  box(-7, 84, 14, 30, 0, "#ff5a1f");
  c.save();
  c.translate(dx * 4, dy * 2);
  c.rotate(dx * 0.055);
  box(-55, 6, 128, 96, 15, "#9eb7a7");
  box(-64, 0, 128, 96, 15, "#fff");
  for (const x of [-55, -45, -35]) box(x, 8, 6, 6, 3, "#b4c9bc");
  for (const x of [-25, 15])
    box(x + dx * 8, 34 + dy * 6 + (blink ? 8 : 0), 10, blink ? 2 : 19, 5, ink);
  if (caught) box(-5, 63, 10, 13, 5, ink);
  else box(-11 + dx * 3, 67, 22, 4, 2, ink);
  c.restore();
  box(-64, 136, 128, 58, 5, ink);
  for (const x of [-69, 55])
    for (const y of [151, 161, 171]) box(x, y, 14, 8, 4, "white");
  c.fillStyle = "white";
  c.textAlign = "center";
  c.font = "bold 17px sans-serif";
  c.fillText("MUGSHOT", 0, 160);
  c.font = "bold 12px monospace";
  c.fillText(`${w} × ${h}`, 0, 179);
  c.textAlign = "start";
}

export default function Mugshot() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useRef<Point | null>(null);
  const gaze = useRef<Point | null>(null);
  const [crop, setCrop] = useState<Crop | null>(null);
  const [photo, setPhoto] = useState("");

  useEffect(() => {
    const scene = canvas.current!;
    const resize = new ResizeObserver(() => {
      if (!scene.clientWidth) return;
      scene.width = scene.clientWidth * 2;
      scene.height = scene.clientHeight * 2;
      draw(scene, null, false, false);
    });
    resize.observe(scene);
    let reopen: ReturnType<typeof setTimeout>;
    const blink = setInterval(() => {
      if (
        !scene.clientWidth ||
        start.current ||
        photo ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      draw(scene, gaze.current, true, false);
      reopen = setTimeout(() => {
        if (!start.current) draw(scene, gaze.current, false, false);
      }, 125);
    }, 3300);
    return () => {
      resize.disconnect();
      clearInterval(blink);
      clearTimeout(reopen);
    };
  }, [photo]);

  function point(e: PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.round(Math.max(0, Math.min(rect.width, e.clientX - rect.left))),
      y: Math.round(Math.max(0, Math.min(rect.height, e.clientY - rect.top))),
    };
  }

  function selection(end: Point): Crop {
    const { x, y } = start.current!;
    return {
      x: Math.min(x, end.x),
      y: Math.min(y, end.y),
      width: Math.abs(x - end.x),
      height: Math.abs(y - end.y),
    };
  }

  function capture(area?: Crop) {
    const scene = canvas.current!;
    const { x, y, width, height } =
      area && area.width >= 12 && area.height >= 12
        ? area
        : {
            x: scene.clientWidth / 2 - 98,
            y: scene.clientHeight - 213,
            width: 196,
            height: 213,
          };
    const print = document.createElement("canvas");
    print.width = width * 2;
    print.height = height * 2;
    draw(scene, gaze.current, false, true);
    print.getContext("2d")!.drawImage(scene, -x * 2, -y * 2);
    setPhoto(print.toDataURL());
    setCrop(null);
    start.current = null;
  }

  return (
    <>
      <div className={`${styles.stage} ${styles.lineup}`}>
        <canvas
          ref={canvas}
          aria-label="Mugshot mascot. Drag to capture any area, or use Capture below."
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0 || photo) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            start.current = gaze.current = point(e);
            draw(e.currentTarget, gaze.current, false, true);
          }}
          onPointerMove={(e) => {
            if (!e.isPrimary || photo) return;
            if (start.current) setCrop(selection(point(e)));
            else {
              gaze.current = point(e);
              draw(e.currentTarget, gaze.current, false, false);
            }
          }}
          onPointerUp={(e) => {
            if (e.isPrimary && start.current) capture(selection(point(e)));
          }}
          onPointerCancel={() => {
            start.current = null;
            setCrop(null);
          }}
          onPointerLeave={() => {
            gaze.current = null;
            if (!photo && !start.current)
              draw(canvas.current!, null, false, false);
          }}
        />
        {crop && (
          <div
            className={styles.frame}
            style={{
              left: crop.x,
              top: crop.y,
              width: crop.width,
              height: crop.height,
            }}
          >
            <span
              style={{
                left: `min(0px, 100cqw - ${crop.x + 85}px)`,
                top: crop.y > 28 ? -26 : 4,
              }}
            >
              {crop.width} × {crop.height}
            </span>
          </div>
        )}
        {!crop && !photo && (
          <span className={styles.hint}>Drag anywhere to capture</span>
        )}
        {photo && (
          <div className={styles.developed}>
            <a download="mugshot.png" href={photo} className={styles.print}>
              <span style={{ backgroundImage: `url(${photo})` }} />
              Save PNG <Download size={14} />
            </a>
          </div>
        )}
      </div>
      <button
        className={styles.action}
        onClick={() => (photo ? setPhoto("") : capture())}
      >
        {photo ? (
          <>
            <Undo2 /> Retake
          </>
        ) : (
          <>
            <Scan /> Capture
          </>
        )}
      </button>
    </>
  );
}
