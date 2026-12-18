import { createLandmark, type Landmark } from "./landmark";
import {
  contains,
  loadMap,
  mainland,
  prepare,
  type GlobeCountry,
  type Vector,
} from "./map";
import {
  LIGHTS_FRAGMENT,
  lightsVertex,
  OUTLINE_FRAGMENT,
  OUTLINE_VERTEX,
  SPHERE_FRAGMENT,
  SPHERE_VERTEX,
} from "./shaders";

const RAD = Math.PI / 180;
/** Numbers per light: a place, then size, brightness, seed, country and rank. */
const STRIDE = 8;
/** Facing Europe, turned a little east so the Gulf is in view too. */
const REST_LON = 10;
/** Degrees either way the globe sways while left alone. */
const SWAY = 4;
/** How long it stays where it was dragged to before drifting home. */
const RETURN_AFTER_MS = 5500;
/** Where a landmark stands, as a share of the globe's height from the top. */
const GROUND = 0.68;

export type GlobeTrip = { code: string; name: string; planned: boolean };

type Options = {
  trips: GlobeTrip[];
  onSelect: (code: string | null) => void;
  onReady: () => void;
  onFail: () => void;
};

type Program = {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
  vao: WebGLVertexArrayObject;
};

function createProgram(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
  data: Float32Array,
  layout: [name: string, size: number][],
): Program {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  layout.forEach(([name], i) => gl.bindAttribLocation(program, i, name));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program) ?? "Shader failed");
  const uniforms: Program["uniforms"] = {};
  for (
    let i = 0;
    i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    i++
  ) {
    const name = gl.getActiveUniform(program, i)!.name.replace("[0]", "");
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const stride = layout.reduce((sum, [, size]) => sum + size, 0) * 4;
  let offset = 0;
  layout.forEach(([, size], i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, offset);
    offset += size * 4;
  });
  return { program, uniforms, vao };
}

function uploadTexture(
  gl: WebGL2RenderingContext,
  unit: number,
  source: HTMLCanvasElement,
) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

function layer(className: string) {
  const element = document.createElement("div");
  element.className = className;
  element.setAttribute("aria-hidden", "true");
  return element;
}

/**
 * The earth at night, its horizon across the page: lights where I've been. Drag to turn
 * it; pick a country and the globe rolls round until its landmark can stand on the horizon.
 */
