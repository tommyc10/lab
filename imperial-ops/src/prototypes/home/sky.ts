/* The sky and the glass, painted together in WebGL so the glass can really bend the sky.
 * First pass: a gradient, drifting cloud, and a sun or moon, into a texture. Second pass: that
 * texture with stars, and every [data-glass] element drawn over it as a slab of glass.
 * Skies ease from one to the next. Reduced motion gets a still sky and glass that doesn't move. */

import type { Time } from './data';

type RGB = [number, number, number];
interface Sky {
  top: RGB;
  mid: RGB;
  low: RGB;
  sun: RGB;
  lit: RGB;
  shade: RGB;
  /** Across, up (0 is the bottom), size of the glow, stars. */
  place: [number, number, number, number];
  cover: number;
}

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
const sky = (top: string, mid: string, low: string, sun: string, lit: string, shade: string, place: Sky['place'], cover: number): Sky => ({
  top: hex(top), mid: hex(mid), low: hex(low), sun: hex(sun), lit: hex(lit), shade: hex(shade), place, cover,
});

const SKIES: Record<'dark' | 'light', Record<Time, Sky>> = {
  dark: {
    Morning: sky('#1f3d63', '#456a90', '#d8a58c', '#ffd6a8', '#e3c4b8', '#54708f', [0.3, 0.36, 0.5, 0], 0.53),
    Afternoon: sky('#17467c', '#33699d', '#8db4cf', '#fff1cf', '#cfdfec', '#4d7aa5', [0.8, 0.86, 0.42, 0], 0.53),
    Evening: sky('#25264f', '#5f3f66', '#e78e5c', '#ffb070', '#ee9a78', '#4d385f', [0.74, 0.3, 0.55, 0.25], 0.55),
    Night: sky('#050916', '#0c1830', '#223a5c', '#cfdcf5', '#33496f', '#0d1730', [0.8, 0.8, 0.4, 1], 0.46),
  },
  light: {
    Morning: sky('#b4d2ea', '#dbe6ec', '#fcdcc4', '#fff0d4', '#ffffff', '#c3d3e0', [0.3, 0.36, 0.55, 0], 0.55),
    Afternoon: sky('#8fc2ee', '#bddcf4', '#eaf3f7', '#fffbe8', '#ffffff', '#bcd2e4', [0.8, 0.86, 0.45, 0], 0.55),
    Evening: sky('#b3b2dc', '#e6bfc8', '#ffd0a2', '#ffe2b4', '#ffe9dc', '#c7a8c0', [0.74, 0.3, 0.55, 0], 0.56),
    Night: sky('#93a6cd', '#b4c1de', '#d8deec', '#ffffff', '#cdd6ea', '#8d9fc4', [0.8, 0.8, 0.4, 0.6], 0.5),
  },
};
const STORM = { dark: hex('#2f3743'), light: hex('#b9c1cb') };

const mix = (a: RGB, b: RGB, t: number) => a.map((v, i) => v + (b[i]! - v) * t) as RGB;

/** One list of numbers per sky, so easing between two is one loop. */
function numbers(theme: 'dark' | 'light', time: Time, clouded: boolean): number[] {
  const s = SKIES[theme][time];
  const grey = STORM[theme];
  const by = (c: RGB, t: number) => (clouded ? mix(c, grey, t) : c);
  return [
    ...by(s.top, 0.6), ...by(s.mid, 0.6), ...by(s.low, 0.5), ...by(s.sun, 0.55), ...by(s.lit, 0.45), ...by(s.shade, 0.7),
    ...(clouded ? [s.place[0], s.place[1], s.place[2] * 0.7, 0] : s.place), clouded ? 0.8 : s.cover, clouded ? 0 : Number(time === 'Night'),
  ];
}

const VERTEX = `attribute vec2 p; varying vec2 uv; void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FRAGMENT = `
precision highp float;
varying vec2 uv;
uniform vec2 size;
uniform float t, night;
uniform vec3 top, mid, low, sun, lit, shade;
uniform vec4 place;
uniform float cover;

float hash(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; }
  return v;
}
float cloud(vec2 p) {
  vec2 bend = vec2(fbm(p * .7 + t * .006), fbm(p * .7 + 9.2));
  return smoothstep(.98 - cover, 1.2 - cover * .82, fbm(p + bend * 1.25) + .06);
}

