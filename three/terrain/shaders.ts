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
  uniform float uDay;
  uniform float uSun;      // 0 before dawn, 1 when the glow is up
  uniform float uMist;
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
  void main() {
    vec2 at = uRect.xy + vec2(gl_FragCoord.x / uView.x, 1.0 - gl_FragCoord.y / uView.y) * uRect.zw;
    vec2 off = at - uSunAt;
    float r = length(off * vec2(0.87, 1.04));
    vec3 nightSky = mix(vec3(0.055, 0.055, 0.059), ramp(r + (1.0 - uSun) * 620.0), smoothstep(0.0, 0.25, uSun));

    vec3 daySky = mix(vec3(1.0, 0.612, 0.345), vec3(1.0, 0.655, 0.384), smoothstep(-80.0, 40.0, at.y));
    daySky = mix(daySky, vec3(1.0, 0.718, 0.463), smoothstep(20.0, 260.0, at.y));
    daySky = mix(daySky, vec3(1.0, 0.796, 0.58), smoothstep(230.0, 490.0, at.y));
    daySky = mix(daySky, vec3(1.0, 0.838, 0.632), smoothstep(470.0, 600.0, at.y));
    float glow = 0.96 * exp(-r / 62.0) * 0.45 + 0.62 * exp(-r * r / 52000.0) + 0.24 * exp(-r / 330.0);
    daySky = mix(daySky, vec3(1.0, 0.962, 0.868), clamp(glow, 0.0, 1.0));

    vec3 c = mix(nightSky, daySky, uDay);
    if (uMist > 0.0) {
      vec3 cloud = mix(vec3(0.155, 0.095, 0.082), vec3(0.72, 0.38, 0.20), exp(-r / 300.0));
      // Cloud tops, flattening towards the horizon.
      float below = max(0.0, at.y - uHorizon);
      float away = 330.0 / (below + 9.0);
      vec2 q = vec2((at.x - 800.0) / 330.0 * away + 7.0, away * 1.9);
      float tops = soft(q * 0.8) * 0.5 + soft(q * 1.9 + 3.0) * 0.27 + soft(q * 4.1 + 11.0) * 0.15 + soft(q * 8.7) * 0.08;
      cloud *= mix(1.0, 0.52 + 0.98 * smoothstep(0.25, 0.82, tops), smoothstep(4.0, 90.0, below));
      c = mix(c, cloud, smoothstep(uHorizon - 34.0, uHorizon + 26.0, at.y + (soft(vec2(at.x / 70.0, 2.0)) - 0.5) * 22.0));
    }
    c += (hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 17.0) - 1.0) * 1.6 / 255.0;
    gl_FragColor = vec4(c, 1.0);
  }
