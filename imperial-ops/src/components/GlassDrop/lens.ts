/* Draws the drop: a clear lens over a picture of the words beneath it (picture.ts), in WebGL.
 *
 * The middle of the glass magnifies a little and stays sharp. Only a narrow band inside the rim bends:
 * it shows what is just outside the glass, then folds back on itself, and it bends blue more than red,
 * which is where the colour at the edge comes from. */

import { SHARPER } from './picture';

const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
uniform vec2 size;      // the canvas, in CSS pixels, like every length here
uniform float dpr;
uniform vec4 box;       // the drop's middle, and half its width and height
uniform float radius;
uniform float swell;    // 0 is the resting chip, 1 is full glass
uniform float zoom;
uniform vec4 chip;      // the chip's colour, and how strong its edge is
uniform vec4 fill;      // the same two for the glass
uniform vec3 rim;
uniform float alpha;
uniform vec4 from;      // the option it left and the one it's going to (left, top, right, bottom),
uniform vec4 to;        // and how brightly each is lit
uniform vec2 lit;
uniform sampler2D dim;  // every option as it looks unchosen
uniform sampler2D bright; // and as it looks chosen

float within(vec2 at, vec4 r) {
  vec2 inside = step(r.xy, at) * step(at, r.zw);
  return inside.x * inside.y;
}

vec4 words(vec2 at) {
  float glow = max(within(at, from) * lit.x, within(at, to) * lit.y);
  vec2 uv = at / size;
  return mix(texture2D(dim, uv), texture2D(bright, uv), glow);
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr;
  vec2 off = at - box.xy;
  vec2 corner = abs(off) - box.zw + radius;
  float outside = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - radius;
  float shape = clamp(0.5 - outside * dpr, 0.0, 1.0);
  if (shape <= 0.0) { gl_FragColor = vec4(0.0); return; }

  // Which way is out, from the nearest point of the rim.
  vec2 out_ = corner.x > 0.0 && corner.y > 0.0 ? normalize(corner)
    : corner.x > corner.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  out_ *= vec2(off.x < 0.0 ? -1.0 : 1.0, off.y < 0.0 ? -1.0 : 1.0);

  float band = radius * 0.5; // narrower than a chip's padding, so at rest its own words are clear
  float edge = clamp(1.0 + outside / band, 0.0, 1.0);
  float bend = sin(edge * sqrt(edge) * 3.14159) * band * 0.5 * swell;

  vec2 seen = box.xy + off / zoom;
  vec3 ground = mix(chip.rgb, fill.rgb, swell);
  vec3 colour = vec3(0.0);
  vec3 total = vec3(0.0);
  for (int i = 0; i < 9; i++) {
    float t = float(i) / 8.0;
    vec3 share = max(vec3(0.0), 1.0 - abs(t - vec3(0.12, 0.5, 0.88)) * 2.4);
    vec4 word = words(seen + out_ * bend * (0.7 + 0.6 * t));
    colour += share * (ground * (1.0 - word.a) + word.rgb);
    total += share;
  }
  colour /= total;

  // One crisp pixel of rim, brightest top left, where the light lands, and bottom right, where it leaves.
  float line = clamp(1.0 - abs(outside + 0.5) * min(dpr, 2.0) + 0.5, 0.0, 1.0);
  float facing = dot(out_, normalize(vec2(-0.62, -0.78)));
  float light = facing * facing * facing * facing * (facing > 0.0 ? 1.0 : 0.8);
  float strength = mix(chip.a, fill.a * (0.24 + 0.76 * light), swell);
  colour = mix(colour, rim, line * strength);

  gl_FragColor = vec4(colour, 1.0) * shape * alpha;
}`;

type Vec = readonly number[];

export interface Drop {
  box: Vec;
  radius: number;
  swell: number;
  zoom: number;
  chip: Vec;
  fill: Vec;
  rim: Vec;
  alpha: number;
  from: Vec;
  to: Vec;
  lit: Vec;
}

export interface Lens {
  /** The words under the glass, unchosen and chosen, each the size of the canvas. */
  picture(dim: HTMLCanvasElement, bright: HTMLCanvasElement): void;
  draw(drop: Drop): void;
  lost(): boolean;
}

/** Null where there's no WebGL. The choice is then simply there, with no drop. */
export function createLens(canvas: HTMLCanvasElement): Lens | null {
  const gl = canvas.getContext('webgl', { antialias: false });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'p');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  // One triangle that covers the canvas.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const textures = ['dim', 'bright'].map((name, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
    return unit;
  });

  const places = new Map<string, WebGLUniformLocation | null>();
  const set = (name: string, value: number | Vec) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    const v = typeof value === 'number' ? [value] : value;
    gl[`uniform${v.length as 1 | 2 | 3 | 4}fv`](places.get(name)!, v as number[]);
  };

  // Drawing once now, with nothing to show, saves the first drop from waiting for the graphics card.
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  return {
    picture(...layers) {
      const [width, height] = [layers[0].width / SHARPER, layers[0].height / SHARPER].map(Math.round);
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      gl.viewport(0, 0, width, height);
      for (const unit of textures) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layers[unit]);
      }
      set('dpr', devicePixelRatio);
      set('size', [width / devicePixelRatio, height / devicePixelRatio]);
    },
    draw(drop) {
      for (const [name, value] of Object.entries(drop)) set(name, value);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    lost: () => gl.isContextLost(),
  };
}
