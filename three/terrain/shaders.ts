/** Shared pieces. All colour work happens in display space, so palette values land as designed. */
const common = /* glsl */ `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float soft(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  // A little noise hides the steps between neighbouring dark tones.
  vec3 dither(float strength) { return vec3((hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 17.0) - 1.0) * strength / 255.0); }
`

const places = /* glsl */ `
  // Where a point sits across the approved screen: 0 at its left edge, 1 at its right.
  float across(vec3 w) { return 0.5 + (w.x / max(w.z, 0.2)) * (1374.0 / 1600.0); }
`

export const skyVertex = /* glsl */ `
  void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }
`

export const skyFragment = /* glsl */ `
  precision highp float;
  uniform vec4 uRect;      // part of the design on screen: x, y, width, height
  uniform vec2 uView;
  uniform vec2 uSunAt;
  uniform float uDay;      // 0 for the night scene, 1 for the day scene
  uniform float uSun;      // sunrise at night: 0 dark, 1 when the glow is up
  uniform float uNoon;     // sunrise by day: 0 first light, 1 full daylight
  uniform float uMist;
  uniform float uDrift;
  uniform float uHorizon;
  ${common}
  vec3 ramp(float r) {
    // The night glow, read off the approved home screen ring by ring.
    vec3 c = vec3(0.925, 0.640, 0.390);
    c = mix(c, vec3(0.839, 0.498, 0.282), smoothstep(0.0, 92.0, r));
    c = mix(c, vec3(0.702, 0.341, 0.165), smoothstep(74.0, 160.0, r));
    c = mix(c, vec3(0.514, 0.245, 0.124), smoothstep(140.0, 252.0, r));
    c = mix(c, vec3(0.352, 0.166, 0.108), smoothstep(228.0, 378.0, r));
    c = mix(c, vec3(0.215, 0.116, 0.090), smoothstep(350.0, 520.0, r));
    c = mix(c, vec3(0.102, 0.073, 0.070), smoothstep(470.0, 735.0, r));
    c = mix(c, vec3(0.055, 0.055, 0.059), smoothstep(680.0, 1080.0, r));
    return c;
  }
  vec3 nightSky(float r) {
    return mix(vec3(0.055, 0.055, 0.059), ramp(r + (1.0 - uSun) * 620.0), smoothstep(0.0, 0.25, uSun));
  }
  vec3 daySky(float r, float y) {
    vec3 c = mix(vec3(1.0, 0.612, 0.345), vec3(1.0, 0.655, 0.384), smoothstep(-80.0, 40.0, y));
    c = mix(c, vec3(1.0, 0.718, 0.463), smoothstep(20.0, 260.0, y));
    c = mix(c, vec3(1.0, 0.796, 0.58), smoothstep(230.0, 490.0, y));
    c = mix(c, vec3(1.0, 0.838, 0.632), smoothstep(470.0, 600.0, y));
    float glow = 0.96 * exp(-r / 62.0) * 0.45 + 0.62 * exp(-r * r / 52000.0) + 0.24 * exp(-r / 330.0);
    c = mix(c, vec3(1.0, 0.962, 0.868), clamp(glow * mix(0.55, 1.0, uNoon), 0.0, 1.0));
    // First light is deeper and redder, and strongest around the sun.
    vec3 early = c * mix(vec3(0.90, 0.58, 0.46), vec3(1.0, 0.86, 0.72), exp(-r / 420.0));
    return mix(early, c, uNoon);
  }
  void main() {
    vec2 at = uRect.xy + vec2(gl_FragCoord.x / uView.x, 1.0 - gl_FragCoord.y / uView.y) * uRect.zw;
    float r = length((at - uSunAt) * vec2(0.87, 1.04));
    vec3 c = uDay > 0.5 ? daySky(r, at.y) : nightSky(r);
    if (uMist > 0.0) {
      vec3 cloud = mix(vec3(0.155, 0.095, 0.082), vec3(0.72, 0.38, 0.20), exp(-r / 300.0)) * mix(0.35, 1.0, uSun);
      // Cloud tops, flattening towards the horizon.
      float below = max(0.0, at.y - uHorizon);
      float away = 330.0 / (below + 9.0);
      vec2 q = vec2((at.x - 800.0) / 330.0 * away + 7.0 + uDrift, away * 1.9);
      float tops = soft(q * 0.8) * 0.5 + soft(q * 1.9 + 3.0) * 0.27 + soft(q * 4.1 + 11.0) * 0.15 + soft(q * 8.7) * 0.08;
      cloud *= mix(1.0, 0.52 + 0.98 * smoothstep(0.25, 0.82, tops), smoothstep(4.0, 90.0, below));
      c = mix(c, cloud, smoothstep(uHorizon - 34.0, uHorizon + 26.0, at.y + (soft(vec2(at.x / 70.0 + uDrift, 2.0)) - 0.5) * 22.0));
    }
    gl_FragColor = vec4(c + dither(1.6), 1.0);
  }
`