`

export const rockVertex = /* glsl */ `
  attribute vec2 place;
  varying vec3 vWorld;
  varying vec2 vPlace;
  void main() {
    vWorld = vec3(position.x, position.y, -position.z);
    vPlace = place;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const rockFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uSurface;   // tilt right, tilt front, sun, open sky
  uniform vec2 uTexel;
  uniform sampler2D uGlowMap;
  uniform sampler2D uChips;     // tiling: tilt x, tilt y of each chip, crack, tone
  uniform vec3 uChip;           // tilt, crack, tone
  uniform vec2 uHard;           // where sunlight starts and ends on a face
  uniform sampler2D uGrain;     // tiling: slope x, slope y, height
  uniform vec4 uRect;
  uniform vec2 uView;
  uniform vec2 uSunAt;
  uniform vec3 uLight;
  uniform float uDay;
  uniform float uSolid;         // where rock starts, across the screen
  uniform float uSolidWidth;
  uniform float uSpread;
  uniform float uFill;          // where the dark wireframe body starts
  uniform float uFillWidth;
  uniform float uTrail;
  uniform float uSun;
  uniform float uMist;          // height of the cloud sea, 0 for none
  uniform vec3 uEye;
  uniform float uSpacing;
  uniform vec2 uEdge;
  uniform vec3 shadowLow[2];
  uniform vec3 shadowHigh[2];
  uniform vec3 litLow[2];
  uniform vec3 litHigh[2];
  uniform vec3 haze[2];
  uniform vec3 snowShade[2];
  uniform vec3 snowLit[2];
  uniform vec3 wireFill[2];
  varying vec3 vWorld;
  varying vec2 vPlace;
  ${common}
  #define BOTH(name) mix(name[0], name[1], uDay)

  void main() {
    float a = across(vWorld);
    float broad = texture2D(uGrain, vWorld.xz * 0.09 + 0.31).z - 0.5;
    float body = smoothstep(uFill, uFill + uFillWidth, a + broad * 0.10 * uSpread);
    if (body < 0.004) discard;

    vec4 s = texture2D(uSurface, vPlace);
    vec2 tilt = s.xy * 2.0 - 1.0;
    float up = sqrt(max(0.02, 1.0 - dot(tilt, tilt)));
    vec2 slope = tilt / up;

    // How sharply the ground bends here: ridges catch light, creases hold the dark.
    vec2 e = uTexel * 3.0;
    float ring = texture2D(uSurface, vPlace + vec2(e.x, 0.0)).x - texture2D(uSurface, vPlace - vec2(e.x, 0.0)).x + texture2D(uSurface, vPlace - vec2(0.0, e.y)).y - texture2D(uSurface, vPlace + vec2(0.0, e.y)).y;
    float bend = clamp(ring * 1.4, -1.0, 1.0);

    // Fine rock: planar on the ground, wrapped around the faces.
    float steep = smoothstep(0.35, 1.15, length(slope));
    vec2 ground = vWorld.xz;
    vec2 face = vec2(vWorld.x * 0.8 + vWorld.z * 0.6, vWorld.y * 0.62);
    vec3 g1 = texture2D(uGrain, ground * 0.62).xyz - 0.5;
    vec3 g2 = texture2D(uGrain, ground * 1.93 + 0.37).xyz - 0.5;
    vec3 g3 = texture2D(uGrain, ground * 6.1 + 0.11).xyz - 0.5;
    vec3 f1 = texture2D(uGrain, face * 1.1 + 0.2).xyz - 0.5;
    vec3 f2 = texture2D(uGrain, face * 3.4 + 0.7).xyz - 0.5;
    vec3 f3 = texture2D(uGrain, face * 9.7 + 0.43).xyz - 0.5;
    vec3 g4 = texture2D(uGrain, ground * 17.0 + 0.53).xyz - 0.5;
    vec2 fine = mix(g1.xy * 0.14 + g2.xy * 0.66 + g3.xy * 1.15 + g4.xy * 1.0, f1.xy * 1.05 + f2.xy * 1.75 + f3.xy * 1.5, steep);
    // Rock breaks into flat faces with hard edges.
    vec2 wall = vec2(vWorld.x * 0.9 + vWorld.z * 0.45, vWorld.y * 0.36 + vWorld.z * 0.06);
    vec4 c1 = mix(texture2D(uChips, ground * 0.55), texture2D(uChips, wall * 0.62 + 0.13), steep);
    vec4 c2 = mix(texture2D(uChips, ground * 1.7 + 0.21), texture2D(uChips, wall * 1.75 + 0.57), steep);
    vec4 c3 = mix(texture2D(uChips, ground * 4.9 + 0.43), texture2D(uChips, wall * 4.6 + 0.29), steep);
    float reach = length(vWorld - uEye);
    float bare = mix(0.22, 1.0, steep) * uChip.x;
    vec2 chip = ((c1.xy - 0.5) * 1.2 + (c2.xy - 0.5) * 0.9 + (c3.xy - 0.5) * 0.55) * bare;
    // Up close the seams between the faces would read as a net, so they fade there.
    float crack = (c1.z * 0.6 + c2.z * 0.5 + c3.z * 0.3) * bare * smoothstep(2.2, 7.0, reach);
    float tone = ((c1.w - 0.5) * 0.9 + (c2.w - 0.5) * 0.8 + (c3.w - 0.5) * 0.45) * bare;
    // Sunlight falls on whole faces, so only the larger shapes decide where it lands.
    vec2 plane = slope + fine * 0.42 + ((c1.xy - 0.5) * 1.0 + (c2.xy - 0.5) * 0.4) * bare;
    fine = fine * mix(0.8, 0.5, steep) + chip;
    float relief = mix(g1.z * 0.4 + g2.z * 0.8 + g3.z + g4.z * 0.7, f1.z * 1.1 + f2.z * 1.3 + f3.z * 0.8, steep);
    // Rock near the viewer needs finer grain, or it turns soft.
    float near = smoothstep(7.0, 2.4, reach);
    if (near > 0.0) {
      vec4 c4 = mix(texture2D(uChips, ground * 12.7 + 0.61), texture2D(uChips, wall * 13.3 + 0.83), steep) - 0.5;
      vec3 f4 = mix(texture2D(uGrain, ground * 31.0 + 0.17), texture2D(uGrain, face * 27.0 + 0.71), steep).xyz - 0.5;
      fine += (c4.xy * 0.75 * bare + f4.xy * 1.5) * near;
      tone += c4.w * 0.8 * bare * near;
      relief += f4.z * 0.9 * near;
    }
    vec3 n = normalize(vec3(slope.x + fine.x, 1.0, slope.y + fine.y));

    float facing = max(0.0, dot(n, uLight));
    float lit = s.z * smoothstep(uHard.x, uHard.y, dot(normalize(vec3(plane.x, 1.0, plane.y)), uLight));
    // The ground near the viewer stays calm, so the text on it does too.
    lit *= mix(mix(0.8, 0.28, uDay), 1.0, smoothstep(3.2, 7.4, vWorld.z));
    float open = s.w;
    float alt = clamp((vWorld.y - 0.02) / 1.72, 0.0, 1.0);
    float rise = pow(alt, mix(1.0, 0.92, uDay));

    vec3 shade = mix(BOTH(shadowLow), BOTH(shadowHigh), rise);
    // Shadowed rock still turns towards the sky a little, which keeps its form readable.
    // Daylight fills it more, and gentle ground shows less of it.
    float form = 0.27 * (n.y * open - 0.67) + 0.24 * n.x + 0.10 * n.z;
    shade *= mix(mix(0.66, 0.80, uDay), 1.08, smoothstep(0.15, 0.95, open)) * (1.0 + form * mix(0.62, 1.0, steep) * mix(1.0, 0.7, uDay));
    vec3 sunny = mix(BOTH(litLow), BOTH(litHigh), rise) * mix(0.74, 1.08, open) * (0.86 + 0.26 * facing);
    float dawn = mix(uSun, 1.0, uDay);
    vec3 col = mix(shade, sunny, lit * dawn);
    col *= 1.0 + relief * mix(0.22, 0.13, uDay);
    float soften = mix(1.0, 0.55, uDay);
    col *= 1.0 + (max(bend, 0.0) * uEdge.x + min(bend, 0.0) * uEdge.y) * soften;
    col *= (1.0 - crack * uChip.y * soften) * (1.0 + tone * uChip.z * soften);

    // Snow holds on high, gentle ledges.
    float grit = texture2D(uGrain, vWorld.xz * 23.0 + vWorld.y * 7.0).z - 0.5;
    float ledge = 1.0 - smoothstep(0.95, 1.95, length(slope + fine * 0.6) + relief * 1.2 + grit * 0.9);
    float snowline = smoothstep(0.60, 0.86, alt + broad * 0.42 + relief * 0.16);
    float snow = snowline * smoothstep(0.12, 0.72, ledge + snowline * 0.22);
    vec3 drift = normalize(vec3(slope.x + fine.x * 0.45, 1.0, slope.y + fine.y * 0.45));
    float turned = 0.92 + 0.34 * (drift.y - 0.6) + 0.34 * drift.x + 0.12 * drift.z;
    vec3 snowCol = mix(BOTH(snowShade) * turned * mix(0.78, 1.10, smoothstep(0.2, 0.95, open)), BOTH(snowLit) * (0.88 + 0.16 * drift.y), lit * dawn);
    col = mix(col, snowCol, snow * mix(0.70, 0.80, uDay));

    // Air: distance, a little mist on the valley floor, and warmth around the sun.
    vec2 at = uRect.xy + vec2(gl_FragCoord.x / uView.x, 1.0 - gl_FragCoord.y / uView.y) * uRect.zw;
    float sunAway = length((at - uSunAt) * vec2(0.87, 1.04));
    float far = 1.0 - exp(-max(0.0, vWorld.z - 7.2) * mix(0.085, 0.115, uDay));
    float mist = smoothstep(0.75, 0.0, vWorld.y) * smoothstep(6.0, 11.0, vWorld.z) * 0.34;
    vec3 air = BOTH(haze);
    air = mix(air, mix(vec3(0.62, 0.32, 0.17), vec3(0.99, 0.80, 0.58), uDay), exp(-sunAway / 210.0) * dawn);
    col = mix(col, air, clamp(far * mix(0.42, 0.86, uDay) + mist, 0.0, 0.9));
    col += mix(vec3(0.20, 0.085, 0.03), vec3(0.13, 0.08, 0.045), uDay) * exp(-sunAway / 120.0) * dawn * (0.35 + 0.65 * alt);

    if (uMist > 0.0) {
      float sea = smoothstep(uMist + 0.16, uMist - 0.42, vWorld.y + broad * 0.5) * smoothstep(1.2, 5.5, reach);
      sea = max(sea, smoothstep(4.0, 9.5, reach));
      vec3 cloud = mix(vec3(0.155, 0.095, 0.082), vec3(0.72, 0.38, 0.20), exp(-sunAway / 300.0));
      col = mix(col, cloud, sea * 0.96);
    }

    // The front of the scene settles into the page.
    float front = smoothstep(5.6, 2.3, vWorld.z) * (1.0 - step(0.001, uMist));
    col = mix(col, mix(vec3(0.079, 0.076, 0.079), vec3(0.372, 0.184, 0.176), uDay), front * mix(0.72, 0.62, uDay));

    float ember = texture2D(uGlowMap, vPlace).r;
    col += vec3(0.29, 0.115, 0.045) * ember * uTrail * (1.0 - uDay) * (0.45 + 0.55 * open);

    // Rock arrives cell by cell, as if each square of the mesh were being solved.
    vec2 cell = floor(vWorld.xz / uSpacing);
    float turn = ((hash(cell) - 0.5) * 0.085 + broad * 0.2) * uSpread;
    float rock = smoothstep(uSolid, uSolid + uSolidWidth, a + turn);
    vec3 fill = BOTH(wireFill) + ember * uTrail * vec3(0.11, 0.044, 0.018) * (1.0 - uDay);
    col = mix(fill, col, rock);
    col += (hash(gl_FragCoord.xy + 3.0) + hash(gl_FragCoord.yx + 29.0) - 1.0) * 1.4 / 255.0;
    gl_FragColor = vec4(col, body);
  }
`

/** Each grid line is a strip of constant width on screen. */
export const lineVertex = /* glsl */ `
  attribute vec3 from;
  attribute vec3 to;
  attribute vec2 look;      // strength, line number
  uniform float uLoose;     // left of this the threads come loose
  uniform float uLooseWidth;
  uniform vec2 uView;
  uniform float uPixel;     // device pixels per design pixel
  uniform float uWidth;
  uniform float uSoft;
  uniform float uNear;      // extra width close to the viewer
  uniform float uLift;
  varying float vSide;
  varying float vHalf;
  varying float vStrength;
  varying vec3 vWorld;
  ${common}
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
    vec3 start = loosen(from);
    vec3 end = loosen(to);
    vec4 a = projectionMatrix * modelViewMatrix * vec4(start + vec3(0.0, uLift, 0.0), 1.0);
    vec4 b = projectionMatrix * modelViewMatrix * vec4(end + vec3(0.0, uLift, 0.0), 1.0);
    vec2 pa = a.xy / a.w * uView * 0.5;
    vec2 pb = b.xy / b.w * uView * 0.5;
    vec2 dir = pb - pa;
    float len = length(dir);
    dir = len > 0.0001 ? dir / len : vec2(1.0, 0.0);
    vec4 p = position.x < 0.5 ? a : b;
    float width = uWidth * (1.0 + uNear / p.w) * uPixel;
    vHalf = width * 0.5;
    float reach = vHalf + uSoft * uPixel + 1.0;
    vec2 offset = vec2(-dir.y, dir.x) * position.y * reach + dir * (position.x - 0.5) * min(1.5, reach * 0.4);
    p.xy += offset / (uView * 0.5) * p.w;
    vSide = position.y * reach;
    vStrength = look.x;
    vec3 w = mix(from, to, position.x);
    vWorld = vec3(w.x, w.y, -w.z);
    gl_Position = p;
  }
