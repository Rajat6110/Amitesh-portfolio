import { scene } from './crests.mjs'

const { focal, cx, cy } = scene.frame

/** The line drawn in the approved home screen, from summit to valley. */
const SCREEN_PATH = [
  [1071, 458], [1056, 484], [1046, 530], [1034, 580], [1018, 622], [1004, 668], [997, 712], [998, 762], [1028, 790],
  [1062, 811], [1112, 836], [1310, 918], [1382, 942], [1432, 1000], [1470, 1060], [1500, 1130],
]

/** The ground behind a point of the drawing. The drawn summit can lie a hair above the finished one: then look a little lower. */
function hit(grid, sx, sy) {
  for (let down = 0; down <= 12; down++)
    for (let d = 1.2; d < 16; d += 0.004) {
      const x = ((sx - cx) / focal) * d
      const y = scene.eye - ((sy + down - cy) / focal) * d
      if (grid.at(x, d) >= y) return [x, d]
    }
  throw new Error(`There is no ground at ${sx}, ${sy}`)
}

/** Uphill from a place, until nothing next to it is higher. */
function uphill(grid, start) {
  let best = start
  for (let last = null; best !== last; ) {
    last = best
    const [x, d] = last
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        const place = [x + di * grid.cell, d + dj * grid.cell]
        if (grid.at(...place) > grid.at(...best)) best = place
      }
  }
  return best
}

/**
 * Walk between the drawn points over the ground, preferring gentle slopes,
 * so the trail stays believable when the camera moves.
 */
export function layTrail(full) {
  const grid = full.resample(512, Math.round((512 * full.nd) / full.nx))
  const { nx, nd, cell, data: h } = grid
  // Ground the viewer cannot see costs more, so the trail stays in sight.
  const hidden = new Uint8Array(nx * nd)
  for (let j = 0; j < nd; j++)
    for (let i = 0; i < nx; i++) {
      const x = grid.x(i)
      const d = grid.d(j)
      if (d < 1.4) continue
      const rise = (h[j * nx + i] - scene.eye) / d
      for (let near = 1.3; near < d - 0.12; near += 0.05)
        if ((grid.at((x / d) * near, near) - scene.eye) / near > rise + 0.002) {
          hidden[j * nx + i] = 1
          break
        }
    }
  const [top, ...below] = SCREEN_PATH.map(([sx, sy]) => hit(full, sx, sy))
  const stops = [uphill(full, top), ...below]
  const path = []
  for (let s = 0; s < stops.length - 1; s++) {
    const [a, b] = [stops[s], stops[s + 1]].map(([x, d]) => Math.round(grid.j(d)) * nx + Math.round(grid.i(x)))
    const ai = a % nx
    const aj = (a - ai) / nx
    const bi = b % nx
    const bj = (b - bi) / nx
    const cost = new Float32Array(nx * nd).fill(Infinity)
    const from = new Int32Array(nx * nd).fill(-1)
    const open = [[0, a]]
    cost[a] = 0
    while (open.length) {
      let m = 0
      for (let q = 1; q < open.length; q++) if (open[q][0] < open[m][0]) m = q
      const [, k] = open.splice(m, 1)[0]
      if (k === b) break
      const i = k % nx
      const j = (k - i) / nx
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue
          const p = i + di
          const q = j + dj
          if (p < 1 || q < 1 || p >= nx - 1 || q >= nd - 1) continue
          const n = q * nx + p
          const run = Math.hypot(di, dj) * cell
          const grade = Math.abs(h[n] - h[k]) / run
          // Distance from the straight line keeps the drawn shape.
          const away = Math.abs((bi - ai) * (aj - q) - (ai - p) * (bj - aj)) / (Math.hypot(bi - ai, bj - aj) || 1)
          const c = cost[k] + run * (1 + grade * grade * 1.1 + away * 0.12 + hidden[n] * 9)
          if (c < cost[n]) {
            cost[n] = c
            from[n] = k
            open.push([c + Math.hypot(p - bi, q - bj) * cell, n])
          }
        }
    }
    const leg = []
    for (let k = b; k !== -1 && k !== a; k = from[k]) leg.push(k)
    path.push(...leg.reverse().map((k) => [grid.x(k % nx), grid.d(Math.floor(k / nx))]))
  }
  path[0] = stops[0]
  let line = path
  for (let pass = 0; pass < 14; pass++)
    line = line.map((p, i) => {
      if (i === 0 || i === line.length - 1) return p
      return [0, 1].map((c) => (line[i - 1][c] + p[c] * 2 + line[i + 1][c]) / 4)
    })
  // Even steps along the ground.
  const points = [line[0]]
  let left = 0.03
  for (let i = 1; i < line.length; i++) {
    let [x, d] = line[i - 1]
    let run = Math.hypot(line[i][0] - x, line[i][1] - d)
    while (run >= left) {
      const t = left / run
      x += (line[i][0] - x) * t
      d += (line[i][1] - d) * t
      points.push([x, d])
      run -= left
      left = 0.03
    }
    left -= run
  }
  return points.map(([x, d]) => [x, full.at(x, d), d])
}

/** Glow of the trail on the ground around it, 0 to 1. */
export function trailGlow(grid, trail, reach = 0.7) {
  const { nx, nd, cell } = grid
  const near = new Float32Array(nx * nd).fill(reach)
  const r = Math.ceil(reach / cell)
  for (const [x, y, d] of trail) {
    const ci = Math.round(grid.i(x))
    const cj = Math.round(grid.j(d))
    for (let j = Math.max(0, cj - r); j <= Math.min(nd - 1, cj + r); j++)
      for (let i = Math.max(0, ci - r); i <= Math.min(nx - 1, ci + r); i++) {
        const k = j * nx + i
        const dist = Math.hypot(grid.x(i) - x, grid.d(j) - d, grid.data[k] - y)
        if (dist < near[k]) near[k] = dist
      }
  }
  return near.map((v) => Math.max(0, Math.exp(-v * 10) - Math.exp(-reach * 10)))
}
