export type Point = [number, number]

/**
 * A small loss landscape on about -1.5 to 1.5: one deep valley, one shallow one, and a ridge between them.
 * The figure in About and the machine learning layer in My learnings both use it.
 */
export function loss(u: number, v: number): number {
  const well = (cu: number, cv: number, su: number, sv: number, depth: number) => -depth * Math.exp(-(((u - cu) / su) ** 2) - ((v - cv) / sv) ** 2)
  return 0.2 * u * u + 0.26 * v * v + 0.1 * u * v + well(0.62, 0.38, 0.72, 0.52, 1.05) + well(-0.86, 0.74, 0.36, 0.34, 0.4) + 0.05 * Math.sin(3.1 * u + 1) * Math.cos(2.7 * v)
}

function slope(u: number, v: number): Point {
  const e = 1e-4
  return [(loss(u + e, v) - loss(u - e, v)) / (2 * e), (loss(u, v + e) - loss(u, v - e)) / (2 * e)]
}

/** Gradient descent with a little momentum. It only ever sees the slope under its feet. */
export function descend(start: Point, { rate = 0.13, keep = 0.55, most = 60 } = {}): Point[] {
  const path: Point[] = [start]
  let move: Point = [0, 0]
  for (let i = 0; i < most; i++) {
    const [u, v] = path[path.length - 1]!
    const [gu, gv] = slope(u, v)
    move = [keep * move[0] - rate * gu, keep * move[1] - rate * gv]
    path.push([u + move[0], v + move[1]])
    if (Math.hypot(...move) < 0.012) break
  }
  return path
}

export const start: Point = [-1.16, -0.96]