`

/** The trail itself: one continuous ribbon. */
export const trailVertex = /* glsl */ `
  attribute vec3 before;
  attribute vec3 after;
  attribute vec3 look;      // side, progress, fade at the ends
  uniform vec2 uView;
  uniform float uPixel;
  uniform float uWidth;
  uniform float uSoft;
  uniform float uNear;
  uniform float uLift;
  varying float vSide;
  varying float vHalf;
  varying float vProgress;
  varying float vFade;
  void main() {
    vec3 lift = vec3(0.0, uLift, 0.0);
    vec4 a = projectionMatrix * modelViewMatrix * vec4(before + lift, 1.0);
    vec4 b = projectionMatrix * modelViewMatrix * vec4(after + lift, 1.0);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position + lift, 1.0);
    vec2 dir = normalize((b.xy / b.w - a.xy / a.w) * uView + vec2(0.0001, 0.0));
    float width = uWidth * (1.0 + uNear / p.w) * uPixel;
    vHalf = width * 0.5;
    float reach = vHalf + uSoft * uPixel + 1.0;
    p.xy += vec2(-dir.y, dir.x) * look.x * reach / (uView * 0.5) * p.w;
    vSide = look.x * reach;
    vProgress = look.y;
    vFade = look.z;
    gl_Position = p;
  }