export function startGlobe(
  root: HTMLElement,
  { trips, onSelect, onReady, onFail }: Options,
) {
  const canvas = document.createElement("canvas");
  canvas.className =
    "absolute inset-0 size-full cursor-grab touch-pinch-zoom select-none [-webkit-tap-highlight-color:transparent] data-held:cursor-grabbing data-over:cursor-pointer";
  canvas.setAttribute("aria-hidden", "true");
  const tip = layer(
    "pointer-events-none absolute left-0 top-0 whitespace-nowrap text-sm font-medium leading-none text-zinc-100 opacity-0 transition-opacity duration-200 [text-shadow:0_0_4px_#000,0_0_10px_#000,0_0_18px_#000] data-on:opacity-100",
  );
  const plinth = layer("globe-plinth");
  const shaft = layer("globe-shaft");
  const well = document.createElement("div");
  well.className = "globe-well";
  well.append(shaft);
  plinth.append(well);
  const marker = layer(
    "pointer-events-none absolute left-0 top-0 size-2 -translate-1/2 rounded-full bg-emerald-400 ring-2 ring-black/70 motion-safe:after:absolute motion-safe:after:inset-0 motion-safe:after:animate-[live-ring_1.8s_ease-out_infinite] motion-safe:after:rounded-full motion-safe:after:bg-inherit",
  );
  const cityLabel = layer(
    "absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-medium text-emerald-300 [text-shadow:0_0_3px_black,0_0_8px_black]",
  );
  marker.append(cityLabel);
  marker.hidden = true;
  root.prepend(canvas, plinth, marker, tip);
  let locationCode: string | undefined;
  let locationPoint: Vector | undefined;
  let geography: Awaited<ReturnType<typeof loadMap>> | undefined;

  function locate(code: string | undefined, city = "") {
    cityLabel.textContent = city;
    locationCode = code;
    const polygons = code && geography?.countries.get(code);
    locationPoint = polygons ? mainland(polygons).centre : undefined;
    marker.hidden = true;
    wake();
  }

  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    powerPreference: "low-power",
  });
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const names = new Map(trips.map(({ code, name }) => [code, name]));
  const abort = new AbortController();
  const { signal } = abort;

  let scene: ReturnType<typeof prepare> | null = null;
  let programs: { sphere: Program; lights: Program; outline: Program } | null =
    null;
  let [width, height, density] = [0, 0, 1];
  let level = new Float32Array();
  let ring = new Float32Array();

  // zoom is ln(radius / resting radius); apex is how far down the horizon's top is.
  const view = { lon: REST_LON, lat: 2, zoom: 0, apex: 26 };
  const speed = { lon: 0, lat: 0, zoom: 0, apex: 0 };
  type Axis = keyof typeof view;
  const axes = ["lon", "lat", "zoom", "apex"] as const;
  let goal = { ...view };

  let selected: string | null = null;
  let hover: string | null = null;
  let held: {
    id: number;
    x: number;
    y: number;
    moved: number;
    at: number;
    touch: boolean;
  } | null = null;
  let freeUntil = 0;
  let sway = 0;
  let ignite = 0;
  let hush = 1;
  let clock = 0;
  let quiet = 0;
  let frame = 0;
  let last = 0;
  let visible = false;
  let arrived = false;
  let standing: {
    code: string;
    art: Landmark | null;
    risen: number;
    drawn: number;
  } | null = null;

  const small = () => width < 640;
  const restApex = () => (small() ? 34 : 26);
  const restRadius = () => height * (small() ? 0.94 : 0.87);
  const radius = () => restRadius() * Math.exp(view.zoom);
  const rest = () => ({
    lon: REST_LON,
    lat: small() ? 11 : 15,
    zoom: 0,
    apex: restApex(),
  });
  const country = (code: string | null) =>
    scene?.countries.find((entry) => entry.code === code);

  function turn([x, y, z]: Vector): Vector {
    const [c, s] = [Math.cos(view.lon * RAD), Math.sin(view.lon * RAD)];
    const [cosLat, sinLat] = [
      Math.cos(view.lat * RAD),
      Math.sin(view.lat * RAD),
    ];
    const depth = x * s + z * c;
    return [
      x * c - z * s,
      cosLat * y - sinLat * depth,
      sinLat * y + cosLat * depth,
    ];
  }
  function project(point: Vector): Vector {
    const [x, y, z] = turn(point);
    const r = radius();
    return [width / 2 + x * r, view.apex + r - y * r, z];
  }
  function unproject(px: number, py: number) {
    const r = radius();
    const x = (px - width / 2) / r;
    const y = (view.apex + r - py) / r;
    const flat = x * x + y * y;
    if (flat >= 1) return null;
    const z = Math.sqrt(1 - flat);
    const [c, s] = [Math.cos(view.lat * RAD), Math.sin(view.lat * RAD)];
    const lon = Math.atan2(x, c * z - s * y) / RAD + view.lon;
    return [
      ((((lon + 180) % 360) + 360) % 360) - 180,
      Math.asin(c * y + s * z) / RAD,
    ] as const;
  }

  /** The view with a country in the middle, far enough over the top for a landmark to stand up against the sky. */
  function aim({ centre: [x, y, z], reach }: GlobeCountry) {
    const base = restRadius();
    const wanted = (small() ? 92 : 170) / Math.sin(Math.min(60, reach) * RAD);
    const r = Math.max(base * 0.92, Math.min(base * 1.55, wanted));
    const ground = height * GROUND;
    const apex = ground - (small() ? 74 : 118);
    const lat = (Math.asin(y) - Math.asin((apex + r - ground) / r)) / RAD;
    goal = { lon: Math.atan2(x, z) / RAD, lat, zoom: Math.log(r / base), apex };
  }

  function wake() {
    if (!scene || !visible || frame) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  }

  function select(code: string | null) {
    if (code === selected || (code && !country(code))) return;
    selected = code;
    freeUntil = 0;
    if (code) aim(country(code)!);
    setHover(null);
    onSelect(code);
    wake();
  }

  function setHover(code: string | null) {
    if (hover === code) return;
    hover = code;
    if (code)
      tip.textContent =
        (names.get(code) ?? code) +
        (code === locationCode ? " · Here now" : "");
    tip.toggleAttribute("data-on", !!code && code !== selected);
    canvas.toggleAttribute("data-over", !!code);
    wake();
  }

  function pick(x: number, y: number, slack: number) {
    if (!scene) return null;
    const point = unproject(x, y);
    const under =
      point && scene.countries.find(({ mask }) => contains(mask, ...point));
    if (under) return under.code;
    let best = slack * slack;
    let nearest: string | null = null;
    const { lights, countries } = scene;
    for (let i = 0; i < lights.length; i += STRIDE) {
      const index = lights[i + 6]!;
      const [px, py, depth] = project([
        lights[i]!,
        lights[i + 1]!,
        lights[i + 2]!,
      ]);
      const distance = (px - x) ** 2 + (py - y) ** 2;
      if (depth > 0.02 && distance < best) {
        best = distance;
        nearest = countries[index]!.code;
      }
    }
    return nearest;
  }

  const spot = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top] as const;
  };

  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button || held) return;
      held = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        moved: 0,
        at: performance.now(),
        touch: event.pointerType !== "mouse",
      };
      canvas.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (!held) {
        if (event.pointerType === "mouse") setHover(pick(...spot(event), 8));
        return;
      }
      if (event.pointerId !== held.id) return;
      const dx = event.clientX - held.x;
      const dy = event.clientY - held.y;
      if (held.moved < 5) {
        held.moved += Math.abs(dx) + Math.abs(dy);
        if (held.moved < 5) return;
        speed.lon = speed.lat = 0;
        canvas.toggleAttribute("data-held", true);
        setHover(null);
      }
      const now = performance.now();
      const elapsed = Math.max(0.004, (now - held.at) / 1000);
      const scale = 1 / radius() / RAD;
      // Match the local speed of the surface, limiting acceleration near the limb.
      const [px, py] = spot(event);
      const point = unproject(px, py);
      const latitude = (point?.[1] ?? view.lat) * RAD;
      const offset = ((point?.[0] ?? view.lon) - view.lon) * RAD;
      const lon =
        (-dx * scale) / Math.max(0.4, Math.cos(latitude) * Math.cos(offset));
      const lat =
        (dy * scale) / Math.max(0.5, Math.cos(latitude - view.lat * RAD));
      view.lon += lon;
      view.lat += lat;
      speed.lon += (lon / elapsed - speed.lon) * 0.35;
      speed.lat += (lat / elapsed - speed.lat) * 0.35;
      Object.assign(held, { x: event.clientX, y: event.clientY, at: now });
      freeUntil = Infinity;
      wake();
    },
    { signal },
  );
  const release = (event: PointerEvent) => {
    if (!held || event.pointerId !== held.id) return;
    const { moved, at, touch } = held;
    held = null;
    canvas.toggleAttribute("data-held", false);
    if (moved < 5) {
      if (event.type !== "pointerup") return;
      const code = pick(...spot(event), touch ? 22 : 10);
      select(code === selected ? null : code);
    } else {
      if (performance.now() - at > 90) speed.lon = speed.lat = 0;
      speed.lon = Math.max(-220, Math.min(220, speed.lon));
      speed.lat = Math.max(-220, Math.min(220, speed.lat));
      freeUntil = performance.now() + RETURN_AFTER_MS;
    }
    wake();
  };
  canvas.addEventListener("pointerup", release, { signal });
  canvas.addEventListener("pointercancel", release, { signal });
  canvas.addEventListener("pointerleave", () => held || setHover(null), {
    signal,
  });
  document.addEventListener(
    "keydown",
    (event) => event.key === "Escape" && select(null),
    { signal },
  );
  calm.addEventListener("change", wake, { signal });

  function spring(axis: Axis, to: number, stiffness: number, dt: number) {
    speed[axis] +=
      (stiffness * stiffness * (to - view[axis]) -
        2 * stiffness * speed[axis]) *
      dt;
    view[axis] += speed[axis] * dt;
  }

  /** Moves the view on. Returns whether anything but the slow sway is happening. */
  function move(now: number, dt: number) {
    const still = calm.matches;
    const free = !!held || now < freeUntil;
    if (free) {
      if (!held) {
        const drag = Math.exp(-dt / 0.36);
        view.lon += speed.lon * dt;
        view.lat += speed.lat * dt;
        speed.lon *= drag;
        speed.lat *= drag;
      }
      // Only the upper part of the sphere is visible. Bring the south pole up to landmark height.
      const r = radius();
      const low = -90 - Math.asin((view.apex + r - height * GROUND) / r) / RAD;
      view.lat = Math.max(low, Math.min(62, view.lat));
      const away = selected && country(selected);
      if (away && turn(away.centre)[2] < 0.04) {
        const until = freeUntil;
        select(null);
        freeUntil = until;
      }
      return true;
    }
    if (!selected && !still) sway += dt;
    const to = selected
      ? goal
      : {
          ...rest(),
          lon: REST_LON + (still ? 0 : SWAY * Math.sin(sway * 0.075)),
        };
    view.lon -= 360 * Math.round((view.lon - to.lon) / 360);
    if (still) {
      Object.assign(view, to);
      for (const axis of axes) speed[axis] = 0;
      return false;
    }
    const stiffness = freeUntil ? 1.5 : selected ? 3.6 : 2.6;
    for (const axis of axes) spring(axis, to[axis], stiffness, dt);
    return (
      Math.abs(to.lon - view.lon) > (selected ? 0.03 : 1) ||
      Math.abs(to.lat - view.lat) > 0.03 ||
      Math.abs(to.zoom - view.zoom) > 0.001 ||
      Math.abs(to.apex - view.apex) > 0.1 ||
      Math.abs(speed.lon) > 1.2
    );
  }

  function raise(code: string) {
    const entry: NonNullable<typeof standing> = {
      code,
      art: null,
      risen: 0,
      drawn: -1,
    };
    standing = entry;
    const room = {
      width: Math.min(width - 32, 460),
      height: height * GROUND - 6,
    };
    createLandmark(code, country(code)!.planned, room).then(
      (art) => {
        if (standing !== entry) return;
        entry.art = art;
        Object.assign(plinth.style, {
          width: `${art.width}px`,
          height: `${art.height}px`,
        });
        plinth.style.transformOrigin = `${art.foot}px 100%`;
        shaft.replaceChildren(art.canvas);
        wake();
      },
      // No drawing to show; the country still lights up.
      () => undefined,
    );
  }

  /** Sinks the last landmark, then brings up the next. Returns whether one is on the move. */
  function build(dt: number) {
    if (standing && standing.code !== selected) {
      standing.risen = calm.matches ? 0 : standing.risen - dt / 0.3;
      if (standing.risen <= 0 || !standing.art) {
        standing = null;
        shaft.replaceChildren();
      }
    }
    if (!standing && selected) raise(selected);
    if (!standing) return false;
    const { art, code } = standing;
    if (!art) return true;

    // It waits for the ground to come round first.
    const ready =
      Math.abs(goal.lat - view.lat) + Math.abs(goal.lon - view.lon) < 14 ||
      standing.risen > 0;
    if (code === selected && ready)
      standing.risen = calm.matches
        ? 1
        : Math.min(1, standing.risen + dt / 1.5);
    if (standing.risen !== standing.drawn) art.draw(standing.risen);
    standing.drawn = standing.risen;

    const centre = country(code)!.centre;
    const [x, y] = project(centre);
    const [nx, ny] = turn(centre);
    const lean = Math.atan2(nx, ny);
    // Seen from above it foreshortens, like anything else standing on a globe.
    const tall = Math.min(1, Math.hypot(nx, ny) / 0.75);
    const up = 1 - (1 - Math.min(1, standing.risen * 1.5)) ** 3;
    plinth.style.transform = `translate(${x - art.foot}px,${y - art.height}px) rotate(${lean}rad) scaleY(${tall})`;
    plinth.style.setProperty("--risen", String(up));
    shaft.style.transform = `translateY(${(1 - up) * 101}%)`;
    return code !== selected || standing.risen < 1;
  }

  function tick(now: number) {
    frame = 0;
    if (!scene) return;
    const gap = now - last;
    // Nothing but the slow sway is happening: half rate is plenty.
    if (last && quiet > 20 && gap < 30) {
      frame = requestAnimationFrame(tick);
      return;
    }
    const dt = last ? Math.min(0.05, gap / 1000) : 0.016;
    last = now;
    clock += dt;
    const still = calm.matches;
    if (ignite < 1.2 && (arrived || still))
      ignite = still ? 1.2 : ignite + dt / 1.9;

    let busy = move(now, dt);
    const ease = still ? 1 : 1 - Math.exp(-dt * 6);
    hush += ((selected ? 0.5 : 1) - hush) * ease;
    scene.countries.forEach(({ code, planned }, i) => {
      const wanted =
        code === selected
          ? planned
            ? 2.4
            : 1.6
          : code === hover
            ? 1.5
            : selected
              ? 0.42
              : 1;
      const outline = code === selected ? 0.36 : code === hover ? 0.28 : 0;
      if (Math.abs(wanted - level[i]!) > 0.01) busy = true;
      level[i]! += (wanted - level[i]!) * ease;
      ring[i]! += (outline - ring[i]!) * ease;
    });
    if (build(dt)) busy = true;
    draw();
    if (locationPoint) {
      const [x, y, depth] = project(locationPoint);
      cityLabel.hidden = !!hover && hover !== locationCode;
      marker.hidden = !!selected || depth < 0.1 || y > height * 0.88;
      marker.style.transform = `translate(${x}px,${y}px)`;
    }
    if (hover && hover !== selected) {
      const [x, y, depth] = project(country(hover)!.centre);
      tip.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-50%)`;
      tip.style.visibility = depth > 0.05 ? "" : "hidden";
    }
    quiet = busy || ignite < 1.2 ? 0 : quiet + 1;
    if (visible && (busy || !still)) frame = requestAnimationFrame(tick);
  }

  function draw() {
    const gl = context!;
    const { sphere, lights, outline } = programs!;
    const r = radius();
    const begin = ({ program, uniforms, vao }: Program) => {
      gl.useProgram(program);
      gl.uniform2f(uniforms.S!, canvas.width, canvas.height);
      gl.uniform2f(uniforms.C!, width / 2, view.apex + r);
      gl.uniform1f(uniforms.R!, r);
      gl.uniform1f(uniforms.DP!, density);
      gl.uniform4f(
        uniforms.V!,
        Math.sin(view.lat * RAD),
        Math.cos(view.lat * RAD),
        view.lon * RAD,
        0,
      );
      gl.bindVertexArray(vao);
      return uniforms;
    };
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    const surface = begin(sphere);
    gl.uniform1i(surface.land!, 0);
    gl.uniform1i(surface.glow!, 1);
    gl.uniform1f(surface.G!, Math.min(1, ignite) * hush);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const border = begin(outline);
    scene!.countries.forEach((entry, i) => {
      if (ring[i]! < 0.01) return;
      gl.uniform1f(border.A!, ring[i]!);
      gl.drawArrays(gl.LINES, ...entry.outline);
    });

    const points = begin(lights);
    gl.uniform1f(points.T!, clock);
    gl.uniform1f(points.ON!, ignite);
    gl.uniform1f(points.Z!, Math.min(1.1, 0.5 * (r / 720) ** 1.3));
    if (level.length) gl.uniform1fv(points.K!, level);
    gl.drawArrays(gl.POINTS, 0, scene!.lights.length / STRIDE);
  }

  function resize() {
    const before = width;
    width = root.clientWidth;
    height = root.clientHeight;
    density = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    if (!scene) return;
    if (selected) aim(country(selected)!);
    else if (before !== width) view.apex = restApex();
    if (standing && before !== width) raise(standing.code);
    draw();
    wake();
  }

  async function build3d(gl: WebGL2RenderingContext) {
    const map = await loadMap();
    if (signal.aborted) return;
    geography = map;
    locate(locationCode, cityLabel.textContent ?? "");
    const prepared = prepare(map, trips);
    programs = {
      sphere: createProgram(
        gl,
        SPHERE_VERTEX,
        SPHERE_FRAGMENT,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        [["q", 2]],
      ),
      lights: createProgram(
        gl,
        lightsVertex(prepared.countries.length),
        LIGHTS_FRAGMENT,
        prepared.lights,
        [
          ["p", 3],
          ["a", 4],
          ["rank", 1],
        ],
      ),
      outline: createProgram(
        gl,
        OUTLINE_VERTEX,
        OUTLINE_FRAGMENT,
        prepared.outlines,
        [["p", 3]],
      ),
    };
    uploadTexture(gl, 0, prepared.land);
    uploadTexture(gl, 1, prepared.glow);
    level = new Float32Array(prepared.countries.length).fill(1);
    ring = new Float32Array(prepared.countries.length);
    scene = prepared;
    Object.assign(view, rest());
    resize();
    onReady();
  }

  const sizes = new ResizeObserver(resize);
  sizes.observe(root);
  const sight = new IntersectionObserver(
    ([entry]) => {
      visible = !!entry?.isIntersecting;
      // The lights come on as you arrive.
      if ((entry?.intersectionRatio ?? 0) > 0.34) arrived = true;
      if (visible) return wake();
      cancelAnimationFrame(frame);
      frame = 0;
    },
    { threshold: [0.02, 0.35] },
  );
  sight.observe(root);
  const approach = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      approach.disconnect();
      if (context) build3d(context).catch(() => signal.aborted || onFail());
      else onFail();
    },
    { rootMargin: "500px" },
  );
  approach.observe(root);
  canvas.addEventListener(
    "webglcontextlost",
    () => signal.aborted || onFail(),
    { signal },
  );

  return {
    select,
    locate,
    stop() {
      abort.abort();
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      approach.disconnect();
      scene = null;
      context?.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
      plinth.remove();
      tip.remove();
      marker.remove();
    },
  };
}
