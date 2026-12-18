"use client";

import { useState } from "react";
import { ArrowRight, Undo2 } from "lucide-react";
import styles from "./experiments.module.css";

const example = `enum Shape {
    Square(int)
    Rectangle(int, int)
    Point
}

fn area(shape Shape) -> int {
    match shape {
        Square(side) => side * side
        Rectangle(w, h) => w * h
        Point => 0
    }
}

fn main() {
    print(area(Square(5)))
    print(area(Rectangle(6, 7)))
    print(area(Point))
}`;

// The SHA-256 of the C that each compiler wrote for compiler.kv, from Kova's bootstrap at 203fb6b.
const rounds = [
  { by: "a starter in TypeScript", hash: "31939146d9c04084" },
  { by: "the compiler from round 1", hash: "31939146d9c04084" },
  { by: "the compiler from round 2", hash: "31939146d9c04084" },
];

function Highlighted({ code }: { code: string }) {
  return code.split(/\b(enum|fn|match|int|\d+)\b/).map((part, i) =>
    i % 2 ? (
      <span
        key={i}
        className={/\d/.test(part) ? "text-[#fab387]" : "text-accent"}
      >
        {part}
      </span>
    ) : (
      part
    ),
  );
}

function Fingerprint({ hash }: { hash: string }) {
  const bits = [...hash].flatMap((digit) =>
    [8, 4, 2, 1].map((bit) => parseInt(digit, 16) & bit),
  );
  return (
    <svg
      viewBox="0 0 8 8"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={styles.fingerprint}
    >
      {bits.map(
        (on, i) =>
          on > 0 && (
            <rect
              key={i}
              x={i % 8}
              y={Math.floor(i / 8)}
              width="1"
              height="1"
            />
          ),
      )}
    </svg>
  );
}

export default function Kova() {
  const [done, setDone] = useState(0);
  const finished = done === rounds.length;

  return (
    <div className="space-y-8">
      <div className={styles.code}>
        <pre tabIndex={0} aria-label="shapes.kv">
          <code>
            <Highlighted code={example} />
          </code>
        </pre>
        <div>
          <p className="text-xs text-zinc-500">Prints</p>
          <pre>
            <samp>{"25\n42\n0"}</samp>
          </pre>
        </div>
      </div>

      <div className="space-y-5">
        <p className="max-w-[62ch] leading-[1.65] text-pretty text-zinc-300">
          Its compiler is written in Kova too. So what compiled the first one?
        </p>
        <ol className={styles.rounds}>
          {rounds.map(({ by, hash }, i) => (
            <li key={by} data-done={i < done || undefined}>
              <div className={styles.print}>
                {i < done && <Fingerprint hash={hash} />}
              </div>
              <div>
                <p className="text-sm font-medium">Round {i + 1}</p>
                <p className="text-sm text-pretty text-zinc-400">
                  Compiled by {by}
                </p>
                {i < done && (
                  <p className="mt-1 font-mono text-xs text-zinc-500">
                    {hash.slice(0, 8)}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            className={styles.button}
            onClick={() => setDone(finished ? 0 : done + 1)}
          >
            {finished ? (
              <>
                <Undo2 aria-hidden /> Start again
              </>
            ) : (
              <>
                {done ? "Compile it again" : "Compile the compiler"}{" "}
                <ArrowRight aria-hidden />
              </>
            )}
          </button>
          <p
            role="status"
            className="flex-1 basis-64 text-sm text-pretty text-zinc-400"
          >
            {
              [
                "Each round compiles the same file, compiler.kv.",
                "That’s the first compiler written in Kova. The picture is a fingerprint of the C it became.",
                "Kova has compiled itself, and the fingerprint matches.",
                "All three match, so Kova can build itself without changing. These are from a real build.",
              ][done]
            }
          </p>
        </div>
      </div>
    </div>
  );
}
