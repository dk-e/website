import { artwork } from "./art.js";
import { compile } from "./compiler.js";
import {
  Machine,
  VIDEO,
  KEY,
  X,
  Y,
  BUTTON,
  TICK,
  PRESENT,
  ACK,
} from "./machine.js";

export function system(source) {
  const { data, symbols } = artwork();
  const program = compile(source, {
    ...symbols,
    VIDEO,
    KEY,
    X,
    Y,
    BUTTON,
    TICK,
    PRESENT,
    ACK,
    BOOK: 27000,
    PAPER: 29000,
    END_PAPER: 30536,
  });
  const machine = new Machine(program.rom, data);
  return { program, machine };
}
