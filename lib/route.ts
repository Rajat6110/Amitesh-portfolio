import type { Point } from './landscape'

type Curve = [Point, Point, Point, Point]

/** A smooth walk through every pin. It leaves a pin downhill or uphill and arrives the same way, so names beside the pins stay clear. */
export function walk(pins: Point[]): Curve[] {
  return pins.slice(1).map((to, i) => {
    const from = pins[i]!
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
    return [from, [from[0] + dx * 0.05, from[1] + dy * 0.62], [to[0] + dx * 0.06, to[1] - dy * 0.95], to]
  })
}

export const toPath = (curves: Curve[]) =>
  curves.map(([from, a, b, to], i) => `${i ? '' : `M${from.map(Math.round).join(' ')}`}C${[a, b, to].map((p) => p.map(Math.round).join(' ')).join(' ')}`).join('')

/** The side of a pin that the walk crosses the least. Names go there, on the right if both are free. */
export function freeSide(curves: Curve[], [x, y]: Point, label = { from: 24, to: 170, height: 30 }): 'left' | 'right' {
  let left = 0
  let right = 0
  for (const curve of curves) {
    for (let t = 0; t <= 1; t += 0.01) {
      const [px, py] = at(curve, t)
      if (Math.abs(py - y) > label.height) continue
      if (px - x > label.from && px - x < label.to) right++
      if (x - px > label.from && x - px < label.to) left++
    }
  }
  return right <= left ? 'right' : 'left'
}

function at([p0, p1, p2, p3]: Curve, t: number): Point {
  const s = 1 - t
  const mix = (k: 0 | 1) => s ** 3 * p0[k] + 3 * s * s * t * p1[k] + 3 * s * t * t * p2[k] + t ** 3 * p3[k]
  return [mix(0), mix(1)]
}
