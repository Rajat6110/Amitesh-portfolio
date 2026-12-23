import { makeNoise, rng } from './noise.ts'
import { heightAt, placeAt, type Terrain } from './pack.ts'
import scene from './scene.json' with { type: 'json' }

/**
 * Plain arrays for everything that is drawn on the mountain. Nothing here needs a browser,
 * so it can run in a background thread and in tests.
 */

/** The size of one square of the wireframe, and the nearest crossing to a place. */
export const GRID = 0.165
export const crossing = (x: number, d: number): [x: number, d: number] => [scene.domain.x0 + Math.round((x - scene.domain.x0) / GRID) * GRID, Math.round(d / GRID) * GRID]

/** Where a place sits across the approved screen: 0 at its left edge, 1 at its right. */
export const across = (x: number, d: number) => 0.5 + (x / Math.max(d, 0.2)) * (scene.frame.focal / scene.frame.width)

export function fanMesh(terrain: Terrain) {
  const { fan, heights } = terrain
  const { columns, rows } = fan
  const position = new Float32Array(columns * rows * 3)
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < columns; c++) {
      const k = r * columns + c
      const [x, d] = placeAt(fan, c, r)
      position[k * 3] = x
      position[k * 3 + 1] = heights[k]!
      position[k * 3 + 2] = -d
    }
  const index = new Uint32Array((columns - 1) * (rows - 1) * 6)
  let q = 0
  // From the back to the front: the soft edge of a crest then blends with the ground behind it.
  for (let r = rows - 2; r >= 0; r--)
    for (let c = 0; c < columns - 1; c++) {
      const a = r * columns + c
      const b = a + columns
      index[q++] = a
      index[q++] = a + 1
      index[q++] = b
      index[q++] = b
      index[q++] = a + 1
      index[q++] = b + 1
    }
  return { position, index }
}

/** The part of the design that gets lines and points, from its left edge (0) to its right (1). */
export type Range = [from: number, to: number]
const everywhere: Range = [-0.1, 1.1]

/** The mesh of the loss landscape, as short strips from one place to the next. */
export function wires(terrain: Terrain, step: number, [first, final]: Range = everywhere) {
  const { noise } = makeNoise(17)
  const random = rng(23)
  const from: number[] = []
  const to: number[] = []
  const look: number[] = []

  const run = (points: [number, number][], line: number, strength: number) => {
    const seed = random()
    let last: [number, number, number] | null = null
    points.forEach(([x, d], i) => {
      const a = across(x, d)
      if (a < first || a > final) {
        last = null
        return
      }
      const p: [number, number, number] = [x, heightAt(terrain, x, d), -d]
      if (last) {
        // Uneven brightness along each line, like light catching thread.
        const glint = 0.62 + 0.5 * noise(i * step * 2.3 + seed * 40, line * 1.7) + (noise(i * step * 9 + seed * 90, line) > 0.42 ? 0.45 : 0)
        from.push(...last)
        to.push(...p)
        look.push(Math.min(1, Math.max(0.08, strength * glint)), line)
      }
      last = p
    })
  }

  // Steps grow with distance, because far lines are shorter on screen.
  const pace = (d: number) => step * Math.max(0.35, d * 0.14)
  for (let x = scene.domain.x0; x <= scene.domain.x1; x += GRID) {
    const points: [number, number][] = []
    for (let d = 1.4; d <= 13.6; d += pace(d)) points.push([x, d])
    run(points, x / GRID, 0.72)
  }
  for (let d = 1.65; d <= 13.2; d += GRID) {
    const points: [number, number][] = []
    for (let x = -0.72 * d; x <= 0.72 * d; x += pace(d)) points.push([x, d])
    run(points, d / GRID + 200, 0.32)
  }
  return { from: new Float32Array(from), to: new Float32Array(to), look: new Float32Array(look) }
}

export type Dot = { x: number; y: number; size: number; ember: boolean; wait: number }

/**
 * The first data points of the intro, placed in parts of the screen.
 * The page draws them before the 3D scene has loaded, and the scene carries on with the same ones.
 */
export function firstDots(count = 150): Dot[] {
  const random = rng(907)
  return Array.from({ length: count }, () => {
    const big = random()
    return {
      x: 0.02 + random() * 0.96,
      y: 0.03 + random() * 0.94,
      size: big < 0.6 ? 3 + random() * 2 : big < 0.9 ? 5.5 + random() * 3 : 9 + random() * 4,
      ember: random() < 0.78,
      wait: random(),
    }
  })
}