/**
 * The rock is a finished painting, projected onto the mesh from the place it was painted from.
 * Seen from there it is exact, and small steps to the side show real depth.
 */
export const rockVertex = /* glsl */ `
  uniform vec4 uPainter;     // where the painting was made: right, up, into the scene, and the turn to the right
  uniform float uBack;       // moves the rock behind the lines and points that lie on it
  varying vec3 vWorld;
  varying vec3 vPaint;
  void main() {
    vWorld = vec3(position.x, position.y, -position.z);
    vec3 off = vWorld - uPainter.xyz;
    float c = cos(uPainter.w);
    float s = sin(uPainter.w);
    vec3 seen = vec3(off.x * c - off.z * s, off.y, off.x * s + off.z * c);
    vPaint = vec3(seen.x * 1374.0 + 800.0 * seen.z, -seen.y * 1374.0 + 560.0 * seen.z, seen.z);
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * eye;
    vec4 back = projectionMatrix * vec4(eye.xyz * (1.0 + uBack / length(eye.xyz)), 1.0);
    gl_Position.z = back.z / back.w * gl_Position.w;
  }
`

export const rockFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uRock;
  uniform vec4 uRockAt;      // the part of the design the painting covers
  uniform sampler2D uSkyline;
  uniform vec4 uSkylineAt;   // left edge, length, middle and range of the profile
  uniform sampler2D uGlow;   // light of the trail on the ground, and how far along the trail it comes from
  uniform vec4 uGlowAt;
  uniform vec4 uRect;
  uniform vec2 uView;
  uniform vec2 uSunAt;
  uniform vec3 uEye;
  uniform float uSolid;      // where rock starts, across the screen
  uniform float uFill;       // where the dark body of the wireframe starts
  uniform float uSpread;     // how wide the hand-over from lines to rock is
  uniform float uSpacing;
  uniform float uTrail;
  uniform float uPulse;
  uniform float uDay;
  uniform float uSun;
  uniform float uNoon;
  uniform float uMist;       // height of the cloud sea, 0 for none
  varying vec3 vWorld;
  varying vec3 vPaint;
  ${common}
  ${places}
  // The sun reaches the peaks first and the valley last.
  float reached(float sun, float high) {
    float start = (1.0 - high) * 0.55;
    return smoothstep(start, start + 0.45, sun);
  }
  // The painting without its sunlight: warm faces fall back to the grey of the shadows.
  vec3 unlit(vec3 c) {
    float warm = smoothstep(0.04, 0.22, c.r - c.b);
    return dot(c, vec3(0.34, 0.46, 0.20)) * vec3(1.0, 0.965, 1.02) * mix(0.86, 0.56, warm);
  }
  void main() {
    vec2 at = vPaint.xy / vPaint.z;
    float sky = texture2D(uSkyline, vec2((at.x - uSkylineAt.x) / uSkylineAt.y, 0.5)).r * uSkylineAt.w + uSkylineAt.z;
    float below = at.y - sky;
    float edge = clamp(below / max(0.0001, fwidth(below)) + 0.5, 0.0, 1.0);
    // Only the slope that faces the viewer has a soft edge. Softening the one behind it as well would double it.
    if (!gl_FrontFacing) edge = step(1.0, edge);

    float a = across(vWorld);
    float broad = soft(vWorld.xz * 0.9 + 4.0) * 0.6 + soft(vWorld.xz * 2.3 + 9.0) * 0.4 - 0.5;
    float body = max(uDay, smoothstep(uFill, uFill + 0.12 * uSpread, a + broad * 0.10 * uSpread));
    if (edge * body < 0.004) discard;

    vec3 paint = texture2D(uRock, (at - uRockAt.xy) / uRockAt.zw, -0.6).rgb;
    float high = clamp((vWorld.y + broad * 0.12) / 1.5, 0.0, 1.0);
    if (uDay > 0.5) {
      paint = mix(unlit(paint) * vec3(0.96, 0.66, 0.60), paint, reached(uNoon, high));
      gl_FragColor = vec4(paint + dither(1.4), edge);
      return;
    }
    vec3 night = mix(unlit(paint) * mix(0.55, 1.0, uSun), paint, reached(uSun, high));

    vec2 screen = uRect.xy + vec2(gl_FragCoord.x / uView.x, 1.0 - gl_FragCoord.y / uView.y) * uRect.zw;
    if (uMist > 0.0) {
      float away = length((screen - uSunAt) * vec2(0.87, 1.04));
      float reach = length(vWorld - uEye);
      float sea = smoothstep(uMist + 0.16, uMist - 0.42, vWorld.y + broad * 0.5) * smoothstep(1.2, 5.5, reach);
      sea = max(sea, smoothstep(4.0, 9.5, reach));
      vec3 cloud = mix(vec3(0.155, 0.095, 0.082), vec3(0.72, 0.38, 0.20), exp(-away / 300.0)) * mix(0.35, 1.0, uSun);
      night = mix(night, cloud, sea * 0.96);
    }

    vec2 light = texture2D(uGlow, (vWorld.xz - uGlowAt.xy) / uGlowAt.zw).rg;
    float ember = light.r * (1.0 - smoothstep(uTrail - 0.012, uTrail + 0.004, light.g)) * step(0.001, uTrail);
    ember *= 1.0 + 1.6 * exp(-pow((light.g - uPulse) / 0.05, 2.0));
    night += vec3(0.29, 0.115, 0.045) * ember;

    // Rock arrives cell by cell, as if each square of the mesh were being solved.
    vec2 cell = floor(vWorld.xz / uSpacing);
    float turn = ((hash(cell) - 0.5) * 0.085 + broad * 0.2) * uSpread;
    float rock = smoothstep(uSolid, uSolid + 0.17 * uSpread, a + turn);
    vec3 bare = vec3(0.059, 0.055, 0.059) + ember * vec3(0.11, 0.044, 0.018);
    gl_FragColor = vec4(mix(bare, night, rock) + dither(1.4), body * edge);
  }