`

export const wireFragment = /* glsl */ `
  precision highp float;
  uniform float uWire;       // where lines start, across the screen
  uniform float uWireWidth;
  uniform float uWireEnd;    // where they give way to rock
  uniform float uWireEndWidth;
  uniform vec3 uColor;
  uniform float uAlpha;
  varying float vSide;
  varying float vHalf;
  varying float vStrength;
  varying vec3 vWorld;
  ${common}
  void main() {
    float a = across(vWorld);
    float on = smoothstep(uWire, uWire + uWireWidth, a) * (1.0 - smoothstep(uWireEnd, uWireEnd + uWireEndWidth, a));
    float edge = 1.0 - smoothstep(vHalf - 0.5, vHalf + 0.5, abs(vSide));
    float near = smoothstep(1.4, 3.4, vWorld.z);
    float alpha = edge * on * near * vStrength * uAlpha;
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`

export const trailFragment = /* glsl */ `
  precision highp float;
  uniform float uTrail;      // how much of the trail has been drawn
  uniform float uDay;
  uniform vec3 uCore;
  varying float vSide;
  varying float vHalf;
  varying float vProgress;
  varying float vFade;
  void main() {
    if (vProgress > uTrail) discard;
    float edge = 1.0 - smoothstep(vHalf - 0.75, vHalf + 0.75, abs(vSide));
    float dash = mix(1.0, step(fract(vProgress * 95.0), 0.56), uDay);
    float alpha = edge * dash * smoothstep(0.35, 0.65, vFade);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(mix(uCore, vec3(0.165, 0.082, 0.071), uDay), alpha);
  }
`

/** The glow is a string of soft lights. Blended with max, they read as one even line. */
export const glowVertex = /* glsl */ `
  attribute vec2 look;       // progress, fade at the ends
  uniform float uPixel;
  uniform float uWidth;
  uniform float uSoft;
  uniform float uNear;
  uniform float uLift;
  varying float vProgress;
  varying float vFade;
  varying float vCore;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position + vec3(0.0, uLift, 0.0), 1.0);
    // Pulled a little towards the viewer, so the light spills onto the ground around it.
    eye.xyz *= 1.0 - 0.3 / length(eye.xyz);
    gl_Position = projectionMatrix * eye;
    float core = uWidth * (1.0 + uNear / gl_Position.w) * 0.5;
    float reach = core + uSoft;
    gl_PointSize = 2.0 * reach * uPixel;
    vCore = core / reach;
    vProgress = look.x;
    vFade = look.y;
  }
