/* The light on Home's search button: a border beam that breathes instead of travelling. A crisp 1px
 * line, a shallow glow either side of it, and eight colours that stay where they are and swell in turn.
 * After Beam (libraries.dev/beam), but measured along the real outline, so a wide button is lit as
 * evenly as a square one. The one decorative colour in the app: see DESIGN.md, Motion.
 *
 * It goes inside the button, under its words. Without WebGL 2 the button keeps its plain ring. */

import { useEffect, useRef } from 'react';
import { EFFECT, VERTEX } from './shader';
import './SearchGlow.css';

/** Room round the button for the light to fade out in, in px. Matches the inset in SearchGlow.css. */
const SPILL = 72;
/** 30 frames a second: it breathes too slowly to need more, and Home stays open all watch. */
const FRAME = 1000 / 30 - 2;
/** Where the breath starts, in seconds, and where it stays with reduced motion. */
const START = 6;

/** `--search-glow` is eight hex colours, in order round the edge. */
function colours(of: Element) {
  const list = getComputedStyle(of).getPropertyValue('--search-glow').match(/[0-9a-f]{6}/gi) ?? [];
  return new Float32Array(list.flatMap((hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)));
}

function paint(host: HTMLElement) {
  const button = host.parentElement!;
  const canvas = document.createElement('canvas'); // made here, so React's double mount gets a fresh context
  const gl = canvas.getContext('webgl2', { antialias: false });
  if (!gl) return;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, EFFECT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [uHalf, uRadius, uDpr, uTime, uLift, uPaper] = ['uHalf', 'uRadius', 'uDpr', 'uTime', 'uLift', 'uPaper'].map(at);
  gl.uniform3fv(at('uColours'), colours(host));
  gl.uniform1f(at('uSpill'), SPILL);
  const radius = parseFloat(getComputedStyle(button).borderRadius);
  host.append(canvas);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let [time, lift, last, drawn, frame] = [START, 1, performance.now(), '', 0];

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (now - last < FRAME) return;
    const dt = Math.min(0.1, (now - last) / 1000); // a tab left in the background carries on, it doesn't jump
    last = now;
    const lit = button.matches(':hover, :focus-visible') ? 1.3 : 1;
    if (still.matches) [time, lift] = [START, lit];
    else [time, lift] = [time + dt, lift + (lit - lift) * (1 - Math.exp(-dt * 7))];

    const [w, h, dpr] = [host.offsetWidth, host.offsetHeight, Math.min(2, devicePixelRatio)];
    const paper = document.documentElement.dataset.mnTheme === 'light';
    const look = [w, h, dpr, time, lift, paper].join();
    if (look === drawn) return; // with reduced motion there is nothing to redraw until one of these changes
    drawn = look;
    const [cw, ch] = [Math.round((w + SPILL * 2) * dpr), Math.round((h + SPILL * 2) * dpr)];
    if (canvas.width !== cw || canvas.height !== ch) {
      [canvas.width, canvas.height] = [cw, ch];
      gl.viewport(0, 0, cw, ch);
    }
    gl.uniform2f(uHalf, w / 2, h / 2);
    gl.uniform1f(uRadius, radius);
    gl.uniform1f(uDpr, dpr);
    gl.uniform1f(uTime, time);
    gl.uniform1f(uLift, lift);
    gl.uniform1f(uPaper, paper ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  frame = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(frame);
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}

export function SearchGlow() {
  const host = useRef<HTMLSpanElement>(null);
  useEffect(() => paint(host.current!), []);
  return <span className="hm-glow" ref={host} aria-hidden="true" />;
}
