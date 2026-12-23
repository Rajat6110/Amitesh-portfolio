import { contours } from 'd3-contour'
import type { Point } from './landscape'

export interface Sheet {
  width: number
  height: number
  /** Distance between two samples. */
  cell: number
  levels: number[]
  /** How far the surface runs past the picture, so lines leave it cleanly. */
  margin?: number
}

type Surface = (x: number, y: number) => number
type Ring = Point[]

function rings(surface: Surface, { width, height, cell, levels, margin = 0 }: Sheet): { level: number; rings: Ring[] }[] {
  const cols = Math.ceil((width + 2 * margin) / cell) + 1
  const rows = Math.ceil((height + 2 * margin) / cell) + 1
  const values: number[] = []
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) values.push(surface(i * cell - margin, j * cell - margin))
  return contours()
    .size([cols, rows])
    .smooth(true)
    .thresholds(levels)(values)
    .map(({ value, coordinates }) => ({
      level: value,
      rings: coordinates.flat().map((ring) => ring.map(([x, y]): Point => [((x ?? 0) - 0.5) * cell - margin, ((y ?? 0) - 0.5) * cell - margin])),
    }))
}

/** Height lines of a surface as smooth SVG paths. Runs while the site is built, never in the browser. */
export function contourPaths(surface: Surface, sheet: Sheet): { level: number; d: string }[] {
  const { width, height, cell, margin = 0 } = sheet
  const onFrame = ([x, y]: Point) => x <= cell * 0.01 - margin || y <= cell * 0.01 - margin || x >= width + margin - cell * 0.51 || y >= height + margin - cell * 0.51
  return rings(surface, sheet).map(({ level, rings }) => ({
    level,
    d: rings
      .flatMap((ring) => split(ring, onFrame))
      .map((run) => draw(thin(run, cell * 1.3)))
      .join(''),
  }))
}

/** Everything above each level, as closed shapes to fill. */
export function contourAreas(surface: Surface, sheet: Sheet): { level: number; d: string }[] {
  return rings(surface, sheet).map(({ level, rings }) => ({ level, d: rings.map((ring) => draw(thin(ring, sheet.cell * 1.3), true)).join('') }))
}

/** Cuts a ring where it runs along the frame. The first and last piece of a cut ring are one line. */
function split(ring: Ring, onFrame: (p: Point) => boolean): Ring[] {
  const runs: Ring[] = [[]]
  for (const p of ring) {
    const run = runs[runs.length - 1]!
    if (!onFrame(p)) run.push(p)
    else if (run.length) runs.push([])
  }
  if (runs.length > 1) runs[0] = [...runs.pop()!, ...runs[0]!]
  return runs
}

function thin(run: Ring, gap: number): Ring {
  const kept: Ring = []
  for (const p of run) {
    const last = kept[kept.length - 1]
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > gap) kept.push(p)
  }
  return kept
}

const round = (v: number) => Math.round(v * 10) / 10

/** A smooth line through the middle of every pair of points. */
function draw(run: Ring, close = false): string {
  if (run.length < 4) return ''
  const [first, second, last] = [run[0]!, run[1]!, run[run.length - 1]!]
  const closed = close || Math.hypot(first[0] - last[0], first[1] - last[1]) < 40
  const points = closed ? [...run, first, second] : run
  const middle = (a: Point, b: Point): Point => [round((a[0] + b[0]) / 2), round((a[1] + b[1]) / 2)]
  let d = `M${middle(points[0]!, points[1]!).join(' ')}`
  for (let i = 1; i < points.length - 1; i++) d += `Q${points[i]!.map(round).join(' ')} ${middle(points[i]!, points[i + 1]!).join(' ')}`
  return close ? `${d}Z` : d
}
