export type Point = [x: number, y: number]

/** Places are worked out with fractions, so they can miss an edge by a hair. */
const same = (a: number, b: number) => Math.abs(a - b) < 0.01

/**
 * The outline of a rounded box in two halves, for a line that comes in at one place and goes out at another.
 * Both run clockwise: the first from the way in to the way out, the second from the way out back to the way in.
 */
export function around(width: number, height: number, radius: number, from: Point, to: Point): [string, string] {
  const edge = 2 * (width + height)
  const corners = [width, width + height, 2 * width + height, edge]

  /** How far a point is from the top left corner, clockwise along the edge. */
  const place = ([x, y]: Point) => (same(y, 0) ? x : same(x, width) ? width + y : same(y, height) ? 2 * width + height - x : edge - y)
  const at = (distance: number): Point => {
    const d = distance % edge
    if (d < width) return [d, 0]
    if (d < width + height) return [width, d - width]
    if (d < 2 * width + height) return [2 * width + height - d, height]
    return [0, edge - d]
  }
  const walk = (a: Point, b: Point) => {
    const start = place(a)
    const end = place(b) > start ? place(b) : place(b) + edge
    const turns = [...corners, ...corners.map((c) => c + edge)].filter((c) => c > start && c < end)
    return `M${a.join(' ')}${turns.map((c) => `L${at(c - radius).join(' ')}A${radius} ${radius} 0 0 1 ${at(c + radius).join(' ')}`).join('')}L${b.join(' ')}`
  }
  return [walk(from, to), walk(to, from)]
}

/** The place across the box. The first box has no way in and the last one no way out, so the line starts or ends there. */
export const opposite = (width: number, height: number, [x, y]: Point): Point => [width - x, height - y]