`

export const glowFragment = /* glsl */ `
  precision highp float;
  uniform float uTrail;
  uniform float uDay;
  uniform vec3 uHalo;
  varying float vProgress;
  varying float vFade;
  varying float vCore;
  void main() {
    if (vProgress > uTrail) discard;
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float q = max(0.0, d - vCore) / (1.0 - vCore);
    float glow = (exp(-q * q * 8.0) * 0.52 + exp(-q * 3.6) * 0.40) * (1.0 - smoothstep(0.55, 1.0, q));
    gl_FragColor = vec4(uHalo * glow * vFade * (1.0 - uDay), 0.0);
  }
`

export const pointVertex = /* glsl */ `
  attribute vec3 home;       // its place on the mountain
  attribute vec4 look;       // size, brightness, ember, seed
  uniform float uPixel;
  uniform float uSettle;     // 0 scattered, 1 on the surface
  uniform float uPointEnd;   // where points give way to lines
  uniform float uPointEndWidth;
  varying float vAlpha;
  varying float vEmber;
  ${common}
  void main() {
    vec3 at = mix(position, home, uSettle);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
    float a = across(vec3(at.x, at.y, -at.z));
    float on = 1.0 - smoothstep(uPointEnd, uPointEnd + uPointEndWidth, a + (look.w - 0.5) * 0.22);
    vAlpha = look.y * on;
    vEmber = look.z;
    gl_PointSize = max(1.0, look.x * uPixel * clamp(5.2 / p.w, 0.72, 1.7));
    gl_Position = p;
  }
`

export const pointFragment = /* glsl */ `
  precision highp float;
  uniform vec3 uPale;
  uniform vec3 uEmber;
  uniform float uPoints;
  varying float vAlpha;
  varying float vEmber;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float disc = 1.0 - smoothstep(0.62, 1.0, d);
    float alpha = disc * vAlpha * uPoints;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(mix(uPale, uEmber, vEmber), alpha);
  }
`
