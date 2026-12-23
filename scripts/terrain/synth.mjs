import { crestSamples, project, scene, skyline } from './crests.mjs'
import { Grid } from './grid.mjs'
import { makeNoise } from '../../three/terrain/noise.ts'
import { growSpurs } from './spurs.mjs'

const SOFT = new Set(['front spur', 'front left swell'])

const { focal, cx, cy } = scene.frame
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const smax = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.max(a, b) + h * h * k * 0.25
}

/** Raise rock under the ridge network, then join it to the valley floor. */
export function synthesise(nx, nd, seed = 71) {
  const grid = new Grid(nx, nd)
  const { fbm, ridged, noise } = makeNoise(seed)
  const n = nx * nd
  const rock = new Float32Array(n).fill(-1)
  const crestNear = new Float32Array(n).fill(9)
  const px = new Float32Array(n)
  const pd = new Float32Array(n)
  const uneven = new Float32Array(n)
  const floor = new Float32Array(n)

  for (let j = 0; j < nd; j++)
    for (let i = 0; i < nx; i++) {
      const x = grid.x(i)
      const d = grid.d(j)
      const k = j * nx + i
      // A small warp stops the rock faces from being perfect planes.
      px[k] = x + 0.05 * fbm(x * 2.3, d * 2.3, 4) + 0.012 * noise(x * 11, d * 11)
      pd[k] = d + 0.05 * fbm(x * 2.3 + 31, d * 2.3 + 12, 4) + 0.012 * noise(x * 11 + 5, d * 11 + 8)
      uneven[k] = 1 + 0.32 * fbm(x * 1.6 + 2, d * 1.6, 4)
      floor[k] =
        0.12 + 0.12 * smooth(2.5, 6.5, d) - 0.34 * smooth(9, 14, d) + 0.2 * fbm(x * 0.34 + 4, d * 0.4, 4) + 0.05 * fbm(x * 1.1, d * 1.3, 5) +
        0.3 * (ridged(x * 0.62 + 1.3, d * 0.55 + 2.1, 5) - 0.42) * smooth(1.6, 3.4, d) * (1 - 0.5 * smooth(6, 9, d)) -
        0.16 * smooth(2, 8, x) * (1 - smooth(4.5, 8, d))
    }

  for (const { points, flank, round, crest } of growSpurs(crestSamples(2))) {
    for (const [sx, sy, sd, steep] of points) {
      const slope = crest ? Math.max(flank, steep * 1.15) : flank
      const reach = Math.min(4, Math.max(0.05, sy - 0.02) / (slope * 0.72))
      const i0 = Math.max(0, Math.floor(grid.i(sx - reach)))
      const i1 = Math.min(nx - 1, Math.ceil(grid.i(sx + reach)))
      const j0 = Math.max(0, Math.floor(grid.j(sd - reach)))
      const j1 = Math.min(nd - 1, Math.ceil(grid.j(sd + reach)))
      const r2 = round * round
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const k = j * nx + i
          const dx = px[k] - sx
          const dd = pd[k] - sd
          const dist = Math.sqrt(dx * dx + dd * dd + r2) - round
          if (dist > reach) continue
          const h = sy - (slope * dist * uneven[k]) / (1 + 0.16 * dist)
          if (h > rock[k]) rock[k] = h
          if (crest && dist < crestNear[k]) crestNear[k] = dist
        }
    }
  }

  for (let j = 0; j < nd; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i
      const x = grid.x(i)
      const d = grid.d(j)
      const h = smax(rock[k], floor[k], 0.16)
      const face = smooth(0.0, 0.25, crestNear[k]) * smooth(0.12, 0.5, h)
      grid.data[k] = h + face * 0.075 * (ridged(x * 3.6, d * 2.6, 5) - 0.5) + 0.012 * fbm(x * 6, d * 6, 4)
    }
  return { grid }
}

/** Pull the crests back onto the traced lines, and let nothing rise above the skyline. */
export function fitCrests(grid, { radius = 0.22, passes = 3, soft = false } = {}) {
  const { nx, nd } = grid
  const lines = crestSamples(soft ? 6 : 1).filter((line) => SOFT.has(line.name) === soft)
  for (let pass = 0; pass < passes; pass++) {
    const sum = new Float32Array(nx * nd)
    const wsum = new Float32Array(nx * nd)
    const peak = new Float32Array(nx * nd)
    for (const { samples } of lines) {
      for (const [x, y, d] of samples) {
        const delta = y - grid.at(x, d)
        const r = Math.ceil(radius / grid.cell)
        const ci = Math.round(grid.i(x))
        const cj = Math.round(grid.j(d))
        for (let j = Math.max(0, cj - r); j <= Math.min(nd - 1, cj + r); j++)
          for (let i = Math.max(0, ci - r); i <= Math.min(nx - 1, ci + r); i++) {
            const q = Math.hypot(grid.x(i) - x, grid.d(j) - d) / radius
            if (q >= 1) continue
            const near = 1 / (0.004 + q * q)
            const fade = (1 - q * q) ** 2
            const k = j * nx + i
            sum[k] += delta * near
            wsum[k] += near
            if (fade > peak[k]) peak[k] = fade
          }
      }
    }
    for (let k = 0; k < nx * nd; k++) if (wsum[k] > 0) grid.data[k] += (sum[k] / wsum[k]) * peak[k]
    clampToSkyline(grid)
  }
}

export function clampToSkyline(grid) {
  const { nx, nd } = grid
  for (let j = 0; j < nd; j++) {
    const d = grid.d(j)
    if (d < 1.2) continue
    for (let i = 0; i < nx; i++) {
      const sx = cx + (grid.x(i) / d) * focal
      if (sx < 0 || sx > 1599) continue
      const s0 = skyline[Math.floor(sx)]
      const s1 = skyline[Math.min(1599, Math.floor(sx) + 1)]
      const sy = s0 + (s1 - s0) * (sx % 1)
      const limit = scene.eye - ((sy - cy) / focal) * d
      const k = j * nx + i
      if (grid.data[k] > limit) grid.data[k] = limit
    }
  }
}

/** How far the rebuilt skyline is from the traced one, in pixels of the 1600 px design. */
export function skylineError(grid) {
  const err = []
  for (let sx = 2; sx < 1598; sx += 2) {
    let top = 9999
    for (let d = 1.5; d < 16; d += 0.004) {
      const y = grid.at(((sx - cx) / focal) * d, d)
      const s = project(0, y, d)[1]
      if (s < top) top = s
    }
    err.push(Math.abs(top - skyline[sx]))
  }
  err.sort((a, b) => a - b)
  return { median: err[err.length >> 1], p95: err[Math.floor(err.length * 0.95)], max: err[err.length - 1] }
}
