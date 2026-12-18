import { circuit, register } from "./logic.js";
export const cpu = circuit();
export const VIDEO = 16384,
  WIDTH = 320,
  HEIGHT = 200;
export const KEY = 24576,
  X = 24577,
  Y = 24578,
  BUTTON = 24579,
  TICK = 24580,
  PRESENT = 24581,
  ACK = 24582;
export class Machine {
  constructor(rom, data) {
    this.rom = rom;
    this.data = data;
    this.ram = new Uint16Array(32768);
    this.screen = new Uint16Array((WIDTH * HEIGHT) / 16);
    this.reset();
  }
  reset() {
    this.ram.fill(0);
    if (this.data) this.ram.set(this.data);
    this.screen.fill(0);
    this.a = this.d = this.pc = this.cycles = this.frames = 0;
    this.result = {};
    this.trace = new Uint8Array(64);
  }
  pins() {
    return [
      this.a,
      this.d,
      this.pc,
      this.ram[this.a & 32767],
      this.rom[this.pc] || 0,
    ];
  }
  run(count, stop = -1) {
    const { ram, rom, result: r } = this;
    let { a, d, pc } = this;
    for (let i = 0; i < count; i++) {
      const addr = a & 32767;
      cpu.evaluate(a, d, pc, ram[addr], rom[pc] || 0, r);
      this.trace[(this.cycles + i) % 64] =
        (r.out & 1) | (r.jump << 1) | (r.write << 2);
      if (r.write) {
        ram[addr] = register(ram[addr], r.out);
        if (addr === PRESENT) {
          this.screen.set(ram.subarray(VIDEO, VIDEO + this.screen.length));
          this.frames++;
        }
      }
      a = r.nextA;
      d = r.nextD;
      pc = r.nextPC;
      if (pc === stop) {
        count = i + 1;
        break;
      }
    }
    this.a = a;
    this.d = d;
    this.pc = pc;
    this.cycles += count;
  }
}
