/** The rock in full detail. Only scripts/stills/painter.ts uses it. Colours are mixed in display space, so palette values land as designed. */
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
  uniform sampler2D uChips;     // tiling: tilt x, tilt y of each chip, crack, tone
  uniform vec3 uChip;           // tilt, crack, tone
  uniform vec2 uHard;           // where sunlight starts and ends on a face
  uniform sampler2D uGrain;     // tiling: slope x, slope y, height
  uniform vec4 uRect;
  uniform vec2 uView;
  uniform vec2 uSunAt;
  uniform vec3 uLight;
  uniform float uDay;
  uniform vec3 uEye;
  uniform float uFront;         // 1 where the foreground darkens into the page
  uniform vec2 uEdge;
  uniform vec3 shadowLow[2];
  uniform vec3 shadowHigh[2];
  uniform vec3 litLow[2];
  uniform vec3 litHigh[2];
  uniform vec3 haze[2];
  uniform vec3 snowShade[2];
  uniform vec3 snowLit[2];
  varying vec3 vWorld;
  varying vec2 vPlace;
  #define BOTH(name) mix(name[0], name[1], uDay)

  void main() {
    float broad = texture2D(uGrain, vWorld.xz * 0.09 + 0.31).z - 0.5;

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
    vec3 col = mix(shade, sunny, lit);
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
    vec3 snowCol = mix(BOTH(snowShade) * turned * mix(0.78, 1.10, smoothstep(0.2, 0.95, open)), BOTH(snowLit) * (0.88 + 0.16 * drift.y), lit);
    col = mix(col, snowCol, snow * mix(0.70, 0.80, uDay));

    // Air: distance, a little mist on the valley floor, and warmth around the sun.
    vec2 at = uRect.xy + vec2(gl_FragCoord.x / uView.x, 1.0 - gl_FragCoord.y / uView.y) * uRect.zw;
    float sunAway = length((at - uSunAt) * vec2(0.87, 1.04));
    float far = 1.0 - exp(-max(0.0, vWorld.z - 7.2) * mix(0.085, 0.115, uDay));
    float mist = smoothstep(0.75, 0.0, vWorld.y) * smoothstep(6.0, 11.0, vWorld.z) * 0.34;
    vec3 air = BOTH(haze);
    air = mix(air, mix(vec3(0.62, 0.32, 0.17), vec3(0.99, 0.80, 0.58), uDay), exp(-sunAway / 210.0));
    col = mix(col, air, clamp(far * mix(0.42, 0.86, uDay) + mist, 0.0, 0.9));
    col += mix(vec3(0.20, 0.085, 0.03), vec3(0.13, 0.08, 0.045), uDay) * exp(-sunAway / 120.0) * (0.35 + 0.65 * alt);

    // The front of the scene settles into the page.
    float front = smoothstep(5.6, 2.3, vWorld.z) * uFront;
    col = mix(col, mix(vec3(0.079, 0.076, 0.079), vec3(0.372, 0.184, 0.176), uDay), front * mix(0.72, 0.62, uDay));

    gl_FragColor = vec4(col, 1.0);
  }
`
