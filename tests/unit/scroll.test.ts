import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { Diagram } from '@/components/ui/Diagram'
import { around, opposite } from '@/components/ui/outline'
import { projects } from '@/content/projects'
import { climb } from '@/motion/scroll/climb'
import { pullApart } from '@/motion/scroll/core'
import { course, sketch } from '@/motion/scroll/course'

const steps = Array.from({ length: 401 }, (_, i) => i / 400)
const rising = (values: number[]) => values.every((v, i) => i === 0 || v >= values[i - 1]! - 1e-9)

describe('a request on its way through a system', () => {
  const legs = [30, 120, 60, 200]
  const at = course(legs)

  test('starts at the first box and ends with everything lit', () => {
    expect(at(0)).toEqual({ legs: [0, 0, 0, 0], stops: [0, 0, 0, 0, 0], now: [0, 0, 0, 0, 0], between: null })
    const end = at(1)
    expect(end.legs).toEqual([1, 1, 1, 1])
    expect(end.stops).toEqual([1, 1, 1, 1, 1])
    expect(end.now).toEqual([0, 0, 0, 0, 0])
    expect(end.between).toBeNull()
  })

  test('only moves forward', () => {
    for (const i of legs.keys()) expect(rising(steps.map((p) => at(p).legs[i]!))).toBe(true)
    for (let i = 0; i <= legs.length; i++) expect(rising(steps.map((p) => at(p).stops[i]!))).toBe(true)
  })

  test('takes one step after the other: no leg starts before its box is lit', () => {
    for (const p of steps) {
      const { legs, stops } = at(p)
      legs.forEach((walked, i) => {
        if (walked > 0) expect(stops[i]).toBe(1)
        if (stops[i + 1]! > 0) expect(walked).toBe(1)
      })
    }
  })

  test('is either between two boxes or in one', () => {
    for (const p of steps) {
      const { legs, between } = at(p)
      const open = legs.findIndex((walked) => walked > 0 && walked < 1)
      expect(between?.leg ?? -1).toBe(open)
      if (between) expect(between.along).toBeCloseTo(legs[open]!, 9)
    }
  })

  test('longer legs take longer, and every box gets time to do its work', () => {
    const time = (i: number) => steps.filter((p) => at(p).between?.leg === i).length
    expect(time(3)).toBeGreaterThan(time(1))
    expect(time(1)).toBeGreaterThan(time(0))
    const working = steps.filter((p) => p > 0 && p < 1 && !at(p).between).length
    expect(working / steps.length).toBeGreaterThan(0.2)
    expect(working / steps.length).toBeLessThan(0.55)
  })

  test('the box that is working glows, and only that one', () => {
    for (const p of steps) expect(at(p).now.filter((glow) => glow > 0.5).length).toBeLessThanOrEqual(1)
    expect(steps.some((p) => at(p).now[2]! === 1)).toBe(true)
  })
})

describe('the climb', () => {
  const spots = [210, 517, 823, 1130]
  const way = climb({ spots, start: -10, arrive: 0.25 })

  test('reaches the first camp when the scene comes to rest, and all of them by the end', () => {
    expect(way.at(0)).toEqual({ x: -10, camp: 0, ahead: 0, walking: false })
    expect(way.at(0.25).x).toBe(210)
    expect(way.at(1)).toEqual({ x: 1130, camp: 3, ahead: 1, walking: false })
  })

  test('only goes up, and opens a camp exactly when the trail gets there', () => {
    expect(rising(steps.map((p) => way.at(p).x))).toBe(true)
    for (const p of steps) {
      const { x, camp } = way.at(p)
      expect(x).toBeGreaterThanOrEqual(camp === 0 ? -10 : spots[camp]!)
      if (camp < 3) expect(x).toBeLessThan(spots[camp + 1]!)
    }
  })

  test('rests at every camp', () => {
    for (const [i, spot] of spots.entries()) expect(steps.filter((p) => way.at(p).x === spot && way.at(p).ahead === 0).length, `camp ${i}`).toBeGreaterThan(12)
  })

  test('the way ahead is only drawn after the last camp', () => {
    for (const p of steps) if (way.at(p).ahead > 0) expect(way.at(p).x).toBe(1130)
    expect(way.at(0.985).ahead).toBe(1)
  })

  test('knows where to scroll to for each camp', () => {
    spots.forEach((spot, i) => {
      const { x, camp, walking } = way.at(way.stop(i))
      expect({ x, camp, walking }).toEqual({ x: spot, camp: i, walking: false })
    })
  })
})

