import { rng } from '../../three/terrain/noise.ts'

const DI = [1, -1, 0, 0, 1, 1, -1, -1]
const DJ = [0, 0, 1, -1, 1, -1, 1, -1]
const DL = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2]

/**
 * River-network erosion (stream power law). Water collects downhill, and the more
 * of it passes a point, the deeper it cuts. `pull` lets the ground rise back
 * towards its original height, so the range keeps its mass while valleys form.
 */
export function carve(grid, { passes, strength, exponent = 0.45, pull = 0.12, talus = 1.5, seed = 3, hold = null, cliff = null }) {
  const { nx, nd, data: h } = grid
  const n = nx * nd
  const target = Float32Array.from(h)
  const filled = new Float32Array(n)
  const order = new Int32Array(n)
  const receiver = new Int32Array(n)
  const dist = new Float32Array(n)
  const area = new Float32Array(n)
  const seen = new Uint8Array(n)
  const heap = new Int32Array(n + 1)
  const random = rng(seed)
  const jitter = Float32Array.from({ length: n }, () => (random() - 0.5) * 0.25 * grid.cell)
  const offset = DI.map((di, m) => DJ[m] * nx + di)

  for (let p = 0; p < passes; p++) {
    // Visit cells from the lowest edge inwards, so every cell knows where its water goes.
    let size = 0
    const push = (k) => {
      let c = ++size
      const v = filled[k]
      while (c > 1) {
        const up = c >> 1
        if (filled[heap[up]] <= v) break
        heap[c] = heap[up]
        c = up
      }
      heap[c] = k
    }
    const pop = () => {
      const top = heap[1]
      const last = heap[size--]
      const v = filled[last]
      let c = 1
      for (;;) {
        let m = c << 1
        if (m > size) break
        if (m < size && filled[heap[m + 1]] < filled[heap[m]]) m++
        if (filled[heap[m]] >= v) break
        heap[c] = heap[m]
        c = m
      }
      heap[c] = last
      return top
    }
    seen.fill(0)
    for (let k = 0; k < n; k++) {
      filled[k] = h[k] + jitter[k]
      receiver[k] = k
      area[k] = 1
    }
    for (let i = 0; i < nx; i++)
      for (const k of [i, (nd - 1) * nx + i]) if (!seen[k]) { seen[k] = 1; push(k) }
    for (let j = 0; j < nd; j++)
      for (const k of [j * nx, j * nx + nx - 1]) if (!seen[k]) { seen[k] = 1; push(k) }
    let count = 0
    while (size > 0) {
      const k = pop()
      order[count++] = k
      const i = k % nx
      const j = (k - i) / nx
      for (let m = 0; m < 8; m++) {
        const a = i + DI[m]
        const b = j + DJ[m]
        if (a < 0 || b < 0 || a >= nx || b >= nd) continue
        const q = k + offset[m]
        if (seen[q]) continue
        seen[q] = 1
        if (filled[q] <= filled[k]) filled[q] = filled[k] + 1e-6
        receiver[q] = k
        dist[q] = DL[m]
        push(q)
      }
    }
    // Steepest neighbour wins over the first one that reached the cell.
    for (let c = 0; c < n; c++) {
      const k = order[c]
      const i = k % nx
      const j = (k - i) / nx
      if (i === 0 || j === 0 || i === nx - 1 || j === nd - 1) continue
      let best = (filled[k] - filled[receiver[k]]) / dist[k]
      for (let m = 0; m < 8; m++) {
        const q = k + offset[m]
        const s = (filled[k] - filled[q]) / DL[m]
        if (s > best) {
          best = s
          receiver[k] = q
          dist[k] = DL[m]
        }
      }
    }
    for (let c = n - 1; c >= 0; c--) {
      const k = order[c]
      if (receiver[k] !== k) area[receiver[k]] += area[k]
    }
    for (let c = 0; c < n; c++) {
      const k = order[c]
      const r = receiver[k]
      let v = h[k] + (target[k] - h[k]) * pull
      if (r !== k) {
        const f = (strength * Math.pow(area[k], exponent) * (hold ? hold[k] : 1)) / dist[k]
        const down = h[r]
        if (v > down) {
          v = (v + f * down) / (1 + f)
          const steepest = down + talus * (cliff ? cliff[k] : 1) * grid.cell * dist[k]
          if (v > steepest) v += (steepest - v) * 0.5
        }
      }
      h[k] = v
    }
  }
  return { area }
}

/** Soften gentle ground more than steep rock, so scree is smooth and ridges stay sharp. */
export function weather(grid, { passes = 4, low = 0.35, high = 1.1, rate = 0.22 }) {
  const { nx, nd } = grid
  const h = grid.data
  const next = Float32Array.from(h)
  for (let p = 0; p < passes; p++) {
    for (let j = 1; j < nd - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const k = j * nx + i
        const gx = (h[k + 1] - h[k - 1]) / (2 * grid.cell)
        const gd = (h[k + nx] - h[k - nx]) / (2 * grid.cell)
        const s = Math.hypot(gx, gd)
        const t = Math.min(1, Math.max(0, (high - s) / (high - low)))
        const lap = h[k + 1] + h[k - 1] + h[k + nx] + h[k - nx] - 4 * h[k]
        next[k] = h[k] + lap * rate * t
      }
    h.set(next)
  }
}
