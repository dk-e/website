"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CornerDownRight,
  Pause,
  Play,
  Undo2,
} from "lucide-react";
import styles from "./experiments.module.css";

const SPACE = 32,
  LEFT = 37,
  RIGHT = 39;
const CYCLES_PER_MS = 1600;

type Gate = { name: string; a?: number; b?: number; part?: string };
type Move = {
  key: number;
  from: number;
  to: number;
  source: string;
  instruction: string;
  word: string;
  wires: number[];
  nodes: Gate[];
  output: number;
};
type Pins = [
  a: number,
  d: number,
  pc: number,
  memory: number,
  instruction: number,
];
// What's used of lib/nandglass, which is plain JavaScript.
type Glass = {
  machine: {
    ram: Uint16Array;
    screen: Uint16Array;
    pc: number;
    frames: number;
    pins(): Pins;
    run(count: number, stop?: number): void;
  };
  program: {
    asm: string[];
    lines: string[];
    origins: number[];
    vars: Map<string, number>;
  };
};
type Cpu = {
  nodes: Gate[];
  outputs: { out: number[] };
  probe(...pins: Pins): number[];
};
type Controls = { press: (key: number) => void; pause: () => void };

const registers: Record<string, string> = {
  A: "the A register",
  D: "the D register",
  PC: "the program counter",
  M: "memory",
  I: "the instruction",
};

async function start(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  on: { move: (move: Move) => void; running: (running: boolean) => void },
): Promise<Controls | undefined> {
  const [{ system }, { cpu, KEY, TICK }, { default: source }] =
    await Promise.all([
      import("../../lib/nandglass/system"),
      import("../../lib/nandglass/machine"),
      import("../../lib/nandglass/glass"),
    ]);
  if (signal.aborted) return;

  const { machine, program } = system(source) as unknown as Glass;
  const {
    nodes,
    outputs: { out },
    probe,
  } = cpu as unknown as Cpu;
  const context = canvas.getContext("2d")!;
  const picture = context.createImageData(320, 200);
  const variable = (name: string) => machine.ram[program.vars.get(name)!]!;
  const startOf = (line: string) =>
    program.origins.indexOf(program.lines.indexOf(line));
  const moves: Record<number, number> = {
    [LEFT]: startOf("lane = lane - 1"),
    [RIGHT]: startOf("lane = lane + 1"),
  };

  // Opens on a game already under way with one move made, so there's something to follow.
  const keys = [SPACE, LEFT];
  let pauseAfter = -1;
  // The game-over screen is drawn after the game has ended, so wait for it.
  let lastFrame = 1;
  let introduced = false;
  let visible = false;
  let paused = false;
  let request = 0;
  let last = 0;
  let elapsed = 0;
  let drawn = 0;

  function draw() {
    drawn = machine.frames;
    for (let i = 0; i < 64000; i++) {
      const ink = machine.screen[i >> 4]! & (1 << (i % 16));
      picture.data.set(ink ? [21, 24, 27, 255] : [205, 213, 199, 255], i * 4);
    }
    // Just the game's window, without the desktop around it.
    context.putImageData(picture, -81, -25);
  }

  // Stops the clock on the instruction that works out the ship's new position.
  function follow(key: number) {
    const line = moves[key]!;
    // The game finishes drawing before it reads the key. At the edge of the screen it clears it without moving.
    while (machine.pc !== line && machine.ram[KEY]) machine.run(2000, line);
    if (machine.pc !== line) return;
    const from = variable("lane");
    while (!/^D=D[+-]A$/.test(program.asm[machine.pc]!)) machine.run(1);
    const pins = machine.pins();
    const wires = probe(...pins);
    on.move({
      key,
      from,
      to: out.reduce((value, wire, bit) => value | (wires[wire]! << bit), 0),
      source: program.lines[program.origins[machine.pc]!]!,
      instruction: program.asm[machine.pc]!,
      word: pins[4].toString(2).padStart(16, "0"),
      wires,
      nodes,
      output: out[0]!,
    });
    if (!introduced) pauseAfter = machine.frames + 1;
    introduced = true;
  }

  function frame(now: number) {
    const delta = Math.min(now - last, 50);
    last = now;
    elapsed += delta;
    machine.ram[TICK] = Math.floor(elapsed / 50);

    if (machine.frames && !machine.ram[KEY] && keys.length) {
      const key = keys.shift()!;
      machine.ram[KEY] = key;
      if (key !== SPACE && variable("playing")) follow(key);
    }
    // A slow device draws fewer frames. The game keeps its own time from TICK.
    const until = performance.now() + 10;
    for (
      let cycles = delta * CYCLES_PER_MS;
      cycles > 0 && performance.now() < until;
      cycles -= 4000
    )
      machine.run(4000);

    if (machine.frames !== drawn) draw();
    if (pauseAfter > 0 && machine.frames >= pauseAfter) {
      pauseAfter = -1;
      paused = true;
    }
    update();
  }

  function update() {
    const playing = machine.frames > 0 && variable("playing") === 1;
    if (playing) lastFrame = machine.frames + 1;
    const busy =
      machine.frames < lastFrame || keys.length > 0 || machine.ram[KEY] !== 0;
    const go = visible && !paused && busy;
    cancelAnimationFrame(request);
    if (go) request = requestAnimationFrame(frame);
    on.running(playing && !paused);
  }

  function wake() {
    last = performance.now();
    update();
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry!.isIntersecting;
    wake();
  });
  observer.observe(canvas);

  const controls = {
    press(key: number) {
      if (!introduced || keys.length > 1) return;
      paused = false;
      const playing = variable("playing") === 1;
      if (playing === (key !== SPACE)) keys.push(key);
      else if (!playing) keys.push(SPACE);
      wake();
    },
    pause() {
      if (!introduced) return;
      paused = true;
      update();
    },
  };

  window.addEventListener(
    "keydown",
    (event) => {
      if (
        !visible ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      )
        return;
      const key = { ArrowLeft: LEFT, ArrowRight: RIGHT }[event.key];
      if (!key) return;
      event.preventDefault();
      controls.press(key);
    },
    { signal },
  );
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(request);
    observer.disconnect();
  });
  return controls;
}

