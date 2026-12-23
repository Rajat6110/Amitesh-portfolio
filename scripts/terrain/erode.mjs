import { rng } from '../../three/terrain/noise.ts'

/**
 * Rain on the mountain. Each drop runs downhill, picks up rock where it is fast
 * and lays it down where it slows, which is what carves real gullies and fans.
 */
export function erode(grid, { drops, seed = 5, radius = 3, life = 48, erodeRate = 0.28, depositRate = 0.24, capacity = 5, hold = null }) {
  const { nx, nd } = grid
  const h = grid.data
  const scale = 1 / grid.cell
  for (let k = 0; k < h.length; k++) h[k] *= scale
  const random = rng(seed)

  const brush = []
  let total = 0
  for (let y = -radius; y <= radius; y++)
    for (let x = -radius; x <= radius; x++) {
      const w = radius - Math.hypot(x, y)
      if (w > 0) {
        brush.push([x, y, w])
        total += w
      }
    }
  for (const b of brush) b[2] /= total

  const inertia = 0.06
  for (let n = 0; n < drops; n++) {
    let px = random() * (nx - 3) + 1
    let py = random() * (nd - 3) + 1
    let dx = 0
    let dy = 0
    let speed = 1
    let water = 1
    let sediment = 0
    for (let step = 0; step < life; step++) {
      const ix = px | 0
      const iy = py | 0
      const u = px - ix
      const v = py - iy
      const k = iy * nx + ix
      const a = h[k]
      const b = h[k + 1]
      const c = h[k + nx]
      const e = h[k + nx + 1]
      const gx = (b - a) * (1 - v) + (e - c) * v
      const gy = (c - a) * (1 - u) + (e - b) * u
      const here = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + e * u * v
      dx = dx * inertia - gx * (1 - inertia)
      dy = dy * inertia - gy * (1 - inertia)
      const len = Math.hypot(dx, dy)
      if (len < 1e-6) break
      dx /= len
      dy /= len
      px += dx
      py += dy
      if (px < radius + 1 || px >= nx - radius - 2 || py < radius + 1 || py >= nd - radius - 2) break
      const jx = px | 0
      const jy = py | 0
      const s = px - jx
      const t = py - jy
      const q = jy * nx + jx
      const next = h[q] * (1 - s) * (1 - t) + h[q + 1] * s * (1 - t) + h[q + nx] * (1 - s) * t + h[q + nx + 1] * s * t
      const drop = next - here
      const limit = Math.max(-drop, 0.01) * speed * water * capacity
      if (sediment > limit || drop > 0) {
        const give = drop > 0 ? Math.min(drop, sediment) : (sediment - limit) * depositRate
        sediment -= give
        h[k] += give * (1 - u) * (1 - v)
        h[k + 1] += give * u * (1 - v)
        h[k + nx] += give * (1 - u) * v
        h[k + nx + 1] += give * u * v
      } else {
        const take = Math.min((limit - sediment) * erodeRate, -drop)
        const keep = hold ? hold[k] : 1
        for (const [bx, by, w] of brush) h[(iy + by) * nx + ix + bx] -= take * w * keep
        sediment += take * keep
      }
      speed = Math.sqrt(Math.max(0, speed * speed - drop * 3.2))
      if (speed > 6) speed = 6
      water *= 0.985
    }
  }
  for (let k = 0; k < h.length; k++) h[k] /= scale
}

/** Loose rock slides until no slope is steeper than `talus`. */
export function settle(grid, { talus = 2.2, passes = 12, rate = 0.35 }) {
  const { nx, nd, data: h } = grid
  const limit = talus * grid.cell
  for (let p = 0; p < passes; p++)
    for (let j = 1; j < nd - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const k = j * nx + i
        for (const o of [1, nx, nx + 1, nx - 1]) {
          const reach = o === 1 || o === nx ? limit : limit * Math.SQRT2
          const diff = h[k] - h[k + o]
          if (diff > reach) {
            const move = (diff - reach) * rate
            h[k] -= move
            h[k + o] += move
          } else if (-diff > reach) {
            const move = (-diff - reach) * rate
            h[k] += move
            h[k + o] -= move
          }
        }
      }
}
