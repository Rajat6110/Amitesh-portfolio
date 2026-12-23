import { scene } from './crests.mjs'

const { x0, x1, d0, d1 } = scene.domain

/** A height grid over the scene. Row 0 is nearest to the viewer. */
export class Grid {
  constructor(nx, nd, data = new Float32Array(nx * nd)) {
    this.nx = nx
    this.nd = nd
    this.data = data
    this.cell = (x1 - x0) / nx
  }
  x(i) { return x0 + ((i + 0.5) / this.nx) * (x1 - x0) }
  d(j) { return d0 + ((j + 0.5) / this.nd) * (d1 - d0) }
  i(x) { return ((x - x0) / (x1 - x0)) * this.nx - 0.5 }
  j(d) { return ((d - d0) / (d1 - d0)) * this.nd - 0.5 }

  /** Bilinear sample at world x and depth. */
  at(x, d) {
    const fi = Math.min(this.nx - 1.001, Math.max(0, this.i(x)))
    const fj = Math.min(this.nd - 1.001, Math.max(0, this.j(d)))
    const i = fi | 0
    const j = fj | 0
    const u = fi - i
    const v = fj - j
    const k = j * this.nx + i
    const h = this.data
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + this.nx] * (1 - u) + h[k + this.nx + 1] * u) * v
  }

  /** Smooth (Catmull-Rom) resample to another size. */
  resample(nx, nd) {
    const tmp = new Float32Array(nx * this.nd)
    const w = (t) => [
      -0.5 * t ** 3 + t ** 2 - 0.5 * t,
      1.5 * t ** 3 - 2.5 * t ** 2 + 1,
      -1.5 * t ** 3 + 2 * t ** 2 + 0.5 * t,
      0.5 * t ** 3 - 0.5 * t ** 2,
    ]
    const clamp = (v, n) => (v < 0 ? 0 : v >= n ? n - 1 : v)
    for (let i = 0; i < nx; i++) {
      const f = ((i + 0.5) / nx) * this.nx - 0.5
      const b = Math.floor(f)
      const c = w(f - b)
      const ix = [-1, 0, 1, 2].map((o) => clamp(b + o, this.nx))
      for (let j = 0; j < this.nd; j++) {
        const r = j * this.nx
        tmp[j * nx + i] = c[0] * this.data[r + ix[0]] + c[1] * this.data[r + ix[1]] + c[2] * this.data[r + ix[2]] + c[3] * this.data[r + ix[3]]
      }
    }
    const out = new Grid(nx, nd)
    for (let j = 0; j < nd; j++) {
      const f = ((j + 0.5) / nd) * this.nd - 0.5
      const b = Math.floor(f)
      const c = w(f - b)
      const jy = [-1, 0, 1, 2].map((o) => clamp(b + o, this.nd) * nx)
      for (let i = 0; i < nx; i++)
        out.data[j * nx + i] = c[0] * tmp[jy[0] + i] + c[1] * tmp[jy[1] + i] + c[2] * tmp[jy[2] + i] + c[3] * tmp[jy[3] + i]
    }
    return out
  }
}
