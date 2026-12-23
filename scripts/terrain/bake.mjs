import { Grid } from './grid.mjs'

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Soft sun visibility, 0 in shadow to 1 in light. `light` is [right, up, towards viewer]. */
export function bakeSun(grid, light, { softness = 0.04, reach = 6 } = {}) {
  const len = Math.hypot(light[0], light[2])
  const ux = light[0] / len
  const ud = -light[2] / len
  const slope = light[1] / len
  const out = new Grid(grid.nx, grid.nd)
  const { nx, nd, cell, data: h } = grid
  for (let j = 0; j < nd; j++)
    for (let i = 0; i < nx; i++) {
      const here = h[j * nx + i]
      let open = 1
      for (let t = 1.5; t * cell < reach; t = t * 1.045 + 0.35) {
        const fi = i + ux * t
        const fj = j + ud * t
        if (fi < 0 || fj < 0 || fi > nx - 2 || fj > nd - 2) break
        const a = fi | 0
        const b = fj | 0
        const u = fi - a
        const v = fj - b
        const k = b * nx + a
        const y = (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + nx] * (1 - u) + h[k + nx + 1] * u) * v
        const angle = (y - here) / (t * cell)
        const clear = (slope - angle) / softness
        if (clear < open) {
          open = clear
          if (open < -1) break
        }
      }
      out.data[j * nx + i] = smooth(-1, 1, open)
    }
  return out
}

/** Ambient occlusion from the horizon in sixteen directions. */
export function bakeSky(grid, { directions = 16, reach = 1.6 } = {}) {
  const out = new Grid(grid.nx, grid.nd)
  const { nx, nd, cell, data: h } = grid
  const dirs = Array.from({ length: directions }, (_, k) => {
    const a = ((k + 0.5) / directions) * Math.PI * 2
    return [Math.cos(a), Math.sin(a)]
  })
  for (let j = 0; j < nd; j++)
    for (let i = 0; i < nx; i++) {
      const here = h[j * nx + i]
      let sum = 0
      for (const [ux, ud] of dirs) {
        let horizon = 0
        for (let t = 1.2; t * cell < reach; t *= 1.55) {
          const a = Math.min(nx - 1, Math.max(0, Math.round(i + ux * t)))
          const b = Math.min(nd - 1, Math.max(0, Math.round(j + ud * t)))
          const angle = ((h[b * nx + a] - here) / (t * cell)) * (1 - (t * cell) / (reach * 1.3))
          if (angle > horizon) horizon = angle
        }
        sum += 1 - horizon / Math.sqrt(1 + horizon * horizon)
      }
      out.data[j * nx + i] = sum / directions
    }
  return out
}

/** Surface tilt to the right and towards the viewer, before normalising. */
export function bakeTilt(grid) {
  const { nx, nd, cell, data: h } = grid
  const right = new Grid(nx, nd)
  const front = new Grid(nx, nd)
  for (let j = 0; j < nd; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i
      const e = h[i < nx - 1 ? k + 1 : k]
      const w = h[i > 0 ? k - 1 : k]
      const f = h[j < nd - 1 ? k + nx : k]
      const n = h[j > 0 ? k - nx : k]
      right.data[k] = (w - e) / (2 * cell)
      front.data[k] = (f - n) / (2 * cell)
    }
  return { right, front }
}
