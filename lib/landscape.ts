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

/** Which way is down from here, as a step of length 1, and how steep it is. */
export function downhill(u: number, v: number): { way: Point; steep: number } {
  const [gu, gv] = slope(u, v)
  const steep = Math.hypot(gu, gv)
  return { way: steep > 0 ? [-gu / steep, -gv / steep] : [0, 0], steep }
}

/** Whether the ground rises on every side. It is flat on the ridge between two valleys as well, but there it does not. */
function inValley(u: number, v: number): boolean {
  const e = 1e-3
  const here = loss(u, v)
  const uu = (loss(u + e, v) - 2 * here + loss(u - e, v)) / e ** 2
  const vv = (loss(u, v + e) - 2 * here + loss(u, v - e)) / e ** 2
  const uv = (loss(u + e, v + e) - loss(u + e, v - e) - loss(u - e, v + e) + loss(u - e, v - e)) / (4 * e ** 2)
  return uu > 0 && uu * vv > uv ** 2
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
    // Slow alone is not enough: where a walk turns around, it is slow on a steep slope.
    if (Math.hypot(...move) < 0.012 && Math.hypot(gu, gv) < 0.12 && inValley(u, v)) break
  }
  return path
}

export const start: Point = [-1.16, -0.96]

/** How far the map in About reaches to each side, and how large it is drawn. */
export const sheet = { u: 1.5, v: 1.3 }
export const paper = { width: 640, height: 520 }

export const toPaper = ([u, v]: Point): Point => [((u / sheet.u + 1) / 2) * paper.width, ((v / sheet.v + 1) / 2) * paper.height]
export const toMap = ([x, y]: Point): Point => [((x / paper.width) * 2 - 1) * sheet.u, ((y / paper.height) * 2 - 1) * sheet.v]

/** Some walks end in the smaller valley, where every way out leads uphill. */
export function isStuck(path: Point[]): boolean {
  const height = (path: Point[]) => loss(...path[path.length - 1]!)
  return height(path) > height(descend(start)) + 0.1
}