void main() {
  float wide = size.x / size.y;
  vec3 c = mix(low, mid, smoothstep(0., .52, uv.y));
  c = mix(c, top, smoothstep(.4, 1.05, uv.y));

  vec2 away = vec2((uv.x - place.x) * wide, uv.y - place.y);
  float near = exp(-dot(away, away) / (place.z * place.z));
  c += (1. - c) * sun * (near * mix(.2, .16, night) + (1. - night) * exp(-length(away) * 5.5) * .55);
  float disc = length(away);
  c = mix(c, sun, night * smoothstep(.034, .0315, disc) * (.8 + .2 * smoothstep(.2, .8, fbm(away * 42. + 3.))));
  c += night * sun * exp(-disc * 11.) * .22;

  // The clouds lie on a ceiling, so they shrink and flatten towards the horizon.
  float far = 1. / (uv.y * .9 + .42);
  vec2 p = vec2((uv.x - .5) * wide * far * 1.5 + t * .011, far * 3.1);
  float d = cloud(p);
  float toSun = cloud(p + normalize(vec2(place.x - uv.x, .35)) * .22);
  vec3 body = mix(lit, shade, clamp(.25 + (toSun - d) * .5 + d * .55, 0., 1.));
  body = mix(body, sun, near * .35 * (1. - d * .6));
  d *= .9 * smoothstep(-.1, .3, uv.y);
  c = mix(c, body, d);

  c += (hash(gl_FragCoord.xy + fract(t)) - .5) / 160.;
  gl_FragColor = vec4(c, d);
}`;

/** The most pieces of glass on the page at once. */
const SLABS = 8;

const GLASS = `
precision highp float;
varying vec2 uv;
uniform sampler2D sky;
uniform vec2 size;    // CSS pixels
uniform float t, stars, dark;
uniform vec2 light;   // which way the light comes from
uniform vec4 box[${SLABS}];   // centre, half size
uniform vec4 feel[${SLABS}];  // corner radius, lift, how much is there, tint