`

/** Each grid line is a strip of constant width on screen. */
export const lineVertex = /* glsl */ `
  attribute vec3 from;
  attribute vec3 to;
  attribute vec2 look;       // strength, line number
  uniform float uLoose;      // left of this the threads come loose
  uniform float uLooseWidth;
  uniform vec2 uView;
  uniform float uPixel;      // device pixels per design pixel
  uniform vec4 uPointer;     // on screen from -1 to 1, strength, reach
  varying float vSide;
  varying float vHalf;
  varying float vStrength;
  varying float vTouch;
  varying vec3 vWorld;
  ${places}
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return (mix(mix(a, b, u.x), mix(c, d, u.x), u.y) - 0.5) * 1.7;
  }
  vec3 loosen(vec3 p) {
    float t = clamp((uLoose - across(vec3(p.xy, -p.z))) / uLooseWidth, 0.0, 1.0);
    float pull = 0.55 * t * t * (1.6 - 0.6 * t);
    if (pull <= 0.0) return p;
    vec2 q = vec2(p.x, -p.z);
    return p + pull * vec3(
      noise(q * 1.5 + look.y * 0.13) * 0.8 - 0.1,
      noise(q * 1.7 + vec2(40.0, look.y * 0.11)) * 1.05 + noise(q * 4.1 + 9.0) * 0.3 + 0.05,
      noise(q * 1.4 + vec2(80.0, look.y * 0.17)));
  }
  void main() {
    const vec3 lift = vec3(0.0, 0.004, 0.0);
    vec4 a = projectionMatrix * modelViewMatrix * vec4(loosen(from) + lift, 1.0);
    vec4 b = projectionMatrix * modelViewMatrix * vec4(loosen(to) + lift, 1.0);
    vec2 pa = a.xy / a.w * uView * 0.5;
    vec2 pb = b.xy / b.w * uView * 0.5;
    vec2 dir = pb - pa;
    float len = length(dir);
    dir = len > 0.0001 ? dir / len : vec2(1.0, 0.0);
    vec4 p = position.x < 0.5 ? a : b;
    float width = (1.0 + 0.5 / p.w) * uPixel;
    vHalf = width * 0.5;
    float reach = vHalf + 1.0;
    p.xy += (vec2(-dir.y, dir.x) * position.y * reach + dir * (position.x - 0.5) * min(1.5, reach * 0.4)) / (uView * 0.5) * p.w;
    vSide = position.y * reach;
    vStrength = look.x;
    vec3 w = mix(from, to, position.x);
    vWorld = vec3(w.x, w.y, -w.z);
    vec2 off = (p.xy / p.w - uPointer.xy) * vec2(uView.x / uView.y, 1.0);
    vTouch = uPointer.z * exp(-dot(off, off) / (uPointer.w * uPointer.w));
    gl_Position = p;
  }