function GateView({ move, onInspect }: { move: Move; onInspect: () => void }) {
  const [path, setPath] = useState<number[]>([]);
  const id = path.at(-1) ?? move.output;
  const gate = move.nodes[id]!;
  const value = move.wires[id];
  const pin = /^(\w+)\[(\d+)\]$/.exec(gate.name);

  return (
    <div className={styles.gate}>
      {gate.a === undefined ? (
        <p className={styles.source}>
          <b>{value}</b>
          <span>
            {pin
              ? `The end of the trail: this wire is bit ${pin[2]} of ${registers[pin[1]!]}.`
              : `The end of the trail: this wire is always ${value}.`}
          </span>
        </p>
      ) : (
        <div className={styles.circuit}>
          <div className={styles.inputs}>
            {[gate.a, gate.b!].map((input, i) => (
              <button
                key={i}
                type="button"
                data-on={move.wires[input] === 1 || undefined}
                aria-label={`Input ${i + 1} is ${move.wires[input]}. See where it comes from`}
                onClick={() => {
                  onInspect();
                  setPath([...path, input]);
                }}
              >
                {move.wires[input]}
              </button>
            ))}
          </div>
          <svg
            viewBox="0 0 120 72"
            aria-hidden="true"
            fill="none"
            strokeWidth="2"
          >
            <path
              d="M0 18h34"
              data-on={move.wires[gate.a] === 1 || undefined}
            />
            <path
              d="M0 54h34"
              data-on={move.wires[gate.b!] === 1 || undefined}
            />
            <path d="M92 36h28" data-on={value === 1 || undefined} />
            <path className={styles.body} d="M34 6h20a30 30 0 0 1 0 60H34z" />
            <circle className={styles.body} cx="88" cy="36" r="4" />
          </svg>
          <b data-on={value === 1 || undefined}>{value}</b>
        </div>
      )}
      <div className="flex min-h-6 items-center justify-between gap-3 text-xs text-zinc-500">
        <span>
          {path.length === 0
            ? "This gate gives the answer’s last bit. Tap an input to go deeper."
            : gate.a === undefined
              ? null
              : `${gate.part}, ${path.length} ${path.length === 1 ? "gate" : "gates"} back`}
        </span>
        {path.length > 0 && (
          <button
            type="button"
            className="more-link shrink-0 cursor-pointer text-xs"
            onClick={() => setPath(path.slice(0, -1))}
          >
            <Undo2 aria-hidden className="size-3" /> Back
          </button>
        )}
      </div>
    </div>
  );
}

export default function Nandglass() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef<Controls>(undefined);
  const [move, setMove] = useState<Move>();
  const [count, setCount] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    start(canvas.current!, abort.signal, {
      move(next) {
        setMove(next);
        setCount((n) => n + 1);
      },
      running: setRunning,
    }).then((started) => {
      controls.current = started;
    });
    return () => abort.abort();
  }, []);

  const press = (key: number) => controls.current?.press(key);
  const sign = move?.key === LEFT ? "−" : "+";

  return (
    <div className={styles.nandglass}>
      <div>
        <canvas
          ref={canvas}
          width={218}
          height={162}
          role="img"
          aria-label="Star Drift: a ship dodging falling rocks"
          className={styles.screen}
          onPointerDown={(event) => {
            const { left, width } = event.currentTarget.getBoundingClientRect();
            press(event.clientX < left + width / 2 ? LEFT : RIGHT);
          }}
        />
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.button}
            aria-label="Move left"
            onClick={() => press(LEFT)}
          >
            <ArrowLeft aria-hidden />
          </button>
          <button
            type="button"
            className={styles.button}
            onClick={() => (running ? controls.current?.pause() : press(SPACE))}
          >
            {running ? (
              <>
                <Pause aria-hidden /> Pause
              </>
            ) : (
              <>
                <Play aria-hidden /> Play
              </>
            )}
          </button>
          <button
            type="button"
            className={styles.button}
            aria-label="Move right"
            onClick={() => press(RIGHT)}
          >
            <ArrowRight aria-hidden />
          </button>
        </div>
      </div>

      <div className={styles.trace}>
        {move && (
          <ol key={count}>
            <li>
              <span>Key pressed</span>
              <code>{move.key === LEFT ? "←" : "→"}</code>
            </li>
            <li>
              <span>The game’s code</span>
              <code>{move.source}</code>
            </li>
            <li>
              <span>One instruction of it</span>
              <code>{move.instruction}</code>
            </li>
            <li>
              <span>As the processor sees it</span>
              <code>{move.word.replace(/(.{4})(?=.)/g, "$1 ")}</code>
            </li>
            <li>
              <span>Which works out</span>
              <code>
                {move.from} {sign} 1 = {move.to}
              </code>
            </li>
            <li>
              <span className="flex items-center gap-1.5">
                <CornerDownRight aria-hidden className="size-3.5" /> One NAND
                gate
              </span>
              <GateView
                move={move}
                onInspect={() => controls.current?.pause()}
              />
            </li>
          </ol>
        )}
      </div>
    </div>
  );
}