describe('the core sample', () => {
  /** Where the layers end up, from the top of the picture down, in pixels. */
  const middles = [120, 260, 430, 560, 700]
  /** How far each one has to move up to close the gap above it. */
  const gaps = [0, 90, 120, 80, 95]
  /** From the top of the picture to the foot of the last layer. */
  const height = 790
  const screen = 800
  const at = (scrolled: number, room = screen) => pullApart({ middles, gaps, height, scrolled, screen: room })

  test('arrives closed and ends fully open', () => {
    expect(at(0).map((l) => l.lift)).toEqual([0, 90, 210, 290, 385])
    expect(at(2000).map((l) => l.lift)).toEqual([0, 0, 0, 0, 0])
    expect(at(2000).every((l) => l.placed === 1)).toBe(true)
  })

  test.each([650, 800, 1300])('is fully open as soon as all of it is on a screen of %i pixels', (room) => {
    expect(at(height, room)).toEqual(middles.map(() => ({ lift: 0, placed: 1 })))
  })

  test.each([650, 800, 1300])('lets go of a layer once it can be seen, not before, on a screen of %i pixels', (room) => {
    let shut = 0
    middles.forEach((middle, i) => {
      shut += gaps[i]!
      const gapAt = (scrolled: number) => at(scrolled, room)[i]!.lift - (i ? at(scrolled, room)[i - 1]!.lift : 0)
      const starts = Array.from({ length: 400 }, (_, k) => k * 5).find((scrolled) => gapAt(scrolled) < gaps[i]! - 0.01)
      if (i) expect(starts).toBeGreaterThan(middle - shut)
    })
  })

  test('comes apart from the top down', () => {
    const settled = middles.map((_, i) => Array.from({ length: 200 }, (_, k) => k * 10).find((s) => at(s)[i]!.placed === 1)!)
    expect(settled).toEqual([...settled].sort((a, b) => a - b))
    expect(new Set(settled.slice(1)).size).toBe(4)
  })

  test('every layer is in place before it reaches the upper half of the screen', () => {
    middles.forEach((middle, i) => {
      // The layer's own place is this far down the screen.
      const scrolled = screen + middle - screen * 0.5
      expect(at(scrolled)[i]!.placed).toBe(1)
    })
  })

  test('layers never pass through each other', () => {
    for (let s = 0; s < 2000; s += 20) {
      const tops = at(s).map(({ lift }, i) => middles[i]! - lift)
      for (let i = 1; i < tops.length; i++) expect(tops[i]! - tops[i - 1]!).toBeGreaterThanOrEqual(middles[i]! - middles[i - 1]! - gaps[i]! - 1e-6)
    }
  })
})

describe('the grey drawing before the request', () => {
  // Two boxes, the line between them, and a third box with its line.
  const at = sketch([0, 1, 0.5, 2, 1.5])

  test('starts empty and ends complete', () => {
    expect(at(0)).toEqual([0, 0, 0, 0, 0])
    expect(at(1)).toEqual([1, 1, 1, 1, 1])
  })

  test('draws box, line, box, so a line always leads somewhere', () => {
    for (const p of steps) {
      const [first, second, line, third, last] = at(p) as [number, number, number, number, number]
      expect(first).toBeGreaterThanOrEqual(line)
      expect(line).toBeGreaterThanOrEqual(second)
      expect(second).toBeGreaterThanOrEqual(last)
      expect(last).toBeGreaterThanOrEqual(third)
    }
  })
})