`

export const wireFragment = /* glsl */ `
  precision highp float;
  uniform float uWire;       // where lines start, across the screen
  uniform float uWireEnd;    // where they give way to rock
  uniform float uSpread;
  uniform float uSpark;      // a warm front that runs ahead while the mesh forms
  varying float vSide;
  varying float vHalf;
  varying float vStrength;
  varying float vTouch;
  varying vec3 vWorld;
  ${places}
  void main() {
    float a = across(vWorld);
    float on = smoothstep(uWire, uWire + 0.1 * uSpread, a) * (1.0 - smoothstep(uWireEnd, uWireEnd + 0.12 * uSpread, a));
    float edge = 1.0 - smoothstep(vHalf - 0.5, vHalf + 0.5, abs(vSide));
    float near = smoothstep(1.4, 3.4, vWorld.z);
    float front = uSpark * exp(-pow((a - uWire - 0.07) / 0.05, 2.0));
    float alpha = edge * on * near * min(1.0, vStrength * (1.0 + vTouch * 0.9 + front * 1.2));
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(mix(vec3(0.80, 0.78, 0.76), vec3(1.0, 0.56, 0.28), min(1.0, front + vTouch * 0.35)), alpha);
  }
`

/** How strongly a light on its way up shines on a place of the trail. Its tail fades behind it. */
const passing = /* glsl */ `
  uniform float uPulse;
  uniform float uHead;
  float passing(float place) {
    float behind = place - uPulse;
    return uHead * (behind > 0.0 ? exp(-behind / 0.1) : exp(-pow(behind / 0.012, 2.0)));
  }
