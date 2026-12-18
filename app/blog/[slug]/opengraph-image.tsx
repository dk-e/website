import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import {
  formatDate,
  getBlogPost,
  getBlogPosts,
  readingTime,
} from "../../../lib/blog";
import { palette } from "../../../lib/sky";

// The preview card when a post is shared: its title over the Manchester sky at dusk,
// in the same colours as the sky on the home page, with the city along the bottom.

export const alt = "A post on dann.my";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export async function generateStaticParams() {
  return (await getBlogPosts()).map(({ slug }) => ({ slug }));
}

const fonts = Promise.all(
  [400, 600].map(async (weight) => ({
    name: "Karla",
    data: await readFile(join(process.cwd(), `assets/karla-${weight}.ttf`)),
    weight: weight as 400 | 600,
    style: "normal" as const,
  })),
);

const css = (rgb: number[], alpha = 1) =>
  `rgba(${rgb.map((v) => Math.round(Math.min(1, v) * 255)).join(",")},${alpha})`;

// Just after sunset: blue overhead, warm along the horizon.
const sky = palette(-2.5);

// A made-up skyline, the same every time: [x, width, height], with one tall tower.
const SKYLINE: [number, number, number][] = [
  [0, 70, 70],
  [62, 54, 110],
  [110, 90, 82],
  [196, 46, 140],
  [236, 80, 96],
  [310, 60, 124],
  [366, 110, 78],
  [470, 52, 150],
  [516, 84, 104],
  [596, 40, 132],
  [632, 96, 88],
  [722, 64, 116],
  [780, 30, 236],
  [806, 72, 100],
  [872, 58, 138],
  [924, 100, 84],
  [1018, 50, 120],
  [1062, 82, 96],
  [1138, 62, 128],
];

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const post = await getBlogPost((await params).slug);
  const title = post?.metadata.title ?? "dann.my";
  const meta = post
    ? `${formatDate(post.metadata.date, "long")}  ·  ${readingTime(post.content)} min read`
    : "";

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        fontFamily: "Karla",
        color: "#f4f4f5",
        background: `linear-gradient(180deg, ${css(sky.top)} 0%, ${css(sky.top.map((v, i) => (v + sky.horizon[i]!) / 2))} 55%, ${css(sky.horizon)} 100%)`,
        position: "relative",
      }}
    >
      {/* the last of the sun, low on the right */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          background: `radial-gradient(circle at 78% 100%, ${css(sky.glow, 0.85)} 0%, ${css(sky.glow, 0)} 50%)`,
        }}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          fontSize: 30,
          fontWeight: 600,
        }}
      >
        <span style={{ color: "#b4befe" }}>dann.my</span>
        <span style={{ color: "rgba(244,244,245,0.45)" }}>/</span>
        <span style={{ color: "rgba(244,244,245,0.8)" }}>blog</span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 22,
          marginBottom: 120,
          maxWidth: 980,
        }}
      >
        <div
          style={{
            fontSize: title.length > 40 ? 68 : 84,
            fontWeight: 600,
            lineHeight: 1.05,
            letterSpacing: "-0.01em",
            textWrap: "balance",
          }}
        >
          {title}
        </div>
        {meta && (
          <div style={{ fontSize: 30, color: "rgba(244,244,245,0.75)" }}>
            {meta}
          </div>
        )}
      </div>

      <svg
        width="1200"
        height="240"
        viewBox="0 0 1200 240"
        style={{ position: "absolute", left: 0, bottom: 0 }}
      >
        {SKYLINE.map(([x, w, h]) => (
          <rect key={x} x={x} y={240 - h} width={w} height={h} fill="#0b0b12" />
        ))}
        {/* a few windows still lit */}
        {SKYLINE.flatMap(([x, w, h], i) =>
          [0, 1, 2].map((j) => (
            <rect
              key={`${x}-${j}`}
              x={x + 10 + ((i * 17 + j * 23) % Math.max(1, w - 24))}
              y={240 - h + 14 + ((i * 29 + j * 41) % Math.max(1, h - 30))}
              width={5}
              height={7}
              fill="#fcd9a0"
              opacity={(i + j) % 3 === 0 ? 0.9 : 0.35}
            />
          )),
        )}
      </svg>
    </div>,
    { ...size, fonts: await fonts },
  );
}