float hash(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

vec3 look(vec2 p) {
  vec4 s = texture2D(sky, p / size);
  vec2 cell = floor(p / 3.);
  float h = hash(cell);
  float star = step(.9968, h) * smoothstep(.5, .05, length(fract(p / 3.) - .5)) * (.6 + .4 * sin(t * (.5 + h * 1.5) + h * 900.));
  return s.rgb + star * stars * (1. - s.a) * smoothstep(.1, .6, p.y / size.y) * vec3(.8, .88, 1.);
}
vec3 frost(vec2 p, float r) {
  vec3 c = texture2D(sky, p / size).rgb * 2.;
  for (int i = 0; i < 8; i++) { float a = float(i) * .7854; c += texture2D(sky, (p + vec2(cos(a), sin(a)) * r) / size).rgb; }
  return c / 10.;
}
float slab(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec2 outward(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r, s = vec2(p.x < 0. ? -1. : 1., p.y < 0. ? -1. : 1.);
  if (q.x > 0. && q.y > 0.) return s * normalize(q);
  return q.x > q.y ? vec2(s.x, 0.) : vec2(0., s.y);
}

void main() {
  vec2 p = uv * size;
  vec3 c = look(p);

  for (int i = 0; i < ${SLABS}; i++) {
    vec4 f = feel[i];
    if (f.z < .004) continue;
    vec2 at = p - box[i].xy, b = box[i].zw + f.y * 4.;
    float r = min(f.x + f.y * 4., min(b.x, b.y));
    float d = slab(at, b, r);
    if (d > 48.) continue;

    // A soft shadow falls a little below, deeper as the slab lifts.
    float under = slab(at + vec2(0., 8. + f.y * 6.), b, r);
    c *= 1. - (dark > .5 ? .26 : .1) * f.z * exp(-max(under, 0.) / (13. + f.y * 8.)) * smoothstep(-1., 1., d);
    if (d > 1.) continue;

    float deep = max(-d, 0.);
    vec2 n = outward(at, b, r);
    // The rounded edge is a lens: the nearer the rim, the further in it looks.
    float edge = pow(clamp(1. - deep / (26. + f.y * 12.), 0., 1.), 2.4);
    float bend = edge * (58. + f.y * 34.);
    vec2 to = p - n * bend - at * .03;
    // Colours part a little where the bend is strongest.
    vec3 through = vec3(frost(to - n * bend * .16, 5.).r, frost(to, 5.).g, frost(to + n * bend * .16, 5.).b);
    through += (look(to) - texture2D(sky, to / size).rgb) * .7 * step(edge, .02);
    float grey = dot(through, vec3(.299, .587, .114));
    through = mix(vec3(grey), through, 1.3);

    vec3 body = dark > .5 ? vec3(.035, .05, .09) : vec3(1.);
    vec3 g = mix(through, body, f.w * (1. - edge * .32) - f.y * .05);
    g += edge * (dark > .5 ? .05 : .02);

    // The rim: a hairline, brightest facing the light and again on the far corner.
    float facing = dot(n, light);
    float hair = smoothstep(1.05, .15, abs(deep - .7));
    float glow = .07 + .92 * pow(max(facing, 0.), 2.5) + .55 * pow(max(-facing, 0.), 3.);
    // On pale skies white has nothing to shine against, so a trace of shade sits under it.
    if (dark < .5) g -= smoothstep(5., 0., deep) * .07 * (1. - .6 * max(facing, 0.));
    g += hair * glow * (dark > .5 ? .72 : 1.);
    // Light carried round just inside the rim.
    g += pow(clamp(1. - deep / 9., 0., 1.), 2.) * pow(max(facing, 0.), 2.) * .1;

    c = mix(c, g, smoothstep(.6, -.6, d) * f.z);
  }

  c += (hash(gl_FragCoord.xy + fract(t)) - .5) / 200.;
  gl_FragColor = vec4(c, 1.);
}`;

const COLOURS = ['top', 'mid', 'low', 'sun', 'lit', 'shade'] as const;

function build(gl: WebGLRenderingContext, fragment: string, names: readonly string[]) {
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'p');
  gl.linkProgram(program);
  return { program, at: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)])) };
}

/** How far a slab is lifted and how much of it is there, each easing to where it should be. */
interface Slab {
  lift: number;
  speed: number;
  born: number;
}

export function paintSky(canvas: HTMLCanvasElement) {
  const root = canvas.parentElement!;
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  // No WebGL: a CSS gradient and plain blurred glass show instead.
  if (!gl) {
    canvas.hidden = true;
    root.dataset.plain = '';
    return { show() {}, stop() {} };
  }

  const air = build(gl, FRAGMENT, ['size', 't', 'night', 'place', 'cover', ...COLOURS]);
  const glass = build(gl, GLASS, ['sky', 'size', 't', 'stars', 'dark', 'light', 'box', 'feel']);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const [name, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ] as const)
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  const buffer = gl.createFramebuffer();

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const solid = matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more)');
  const slabs = new WeakMap<Element, Slab>();
  let from: number[] = [];
  let now: number[] = [];
  let to: number[] = [];
  let dark = true;
  let changed = 0;
  let skyDrawn = -1e9;
  let last = 0;
  let busyUntil = 0;
  let frame = 0;
  let airSize = [0, 0];
  // The light leans towards the pointer.
  let lean = 0;
  let leanTo = 0;

  const drawAir = (ms: number, w: number, h: number) => {
    const k = still.matches ? 1 : Math.min(1, (ms - changed) / 1400);
    const e = k * k * (3 - 2 * k);
    now = to.map((v, i) => from[i]! + (v - from[i]!) * e);
    // Soft shapes don't need every pixel.
    const scale = Math.min(1, 1200 / w);
    const [aw, ah] = [Math.round(w * scale), Math.round(h * scale)];
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    if (airSize[0] !== aw || airSize[1] !== ah) {
      airSize = [aw, ah];
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, aw, ah, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    }
    gl.viewport(0, 0, aw, ah);
    gl.useProgram(air.program);
    gl.uniform2f(air.at.size!, aw, ah);
    gl.uniform1f(air.at.t!, still.matches ? 40 : 40 + ms / 1000);
    COLOURS.forEach((name, i) => gl.uniform3fv(air.at[name]!, now.slice(i * 3, i * 3 + 3)));
    gl.uniform4fv(air.at.place!, now.slice(18, 22));
    gl.uniform1f(air.at.cover!, now[22]!);
    gl.uniform1f(air.at.night!, now[23]!);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const drawGlass = (ms: number, step: number, w: number, h: number) => {
    const box = new Float32Array(SLABS * 4);
    const feel = new Float32Array(SLABS * 4);
    const home = canvas.getBoundingClientRect();
    [...root.querySelectorAll<HTMLElement>('[data-glass]')].slice(0, SLABS).forEach((el, i) => {
      let s = slabs.get(el);
      if (!s) slabs.set(el, (s = { lift: 0, speed: 0, born: ms + i * 45 }));
      const want = el.matches(':active') ? -0.9 : el.matches('a:hover, a:focus-visible') ? 1 : 0;
      if (still.matches) s.lift = want > 0 ? 0.4 : 0;
      else {
        // A light spring, so it swells a touch past where it settles.
        s.speed += ((want - s.lift) * 210 - s.speed * 19) * step;
        s.lift += s.speed * step;
        if (Math.abs(want - s.lift) + Math.abs(s.speed) > 0.004) busyUntil = ms + 100;
      }
      const there = still.matches ? 1 : Math.max(0, Math.min(1, (ms - s.born) / 520));
      if (there < 1) busyUntil = ms + 100;
      const r = el.getBoundingClientRect();
      box.set([r.left - home.left + r.width / 2, h - (r.top - home.top + r.height / 2), r.width / 2, r.height / 2], i * 4);
      const tint = solid.matches ? 0.94 : Number(getComputedStyle(el).getPropertyValue('--tint')) || 0.5;
      feel.set([parseFloat(getComputedStyle(el).borderTopLeftRadius), s.lift, 1 - (1 - there) ** 3, tint], i * 4);
    });
    lean += (leanTo - lean) * Math.min(1, step * 5);

    // Sharp enough for a hairline, within what a laptop can fill at 60 frames.
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(6e6 / (w * h)));
    const [cw, ch] = [Math.round(w * scale), Math.round(h * scale)];
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cw, ch);
    gl.useProgram(glass.program);
    gl.uniform2f(glass.at.size!, w, h);
    gl.uniform1f(glass.at.t!, still.matches ? 40 : 40 + ms / 1000);
    gl.uniform1f(glass.at.stars!, now[21]!);
    gl.uniform1f(glass.at.dark!, dark ? 1 : 0);
    gl.uniform2f(glass.at.light!, Math.cos(2.25 - lean), Math.sin(2.25 - lean));
    gl.uniform4fv(glass.at.box!, box);
    gl.uniform4fv(glass.at.feel!, feel);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const draw = (ms: number) => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h || !to.length) return;
    const step = Math.min(0.033, (ms - last) / 1000);
    last = ms;
    if (still.matches || ms - skyDrawn > 32) {
      skyDrawn = ms;
      drawAir(ms, w, h);
    }
    drawGlass(ms, step, w, h);
  };

  // The sky drifts at 30 frames a second. Glass that's moving gets every frame.
  const loop = (ms: number) => {
    if (ms < busyUntil || ms - last > 32) draw(ms);
    frame = requestAnimationFrame(loop);
  };
  const start = () => {
    cancelAnimationFrame(frame);
    if (still.matches) draw(performance.now());
    else frame = requestAnimationFrame(loop);
  };
  const stir = () => {
    busyUntil = performance.now() + 200;
    if (still.matches) requestAnimationFrame(draw);
  };
  const follow = (e: PointerEvent) => {
    leanTo = (e.clientX / innerWidth - 0.5) * 0.9;
    stir();
  };
  const off = new AbortController();
  const { signal } = off;
  still.addEventListener('change', start, { signal });
  solid.addEventListener('change', stir, { signal });
  window.addEventListener('resize', stir, { signal });
  window.addEventListener('pointermove', follow, { signal, passive: true });
  for (const type of ['pointerdown', 'pointerup', 'focusin', 'focusout', 'scroll']) root.addEventListener(type, stir, { signal, capture: true, passive: true });

  return {
    show(theme: 'dark' | 'light', time: Time, clouded: boolean) {
      to = numbers(theme, time, clouded);
      from = now.length ? now : to;
      dark = theme === 'dark';
      changed = performance.now();
      start();
    },
    stop() {
      cancelAnimationFrame(frame);
      off.abort();
    },
  };
}