describe('the way around a box', () => {
  const [w, h, r] = [160, 78, 6]
  const round = 2 * (w + h) - 8 * r + 2 * Math.PI * r

  /** Follows a path of straight lines and quarter circles. */
  function follow(d: string) {
    const parts = [...d.matchAll(/([MLA])([^MLA]*)/g)].map(([, kind, numbers]) => ({ kind, n: numbers!.trim().split(/[\s,]+/).map(Number) }))
    let at = parts[0]!.n as [number, number]
    const start = at
    let length = 0
    const corners: [number, number][] = [at]
    for (const { kind, n } of parts.slice(1)) {
      const next = n.slice(-2) as [number, number]
      const far = Math.hypot(next[0] - at[0], next[1] - at[1])
      length += kind === 'A' ? (Math.PI / 2) * n[0]! : far
      at = next
      corners.push(at)
    }
    return { start, end: at, length, corners }
  }

  const doors: [string, [number, number], [number, number]][] = [
    ['left to right', [0, 39], [160, 39]],
    ['right to left', [160, 39], [0, 39]],
    ['left to top', [0, 39], [90, 0]],
    ['top to bottom', [40, 0], [120, 78]],
    ['bottom to right', [50, 78], [160, 39]],
    ['in and out at the top', [40, 0], [120, 0]],
    ['in and out at the top, backwards', [120, 0], [40, 0]],
  ]
  for (const [name, from, to] of doors) {
    test(`${name}: both ways together are the whole outline`, () => {
      const [one, other] = around(w, h, r, from, to).map(follow) as [ReturnType<typeof follow>, ReturnType<typeof follow>]
      expect(one.start).toEqual(from)
      expect(one.end).toEqual(to)
      expect(other.start).toEqual(to)
      expect(other.end).toEqual(from)
      expect(one.length + other.length).toBeCloseTo(round, 6)
      for (const [x, y] of [...one.corners, ...other.corners]) expect(x === 0 || x === w || y === 0 || y === h, `${x} ${y}`).toBe(true)
    })
  }

  test.each<[string, [number, number], [number, number]]>([
    ['right', [34, h], [w - 6e-14, 39]],
    ['right', [34, h], [w + 6e-14, 39]],
    ['left', [3e-14, 39], [90, 0]],
    ['top', [40, 3e-14], [w, 39]],
    ['bottom', [w, 39], [40, h - 3e-14]],
  ])('a door on the %s that misses the edge by a hair is still on that edge', (_, from, to) => {
    const [one, other] = around(w, h, r, from, to).map(follow) as [ReturnType<typeof follow>, ReturnType<typeof follow>]
    expect(one.length + other.length).toBeCloseTo(round, 6)
  })

  test.each(projects)('$name: the light runs around each box and never across its words', ({ diagram }) => {
    const html = renderToStaticMarkup(createElement(Diagram, { data: diagram, drawnFrom: 'md' }))
    const edges = [...html.matchAll(/<path d="([^"]+)"[^>]*class="diagram-edge"/g)].map(([, d]) => follow(d!).corners)
    expect(edges).toHaveLength(diagram.path.length * 2)
    // Only the round corners, 6 wide, move across and down at the same time.
    for (const corners of edges) corners.slice(1).forEach(([x, y], i) => expect(Math.min(Math.abs(x - corners[i]![0]), Math.abs(y - corners[i]![1]))).toBeLessThan(6.01))
  })

  test('the opposite door', () => {
    expect(opposite(w, h, [0, 39])).toEqual([160, 39])
    expect(opposite(w, h, [160, 39])).toEqual([0, 39])
    expect(opposite(w, h, [50, 0])).toEqual([110, 78])
    expect(opposite(w, h, [50, 78])).toEqual([110, 0])
  })
})
