import { BUILDINGS, FRAGMENT, VERTEX } from "./shader";
import { FAIR_WEATHER, skyAt, VIEW, type Weather } from "../../lib/sky";

type SkyInput = {
  date: () => Date;
  weather: () => Weather;
  festive: () => boolean;
  banner: () => string | null;
};

const FRAME_MS = 1000 / 30;
const BANNER_FLIGHT_S = 40;
const BANNER_EVERY_S = 90;

/**
 * Draws the scene into the canvas until stopped. Returns null when WebGL
 * isn't available, so the gradient behind the canvas stays.
 */
export function startSky(
  canvas: HTMLCanvasElement,
  input: SkyInput,
  onFirstFrame: () => void,
) {
  const gl = canvas.getContext("webgl", {
    antialias: false,
    alpha: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      console.warn(gl.getShaderInfoLog(shader));
    return shader;
  };
  const program = gl.createProgram()!;
  const shaders = [
    compile(gl.VERTEX_SHADER, VERTEX),
    compile(gl.FRAGMENT_SHADER, FRAGMENT),
  ];
  for (const shader of shaders) gl.attachShader(program, shader);
  gl.bindAttribLocation(program, 0, "aPos");
  gl.linkProgram(program);
  for (const shader of shaders) gl.deleteShader(shader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  // one triangle over the whole view
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const at = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform4fv(
    at("uB"),
    BUILDINGS.flatMap(([x, hw, h, kind]) => [x, hw, h, kind]),
  );
  gl.uniform1fv(
    at("uBz"),
    BUILDINGS.map((b) => b[4]),
  );
  gl.uniform1f(at("uFocus"), VIEW.width / 2 + 40);

  // The banner's words, drawn in the page's own font when they're first flown.
  let lettered: string | null = null;
  const text = gl.createTexture();
  const letter = (banner: string) => {
    const words = document.createElement("canvas");
    const ctx = words.getContext("2d")!;
    const font = `700 84px ${getComputedStyle(canvas).fontFamily}`;
    ctx.font = font;
    words.width = Math.ceil(ctx.measureText(banner).width + 96);
    words.height = 128;
    ctx.font = font;
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(banner, words.width / 2, 68);
    gl.bindTexture(gl.TEXTURE_2D, text);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1f(at("uBannerAspect"), words.width / words.height);
  };
  const ensureLettered = (banner: string) => {
    if (lettered === banner) return;
    lettered = banner;
    letter(banner);
    document.fonts.ready.then(() => lettered === banner && letter(banner));
  };
  let todays: string | null = null;

  // Smooth changes in the weather rather than jumping.
  let weather = { ...FAIR_WEATHER, ...input.weather() };
  const updateSky = (blend: number) => {
    const sky = skyAt(input.date());
    gl.uniform3fv(at("uTop"), sky.top);
    gl.uniform3fv(at("uHorizon"), sky.horizon);
    gl.uniform3fv(at("uGlow"), sky.glow);
    gl.uniform3fv(at("uLit"), sky.lit);
    gl.uniform3fv(at("uShade"), sky.shade);
    gl.uniform1f(at("uNight"), sky.night);
    gl.uniform3fv(at("uSunDir"), sky.sunDirection);
    gl.uniform3fv(at("uSun"), sky.sun);
    gl.uniform4fv(at("uMoon"), sky.moon);
    const target = input.weather();
    const ease = (from: number, to: number) => from + (to - from) * blend;
    weather = {
      ...target,
      cloud: ease(weather.cloud, target.cloud),
      rain: ease(weather.rain, target.rain),
      snow: ease(weather.snow, target.snow),
      fog: ease(weather.fog, target.fog),
    };
    gl.uniform1f(at("uCloud"), weather.cloud);
    gl.uniform1f(at("uRain"), weather.rain < 0.01 ? 0 : weather.rain);
    // at Christmas it snows, whatever the forecast says
    const festive = input.festive() ? 1 : 0;
    gl.uniform1f(at("uFestive"), festive);
    gl.uniform1f(
      at("uSnow"),
      Math.max(weather.snow < 0.01 ? 0 : weather.snow, festive * 0.4),
    );
    gl.uniform1f(at("uFog"), weather.fog);
    todays = input.banner();
  };
  updateSky(1);

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Start a little way in, so something is already on its way.
  const start = performance.now() - 8000;
  const timeUniform = at("uTime");
  const bannerUniform = at("uBanner");
  const elapsed = () => (performance.now() - start) / 1000;
  // On a day with its own banner it goes over every minute and a half; any
  // other time only when asked for.
  let flownAt = -Infinity;
  let asked = "";
  const bannerAt = (time: number) => {
    const across = (time - flownAt) / BANNER_FLIGHT_S;
    if (across >= 0 && across <= 1) return { across, words: asked };
    if (!todays) return null;
    if (reduced) return { across: 0.5, words: todays };
    const due = (time % BANNER_EVERY_S) / BANNER_FLIGHT_S;
    return due <= 1 ? { across: due, words: todays } : null;
  };
  const draw = () => {
    const time = reduced ? 8 : elapsed();
    const banner = bannerAt(time);
    if (banner) ensureLettered(banner.words);
    gl.uniform1f(timeUniform, time);
    gl.uniform1f(bannerUniform, banner?.across ?? -1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let first = true;
  const resize = () => {
    canvas.width = Math.max(
      1,
      Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.5)),
    );
    canvas.height = Math.max(
      1,
      Math.round(canvas.clientHeight * Math.min(devicePixelRatio, 1.5)),
    );
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(at("uRes"), canvas.width, canvas.height);
    draw();
    if (first) {
      first = false;
      requestAnimationFrame(onFirstFrame);
    }
  };
  const resizer = new ResizeObserver(resize);
  resizer.observe(canvas);

  let visible = true;
  const watcher = new IntersectionObserver(
    ([entry]) => (visible = entry?.isIntersecting ?? true),
  );
  watcher.observe(canvas);

  let frame = 0;
  let last = 0;
  let blendUntil = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (!visible || document.hidden || now - last < FRAME_MS - 2) return;
    last = now;
    if (now < blendUntil) updateSky(0.03);
    draw();
  };
  if (!reduced) frame = requestAnimationFrame(tick);
  const clock = setInterval(() => {
    updateSky(1);
    if (reduced) draw();
  }, 30_000);

  return {
    /** The time or weather changed: show it. */
    refresh(smooth = false) {
      if (smooth && !reduced) {
        blendUntil = performance.now() + 4000;
        updateSky(0.03);
      } else updateSky(1);
      draw();
    },
    /** Send a banner over now, unless one's already up there. */
    flyBanner(words: string) {
      if (reduced || bannerAt(elapsed())) return;
      asked = words;
      flownAt = elapsed();
    },
    stop() {
      cancelAnimationFrame(frame);
      clearInterval(clock);
      resizer.disconnect();
      watcher.disconnect();
      // Free what we made, but keep the context: the canvas may be drawn
      // into again (React mounts effects twice in development).
      gl.deleteBuffer(buffer);
      gl.deleteTexture(text);
      gl.deleteProgram(program);
    },
  };
}
