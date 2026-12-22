/* What SearchGlow draws, for every pixel in and round the button. */

export const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2[3](vec2(-1), vec2(3, -1), vec2(-1, 3))[gl_VertexID], 0, 1); }`;

export const EFFECT = `#version 300 es
precision highp float;
uniform vec2 uHalf;
uniform float uRadius, uSpill, uDpr, uTime, uLift, uPaper;
uniform vec3 uColours[8];
out vec4 outColor;
const float PI = 3.14159265, TAU = 6.2831853;

// Distance from the button's outline in px, minus inside.
float outline(vec2 p) {
  vec2 q = abs(p) - uHalf + uRadius;
  return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - uRadius;
}

// How far round the outline the nearest point is, 0 to 1, anticlockwise from the middle of the right side.
float around(vec2 p) {
  vec2 straight = uHalf - uRadius, q = abs(p), e = q - straight;
  float arc = uRadius * PI * .5, quarter = straight.x + straight.y + arc, s;
  if (e.x > 0. && e.y > 0.) s = straight.y + uRadius * atan(e.y, e.x);
  else if (e.x > e.y) s = min(q.y, straight.y);
  else s = straight.y + arc + straight.x - min(q.x, straight.x);
  float total = p.x > 0. ? (p.y > 0. ? s : 4. * quarter - s) : (p.y > 0. ? 2. * quarter - s : 2. * quarter + s);
  return total / (4. * quarter);
}

// The eight colours in order, each melting into the next. They drift a little either way.
vec3 colour(float s) {
  float x = fract(s + .035 * sin(uTime * .5)) * 8.;
  int i = int(x);
  return mix(uColours[i], uColours[(i + 1) % 8], smoothstep(.15, .85, fract(x)));
}

float grain(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 p = gl_FragCoord.xy / uDpr - uHalf - uSpill;
  float d = outline(p), s = around(p), deep = max(-d, 0.), far = max(d, 0.);

  // Two slow waves going round opposite ways. Where they meet, that stretch of the edge swells.
  float swell = .6 * (.5 + .5 * sin(s * TAU * 2. + uTime * 1.1)) + .4 * (.5 + .5 * sin(s * TAU * 3. - uTime * .8 + 2.));
  float depth = 6. + 13. * swell, reach = 8. + 14. * swell;

  float line = 1. - smoothstep(0., 1., abs(d + .5));
  // Gone by the middle, where the light from two sides would meet in a visible seam.
  float inside = smoothstep(.5, -.5, d) * exp(-deep * deep / (depth * depth)) * (1. - smoothstep(.3, .95, deep / uHalf.y));
  float outside = smoothstep(-.5, .5, d) * (.65 * exp(-far / (reach * .28)) + .35 * exp(-far / reach));
  vec3 light = colour(s) * (.08 + 1.05 * swell * swell * swell) * (1.35 * line + .5 * inside + .42 * outside) * uLift;

  vec2 room = uHalf + uSpill - abs(p);
  light = 1. - exp(-light * smoothstep(0., uSpill * .55, min(room.x, room.y)));

  // Light adds to a dark page. White paper has nothing to add to, so there it becomes ink: same hue, no white.
  float a = max(light.r, max(light.g, light.b));
  vec3 hue = light / max(a, 1e-4);
  float white = min(hue.r, min(hue.g, hue.b));
  vec4 ink = vec4((hue - white * .86) * a, a) * mix(.9, .62, white);
  outColor = mix(vec4(light, a), ink, uPaper) + (grain(gl_FragCoord.xy) - .5) / 255. * step(.004, a); // grain hides the banding
}`;
