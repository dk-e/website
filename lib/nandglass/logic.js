// One bit per wire. The same netlist drives execution and the probe.
export function circuit() {
  const nodes = [],
    outputs = {};
  let part;
  const wire = (name, a, b) => nodes.push({ name, a, b, part }) - 1;
  const nand = (a, b) => wire("NAND", a, b);
  const inv = (a) => nand(a, a);
  const and = (a, b) => inv(nand(a, b));
  const or = (a, b) => nand(inv(a), inv(b));
  const mux = (a, b, s) => nand(nand(a, inv(s)), nand(b, s));
  const half = (a, b) => {
    const n = nand(a, b);
    return [nand(nand(a, n), nand(b, n)), inv(n)];
  };
  const bus = (name) =>
    Array.from({ length: 16 }, (_, i) => wire(name + "[" + i + "]"));
  const zip = (x, y, fn) => x.map((v, i) => fn(v, y[i]));
  function add(x, y) {
    let carry = zero;
    return zip(x, y, (a, b) => {
      const [s, c] = half(a, b),
        [bit, k] = half(s, carry);
      carry = or(c, k);
      return bit;
    });
  }
  const zero = wire("zero"),
    one = wire("one");
  const A = bus("A"),
    D = bus("D"),
    PC = bus("PC"),
    M = bus("M"),
    I = bus("I");
  const select = (x, y, s) => zip(x, y, (a, b) => mux(a, b, s));
  const constant = (bit) => A.map(() => bit);
  const prepare = (v, z, n) =>
    select(v, constant(zero), z).map((b) => mux(b, inv(b), n));
  const inputsCount = nodes.length;
  part = "ALU input mux";
  const x = prepare(D, I[11], I[10]),
    y = prepare(select(A, M, I[12]), I[9], I[8]);
  part = "Ripple adder";
  const sum = add(x, y);
  part = "ALU output mux";
  const out = select(zip(x, y, and), sum, I[7]).map((b) =>
    mux(b, inv(b), I[6]),
  );
  part = "Status flags";
  const zr = inv(out.reduce(or)),
    ng = out[15],
    pos = inv(or(zr, ng));
  const compute = I[15];
  part = "Jump decoder";
  const jump = and(
    compute,
    or(and(ng, I[2]), or(and(zr, I[1]), and(pos, I[0]))),
  );
  part = "PC incrementer";
  const inc = add(PC, [one, ...constant(zero).slice(1)]);
  part = "PC mux";
  const nextPC = select(inc, A, jump);
  nextPC[15] = zero;
  function clock(label, q, data, load) {
    part = label + " register";
    return zip(q, data, (old, d) => {
      const master = latch(nand, old, d, load);
      return latch(nand, old, master, one);
    });
  }
  part = "Register control";
  const aData = select(I, out, compute);
  const loadA = or(inv(compute), I[5]);
  const loadD = and(compute, I[4]);
  const write = and(compute, I[3]);
  Object.assign(outputs, {
    out,
    x,
    y,
    sum,
    nextPC: clock("PC", PC, nextPC, one),
    nextA: clock("A", A, aData, loadA),
    nextD: clock("D", D, out, loadD),
    write: [write],
    jump: [jump],
    zr: [zr],
    ng: [ng],
  });
  const inputs = ["A", "D", "PC", "M", "I"];
  const expr = ({ name, a, b }) => {
    if (a !== undefined) return "1^(w" + a + "&w" + b + ")";
    if (name === "zero" || name === "one") return name === "one" ? "1" : "0";
    const [, reg, bit] = name.match(/(\w+)\[(\d+)\]/);
    return "(" + reg + ">>>" + bit + ")&1";
  };
  // Straight-line evaluation avoids walking a thousand JS objects per clock.
  const code = nodes
    .map((v, i) => "const w" + i + "=" + expr(v) + ";")
    .join("\n");
  const pack = Object.entries(outputs)
    .map(
      ([key, bits]) =>
        "r." +
        key +
        "=" +
        bits.map((id, i) => "(w" + id + "<<" + i + ")").join("|") +
        ";",
    )
    .join("\n");
  const evaluate = new Function(...inputs, "r", code + "\n" + pack);
  const probe = new Function(
    ...inputs,
    code + "\nreturn [" + nodes.map((_, i) => "w" + i).join(",") + "]",
  );
  return {
    nodes,
    outputs,
    evaluate,
    probe,
    gateCount: nodes.length - inputsCount,
  };
}

// At a clock boundary the previous Q supplies the feedback input.
function latch(gate, q, d, enable) {
  const s = gate(d, enable),
    r = gate(s, enable);
  return gate(s, gate(r, q));
}

const nand16 = (a, b) => ~(a & b) & 65535;
export function register(q, d) {
  const master = latch(nand16, q, d, 65535);
  return latch(nand16, q, master, 65535);
}