`

/** The trail itself: one continuous ribbon. */
export const trailVertex = /* glsl */ `
  attribute vec3 before;
  attribute vec3 after;
  attribute vec3 look;       // side, progress, fade at the ends
  uniform vec2 uView;
  uniform float uPixel;
  varying float vSide;
  varying float vHalf;
  varying float vProgress;
  varying float vFade;
  // Pulled a little towards the viewer, so the ground it lies on never covers it.
  vec4 place(vec3 p) {
    vec4 eye = modelViewMatrix * vec4(p + vec3(0.0, 0.014, 0.0), 1.0);
    eye.xyz *= 1.0 - 0.16 / length(eye.xyz);
    return projectionMatrix * eye;
  }
  void main() {
    vec4 a = place(before);
    vec4 b = place(after);
    vec4 p = place(position);
    vec2 dir = normalize((b.xy / b.w - a.xy / a.w) * uView + vec2(0.0001, 0.0));
    float width = 1.7 * (1.0 + 1.6 / p.w) * uPixel;
    vHalf = width * 0.5;
    float reach = vHalf + 0.6 * uPixel + 1.0;
    p.xy += vec2(-dir.y, dir.x) * look.x * reach / (uView * 0.5) * p.w;
    vSide = look.x * reach;
    vProgress = look.y;
    vFade = look.z;
    gl_Position = p;
  }
`

export const trailFragment = /* glsl */ `
  precision highp float;
  uniform float uTrail;      // how much of the trail has been drawn
  varying float vSide;
  varying float vHalf;
  varying float vProgress;
  varying float vFade;
  ${passing}
  void main() {
    if (vProgress > uTrail) discard;
    float edge = 1.0 - smoothstep(vHalf - 0.75, vHalf + 0.75, abs(vSide));
    float alpha = edge * smoothstep(0.35, 0.65, vFade);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(mix(vec3(1.0, 0.851, 0.702), vec3(1.0), passing(vProgress)), alpha);
  }
`

/** The glow is a string of soft lights. Blended with max, they read as one even line. */
export const glowVertex = /* glsl */ `
  attribute vec2 look;       // progress, fade at the ends
  uniform float uPixel;
  varying float vProgress;
  varying float vFade;
  varying float vCore;
  varying float vPassing;
  ${passing}
  void main() {
    vec4 eye = modelViewMatrix * vec4(position + vec3(0.0, 0.014, 0.0), 1.0);
    // Pulled towards the viewer, so the light spills onto the ground around it.
    eye.xyz *= 1.0 - 0.3 / length(eye.xyz);
    gl_Position = projectionMatrix * eye;
    float core = 1.7 * (1.0 + 1.6 / gl_Position.w) * 0.5;
    vPassing = passing(look.x);
    float reach = core + 13.0 * (1.0 + 0.7 * vPassing);
    gl_PointSize = 2.0 * reach * uPixel;
    vCore = core / reach;
    vProgress = look.x;
    vFade = look.y;
  }
`

export const glowFragment = /* glsl */ `
  precision highp float;
  uniform float uTrail;
  varying float vProgress;
  varying float vFade;
  varying float vCore;
  varying float vPassing;
  void main() {
    if (vProgress > uTrail) discard;
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float q = max(0.0, d - vCore) / (1.0 - vCore);
    float glow = (exp(-q * q * 8.0) * 0.52 + exp(-q * 3.6) * 0.40) * (1.0 - smoothstep(0.55, 1.0, q));
    gl_FragColor = vec4(mix(vec3(0.8, 0.392, 0.153), vec3(1.0, 0.62, 0.32), vPassing) * glow * vFade * (1.0 + 0.5 * vPassing), 0.0);
  }
`

/** The bright point that runs down the mountain and leaves the trail. */
export const headVertex = /* glsl */ `
  uniform vec3 uHeadAt;
  uniform float uHead;
  uniform float uPixel;
  void main() {
    vec4 eye = modelViewMatrix * vec4(uHeadAt.x, uHeadAt.y + 0.014, -uHeadAt.z, 1.0);
    eye.xyz *= 1.0 - 0.35 / length(eye.xyz);
    gl_Position = projectionMatrix * eye;
    gl_PointSize = 150.0 * uPixel * (0.6 + 0.4 * uHead) * (0.75 + 2.0 / gl_Position.w);
  }
