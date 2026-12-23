import { makeNoise, rng } from '../../three/terrain/noise.ts'

/**
 * Grow side ridges from the traced crests: spurs run down from every peak,
 * and smaller spurs branch off them. The rock faces are what lies between.
 * Returns ridges as { points: [x, y, depth][], flank, round }.
 */
export function growSpurs(crests, { seed = 9, base = 0.16 } = {}) {
  const random = rng(seed)
  const { noise } = makeNoise(seed + 100)
  const ridges = []
  const between = (a, b) => a + (b - a) * random()

  const walk = (start, heading, { fall, bleed, step, max, sway, stop }) => {
    let [x, y, d] = start
    const points = []
    const phase = random() * 50
    for (let s = 0; s < max; s += step) {
      const turn = noise(s * 1.7 + phase, phase) * sway
      const a = heading + turn
      x += Math.cos(a) * step
      d += Math.sin(a) * step
      y -= (fall * (y - base) + bleed) * step * (1 + 0.8 * noise(s * 5.1, phase + 7))
      if (y < base + stop) break
      points.push([x, y, d, a])
    }
    return points
  }

  for (const { name, samples } of crests) {
    const soft = name === 'front spur' || name === 'front left swell'
    ridges.push({ points: samples, flank: soft ? 0.5 : 1.18, round: soft ? 0.16 : 0.004, crest: true, name })
    if (samples.length < 12) continue

    // Spurs start at the peaks, because that is where real ridges meet.
    const starts = []
    const span = soft ? 26 : 9
    for (let i = 4; i < samples.length - 4; i++) {
      const y = samples[i][1]
      let top = true
      for (let o = -span; o <= span; o++) {
        const q = samples[i + o]
        if (q && q[1] > y) top = false
      }
      if (top) starts.push(i)
    }
    const gap = soft ? 1.1 : 0.62
    const filled = []
    let last = null
    for (const i of [0, ...starts, samples.length - 1]) {
      if (last !== null) {
        const reach = Math.hypot(samples[i][0] - samples[last][0], samples[i][2] - samples[last][2])
        const extra = Math.floor(reach / gap)
        for (let e = 1; e <= extra; e++) filled.push([Math.round(last + ((i - last) * (e + between(-0.25, 0.25))) / (extra + 1)), 0.8])
      }
      if (starts.includes(i)) filled.push([i, 1])
      last = i
    }

    for (const [i, weight] of filled) {
      const c = samples[Math.min(samples.length - 1, Math.max(0, i))]
      const a = samples[Math.max(0, i - 5)]
      const b = samples[Math.min(samples.length - 1, i + 5)]
      const along = Math.atan2(b[2] - a[2], b[0] - a[0])
      for (const side of [-1, 1]) {
        if (side === 1 && random() < 0.25) continue
        const heading = along + side * Math.PI * between(0.36, 0.62)
        const spur = walk([c[0], c[1] - 0.004, c[2]], heading, {
          fall: soft ? between(0.25, 0.45) : between(0.26, 0.46),
          bleed: soft ? 0.02 : between(0.14, 0.26),
          step: 0.03,
          max: (soft ? between(1.4, 2.6) : between(2.0, 3.6)) * weight,
          sway: 0.75,
          stop: 0.03,
        })
        if (spur.length < 6) continue
        ridges.push({ points: spur, flank: soft ? 0.42 : between(1.02, 1.3), round: soft ? 0.14 : 0.012 })
        const every = soft ? 22 : 8
        for (let k = 4 + Math.floor(random() * every); k < spur.length - 3; k += Math.floor(every * between(0.7, 1.5))) {
          const [px, py, pd, pa] = spur[k]
          const hand = random() < 0.5 ? -1 : 1
          for (const s2 of random() < 0.55 ? [hand] : [hand, -hand]) {
            const twig = walk([px, py - 0.006, pd], pa + s2 * between(0.55, 1.15), {
              fall: soft ? 0.7 : between(0.7, 1.25),
              bleed: soft ? 0.03 : between(0.22, 0.45),
              step: 0.025,
              max: soft ? between(0.4, 0.9) : between(0.35, 1.0),
              sway: 0.6,
              stop: 0.02,
            })
            if (twig.length > 3) ridges.push({ points: twig, flank: soft ? 0.5 : between(1.25, 1.6), round: soft ? 0.1 : 0.014 })
          }
        }
      }
    }
  }
  return ridges
}