/** The scattered data the mountain is made from. */
export function pointCloud(terrain: Terrain, count: number, [first, final]: Range = [-0.0324, 1.0324]) {
  const random = rng(41)
  const outside = rng(77)
  const gauss = () => {
    const u = Math.max(1e-6, random())
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(random() * Math.PI * 2)
  }
  const position = new Float32Array(count * 3)
  const home = new Float32Array(count * 3)
  /** Size, brightness, ember or pale, and a number that is different for every point. */
  const look = new Float32Array(count * 4)
  /** Where a point enters the screen, from -1 to 1, when it sets off, and its first size. */
  const start = new Float32Array(count * 4)
  const dots = firstDots()
  for (let k = 0; k < count; k++) {
    const d = Math.sqrt(2.4 ** 2 + random() * (13 ** 2 - 2.4 ** 2))
    const x = (first + random() * (final - first) - 0.5) * (scene.frame.width / scene.frame.focal) * d
    const [gx, gd] = crossing(x, d)
    home.set([gx, heightAt(terrain, gx, gd), -gd], k * 3)
    const wide = random() < 0.12 ? 2.1 : 1
    const y = heightAt(terrain, x, d)
    position.set([x + gauss() * 0.16 * wide, y + (gauss() * 0.36 + 0.1) * wide * Math.min(1, d / 8), -(d + gauss() * 0.2 * wide)], k * 3)
    const big = random()
    const size = big < 0.8 ? 1.15 + random() * 0.75 : big < 0.97 ? 1.9 + random() * 1.1 : 3 + random() * 1.4
    const ember = random() < 0.065 ? 1 : 0
    const seed = random()
    const dot = dots[k]
    look.set([size, (0.28 + random() * 0.62) * (ember ? 1.1 : 1), dot ? (dot.ember ? 1 : 0) : ember, seed], k * 4)
    if (dot) start.set([dot.x * 2 - 1, 1 - dot.y * 2, 0, dot.size], k * 4)
    else {
      // The rest streams in from outside the screen, most of it from the left, where the data stays.
      const side = outside()
      const along = outside() * 2.6 - 1.3
      const out = 1.12 + outside() * 0.5
      const [sx, sy] = side < 0.52 ? [-out, along] : side < 0.76 ? [along, -out] : side < 0.88 ? [out, along] : [along, out]
      start.set([sx, sy, 0.04 + outside() * 0.96, 0], k * 4)
    }
  }
  return { position, home, look, start }
}

const step3 = (points: Float32Array, i: number): [number, number, number] => [points[i * 3]!, points[i * 3 + 1]!, points[i * 3 + 2]!]

/** How far along the trail each of its steps is, from 0 to 1. */
function lengths(trail: Float32Array) {
  const n = trail.length / 3
  const out = new Float32Array(n)
  for (let i = 1; i < n; i++) {
    const [a, b] = [step3(trail, i - 1), step3(trail, i)]
    out[i] = out[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  }
  const total = out[n - 1] || 1
  return out.map((v) => v / total)
}

/** A place on the trail, 0 at the summit and 1 in the valley: right, up and into the scene. */
export function trailAt(trail: Float32Array, progress: number): [number, number, number] {
  const at = lengths(trail)
  const n = at.length
  let i = 1
  while (i < n - 1 && at[i]! < progress) i++
  const t = Math.min(1, Math.max(0, (progress - at[i - 1]!) / (at[i]! - at[i - 1]! || 1)))
  const [a, b] = [step3(trail, i - 1), step3(trail, i)]
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

/** The trail as one ribbon. Each step knows its neighbours, so the ribbon can be turned to the screen. */
export function ribbon(trail: Float32Array) {
  const at = lengths(trail)
  const n = at.length
  const position = new Float32Array(n * 6)
  const before = new Float32Array(n * 6)
  const after = new Float32Array(n * 6)
  const look = new Float32Array(n * 6)
  const index = new Uint32Array((n - 1) * 6)
  const place = (list: Float32Array, k: number, i: number) => {
    const [x, y, d] = step3(trail, Math.min(n - 1, Math.max(0, i)))
    list.set([x, y, -d], k * 3)
  }
  for (let i = 0; i < n; i++) {
    for (const side of [0, 1]) {
      const k = i * 2 + side
      place(position, k, i)
      place(before, k, i - 2)
      place(after, k, i + 2)
      look.set([side * 2 - 1, at[i]!, Math.min(1, i / 3, (n - 1 - i) / 3)], k * 3)
    }
    if (i < n - 1) index.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3], i * 6)
  }
  return { position, before, after, look, index }
}

/** The glow around the trail is a string of soft lights, close enough together to read as one. */
export function lights(trail: Float32Array, steps: number) {
  const at = lengths(trail)
  const last = at.length - 1
  const position = new Float32Array(last * steps * 3)
  const look = new Float32Array(last * steps * 2)
  for (let i = 0; i < last; i++)
    for (let s = 0; s < steps; s++) {
      const t = s / steps
      const k = i * steps + s
      const [a, b] = [step3(trail, i), step3(trail, i + 1)]
      position.set([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, -(a[2] + (b[2] - a[2]) * t)], k * 3)
      look.set([at[i]! + (at[i + 1]! - at[i]!) * t, Math.min(1, (i + t) / 4, (last - i - t) / 4)], k * 2)
    }
  return { position, look }
}
