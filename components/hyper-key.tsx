"use client";

import { type KeyboardEvent, useReducer } from "react";
import { play } from "../lib/sound";

const MAX_LINE = 26;

type State = {
  lines: string[];
  row: number;
  col: number;
  hyper: boolean;
  terminal: boolean;
};
type Action = { press: string } | { hyper: boolean };

const start: State = {
  lines: [
    "hyper turns I J K L",
    "into arrow keys, so my",
    "hands never have to move",
  ],
  row: 1,
  col: 5,
  hyper: false,
  terminal: false,
};

const moves: Record<string, [row: number, col: number]> = {
  i: [-1, 0],
  k: [1, 0],
  j: [0, -1],
  l: [0, 1],
  u: [-Infinity, 0],
  o: [Infinity, 0],
};

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);

function reducer(state: State, action: Action): State {
  if ("hyper" in action) return { ...state, hyper: action.hyper };
  const key = action.press;

  if (!state.hyper) {
    const line = state.lines[state.row]!;
    if (line.length >= MAX_LINE) return state;
    const typed = line.slice(0, state.col) + key + line.slice(state.col);
    return {
      ...state,
      lines: state.lines.with(state.row, typed),
      col: state.col + 1,
    };
  }

  if (key === "t") return { ...state, terminal: !state.terminal };
  const [down, right] = moves[key]!;
  const row = clamp(state.row + down, state.lines.length - 1);
  return {
    ...state,
    row,
    col: clamp(state.col + right, state.lines[row]!.length),
  };
}

// What each key does while hyper is on.
const keys: Record<string, { hint: string; label: string }> = {
  t: { hint: "term", label: "terminal" },
  u: { hint: "pg↑", label: "page up" },
  i: { hint: "↑", label: "up" },
  o: { hint: "pg↓", label: "page down" },
  j: { hint: "←", label: "left" },
  k: { hint: "↓", label: "down" },
  l: { hint: "→", label: "right" },
};

/** A toy of my Mac's hyper key: with it off the keys type, with it on they move the cursor. */
export default function HyperKey() {
  const [{ lines, row, col, hyper, terminal }, dispatch] = useReducer(
    reducer,
    start,
  );

  function press(key: string) {
    play("type");
    dispatch({ press: key });
  }

  function setHyper(next: boolean) {
    if (next !== hyper) play("toggle", { pitch: next ? 2 : -2 });
    dispatch({ hyper: next });
  }

  function keyDown(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (!(key in keys)) return;
    event.preventDefault();
    if (event.repeat) dispatch({ press: key });
    else press(key);
  }

  // macOS sends Caps Lock as a keydown when it goes on and a keyup when it goes off.
  function capsLock(event: KeyboardEvent) {
    if (event.key === "CapsLock") setHyper(event.getModifierState("CapsLock"));
  }

  const capRow = (letters: string) =>
    letters.split("").map((letter) => {
      const { hint, label } = keys[letter]!;
      return (
        <button
          key={letter}
          type="button"
          className="hyper-cap"
          aria-label={
            hyper
              ? `Hyper ${letter.toUpperCase()}: ${label}`
              : letter.toUpperCase()
          }
          onClick={() => press(letter)}
        >
          <span>{letter.toUpperCase()}</span>
          <span className="hyper-hint">{hint}</span>
        </button>
      );
    });

  return (
    <div
      role="group"
      aria-label="Try the hyper key"
      className="hyper not-prose"
      data-hyper={hyper || undefined}
      onKeyDown={(event) => {
        capsLock(event);
        keyDown(event);
      }}
      onKeyUp={capsLock}
    >
      <div className="hyper-screen" aria-hidden="true">
        {lines.map((line, i) => (
          <p key={i}>
            {line.slice(0, i === row ? col : undefined)}
            {i === row && <span className="hyper-cursor" />}
            {i === row && line.slice(col)}
          </p>
        ))}
        {terminal && <div className="hyper-terminal">~ ❯ </div>}
      </div>
      <div className="hyper-keys">
        <div>{capRow("tuio")}</div>
        <div>
          <button
            type="button"
            className="hyper-cap hyper-caps"
            aria-pressed={hyper}
            onClick={() => setHyper(!hyper)}
          >
            <span>hyper</span>
            <span className="hyper-hint">caps lock</span>
          </button>
          {capRow("jkl")}
        </div>
      </div>
    </div>
  );
}