`

export const headFragment = /* glsl */ `
  precision highp float;
  uniform float uHead;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float halo = exp(-d * 5.2) * 0.55 * (1.0 - smoothstep(0.7, 1.0, d));
    float core = 1.0 - smoothstep(0.045, 0.085, d);
    vec3 c = vec3(1.0, 0.50, 0.21) * halo + vec3(1.0, 0.93, 0.84) * core;
    gl_FragColor = vec4(c * uHead, 0.0);
  }
`

export const pointVertex = /* glsl */ `
  attribute vec3 home;       // its place on the mountain
  attribute vec4 look;       // size, brightness, ember, seed
  attribute vec4 start;      // where it enters the screen, when it sets off, its first size
  uniform vec2 uView;
  uniform float uPixel;
  uniform float uDensity;    // device pixels per CSS pixel
  uniform float uPointSize;
  uniform float uStream;     // 0 only the first dots are there, 1 every point has arrived
  uniform float uSettle;     // 0 loose, 1 on the mesh
  uniform float uPointEnd;   // where points give way to lines
  uniform float uSpread;
  uniform vec4 uPointer;
  varying float vAlpha;
  varying float vEmber;
  ${places}
  void main() {
    float order = 1.0 - clamp(across(vec3(home.x, home.y, -home.z)), 0.0, 1.0);
    float late = (order * 0.72 + look.w * 0.28) * 0.6;
    vec3 at = mix(position, home, smoothstep(late, late + 0.4, uSettle));
    vec4 p = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
    float a = across(vec3(at.x, at.y, -at.z));
    float on = 1.0 - smoothstep(uPointEnd, uPointEnd + 0.14 * uSpread, a + (look.w - 0.5) * 0.22);
    float size = look.x * uPointSize * uPixel * clamp(5.2 / p.w, 0.72, 1.7);
    vAlpha = look.y * on;
    vEmber = look.z;
    if (uStream < 1.0) {
      float t = clamp((uStream - start.z * 0.6) / 0.4, 0.0, 1.0);
      float go = t * t * (3.0 - 2.0 * t);
      vec2 from = start.xy * p.w;
      // Each point flies a slight curve, so the stream reads as a flow and not as a zoom.
      vec2 bend = vec2(from.y - p.y, p.x - from.x) * (0.22 + 0.3 * (look.w - 0.5)) * sin(go * 3.14159) * (1.0 - go);
      p.xy = mix(from, p.xy, go) + bend;
      size = mix(start.w * uDensity, size, start.w > 0.0 ? go : 1.0);
      vAlpha = start.w > 0.0 ? mix(1.0, vAlpha, go) : vAlpha * smoothstep(0.0, 0.12, t);
    }
    vec2 aspect = vec2(uView.x / uView.y, 1.0);
    vec2 off = (p.xy / p.w - uPointer.xy) * aspect;
    float touch = uPointer.z * exp(-dot(off, off) / (uPointer.w * uPointer.w));
    p.xy += off / (length(off) + 0.02) / aspect * touch * 0.035 * p.w;
    vAlpha = min(1.0, vAlpha * (1.0 + touch * 1.4));
    gl_PointSize = max(1.0, size * (1.0 + touch * 0.35));
    gl_Position = p;
  }
`

export const pointFragment = /* glsl */ `
  precision highp float;
  uniform float uPoints;
  varying float vAlpha;
  varying float vEmber;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float alpha = (1.0 - smoothstep(0.62, 1.0, d)) * vAlpha * uPoints;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(mix(vec3(0.80, 0.79, 0.78), vec3(1.0, 0.478, 0.2), vEmber), alpha);
  }
`
