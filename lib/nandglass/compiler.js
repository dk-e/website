const comp = {
  0: 42,
  1: 63,
  "-1": 58,
  D: 12,
  A: 48,
  "!D": 13,
  "!A": 49,
  "-D": 15,
  "-A": 51,
  "D+1": 31,
  "A+1": 55,
  "D-1": 14,
  "A-1": 50,
  "D+A": 2,
  "D-A": 19,
  "A-D": 7,
  "D&A": 0,
  "D|A": 21,
};
const jumps = ["", "JGT", "JEQ", "JGE", "JLT", "JNE", "JLE", "JMP"];
const name = /^[a-zA-Z_]\w*$/;
export function assemble(source) {
  const labels = new Map(),
    asm = [];
  for (const raw of source.split("\n")) {
    const line = raw.split("//")[0].replace(/\s/g, "");
    if (!line) continue;
    if (line.startsWith("(") && line.endsWith(")")) {
      const key = line.slice(1, -1);
      if (!name.test(key) || labels.has(key))
        throw Error("Invalid label " + line);
      labels.set(key, asm.length);
    } else asm.push(line);
  }
  if (asm.length > 32768) throw Error("ROM full");
  const rom = Uint16Array.from(asm, (line, i) => {
    const fail = () => {
      throw Error("Bad instruction at " + i + " " + line);
    };
    if (line.startsWith("@")) {
      const arg = line.slice(1);
      const n = /^\d+$/.test(arg) ? Number(arg) : labels.get(arg);
      if (!(n >= 0 && n < 32768)) fail();
      return n;
    }
    const m = line.match(/^(?:([AMD]+)=)?([^=;]+)(?:;(\w+))?$/);
    if (!m) fail();
    const [, dest = "", op, jump = ""] = m;
    const c = comp[op.replace("M", "A")],
      j = jumps.indexOf(jump);
    if (typeof c !== "number" || j < 0 || new Set(dest).size !== dest.length)
      fail();
    const d =
      4 * dest.includes("A") +
      2 * dest.includes("D") +
      Number(dest.includes("M"));
    return 0xe000 | (op.includes("M") ? 4096 : 0) | (c << 6) | (d << 3) | j;
  });
  return { rom, asm, labels };
}

export function compile(source, constants = {}) {
  const lines = source.split("\n"),
    listing = [],
    origins = [],
    vars = new Map();
  let index = 0;
  function emit(...ops) {
    for (const op of ops) {
      listing.push(op);
      if (!op.startsWith("(")) origins.push(index);
    }
  }
  function variable(id) {
    if (!name.test(id) || Object.hasOwn(constants, id))
      throw Error("Bad variable " + id);
    if (!vars.has(id)) vars.set(id, vars.size + 16);
    if (vars.size > 240) throw Error("Variable space full");
    return vars.get(id);
  }
  function operand(id) {
    if (/^\d+$/.test(id)) {
      emit("@" + id);
      return "A";
    }
    if (Object.hasOwn(constants, id)) {
      emit("@" + constants[id]);
      return "A";
    }
    if (id.startsWith("*")) {
      emit("@" + (constants[id.slice(1)] ?? variable(id.slice(1))));
      if (!Object.hasOwn(constants, id.slice(1))) emit("A=M");
    } else emit("@" + variable(id));
    return "M";
  }
  function expression(tokens) {
    if (tokens.length % 2 !== 1) throw Error("Expected expression");
    emit("D=" + operand(tokens[0]));
    for (let i = 1; i < tokens.length; i += 2) {
      const op = tokens[i];
      if (!["+", "-", "&", "|"].includes(op)) throw Error("Bad operator " + op);
      emit("D=D" + op + operand(tokens[i + 1]));
    }
  }
  const branches = {
    "=": "JEQ",
    "!=": "JNE",
    "<": "JLT",
    ">": "JGT",
    "<=": "JLE",
    ">=": "JGE",
  };
  for (const [i, raw] of lines.entries()) {
    index = i;
    const line = raw.split("#")[0].trim();
    if (!line) continue;
    const [head, arg, ...tail] = line.split(/\s+/);
    if (head.endsWith(":") && !arg) emit("(" + head.slice(0, -1) + ")");
    else if (head === "goto" && !tail.length) emit("@" + arg, "0;JMP");
    else if (
      head === "if" &&
      tail.length === 4 &&
      tail[2] === "goto" &&
      branches[tail[0]]
    ) {
      expression([arg, "-", tail[1]]);
      emit("@" + tail[3], "D;" + branches[tail[0]]);
    } else if (head === "call" && !tail.length) {
      const ret = "_resume" + i;
      emit(
        "@" + ret,
        "D=A",
        "@" + variable("_return_" + arg),
        "M=D",
        "@" + arg,
        "0;JMP",
        "(" + ret + ")",
      );
    } else if (head === "return" && !tail.length)
      emit("@" + variable("_return_" + arg), "A=M", "0;JMP");
    else if (arg === "=") {
      expression(tail);
      if (head.startsWith("*")) operand(head);
      else emit("@" + variable(head));
      emit("M=D");
    } else throw Error("Syntax at line " + (i + 1) + " " + line);
  }
  return {
    ...assemble(listing.join("\n")),
    listing: listing.join("\n"),
    origins,
    lines,
    vars,
  };
}
