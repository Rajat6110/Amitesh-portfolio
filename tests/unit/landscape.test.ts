import { describe, expect, it } from 'vitest'
import { descend, downhill, isStuck, loss, sheet, start, type Point } from '@/lib/landscape'

/** Starting points all over the map, right up to its edge. */
const everywhere: Point[] = Array.from({ length: 31 }, (_, i) => Array.from({ length: 27 }, (_, k): Point => [-1.5 + i * 0.1, -1.3 + k * 0.1])).flat()

describe('a walk that starts anywhere on the map', () => {
  const walks = everywhere.map((from) => descend(from))

  it('comes to rest, and stays on the map', () => {
    for (const path of walks) {
      expect(path.length).toBeGreaterThan(1)
      expect(path.length).toBeLessThan(60)
      for (const [u, v] of path) {
        expect(Math.abs(u)).toBeLessThanOrEqual(sheet.u)
        expect(Math.abs(v)).toBeLessThanOrEqual(sheet.v)
      }
    }
  })

  it('knows whether it found the lowest point or got stuck in the smaller valley', () => {
    const lowest = Math.min(...everywhere.map(([u, v]) => loss(u, v)))
    const ends = walks.map((path) => ({ height: loss(...path.at(-1)!), stuck: isStuck(path) }))
    for (const { height, stuck } of ends) {
      if (stuck) expect(height).toBeGreaterThan(lowest + 0.3)
      else expect(height).toBeLessThan(lowest + 0.03)
    }
    // Both happen often enough for a visitor to see them.
    const share = ends.filter(({ stuck }) => stuck).length / ends.length
    expect(share).toBeGreaterThan(0.08)
    expect(share).toBeLessThan(0.5)
  })

  it('only ends on the floor of a valley, never on the ridge between the two', () => {
    const floors = [[0.6, 0.4], [-0.85, 0.7]].map(([u, v]) => descend([u!, v!]).at(-1)!)
    for (const path of walks) {
      const [u, v] = path.at(-1)!
      const nearest = Math.min(...floors.map((floor) => Math.hypot(u - floor[0], v - floor[1])))
      expect(nearest, `from ${path[0]}`).toBeLessThan(0.08)
    }
  })

  it('finds the lowest point from the start that the page shows first', () => {
    const path = descend(start)
    expect(isStuck(path)).toBe(false)
    expect(path[0]).toEqual(start)
    expect(path.length - 1).toBe(23)
  })
})

describe('the slope under a point', () => {
  it('points down, and says how steep it is', () => {
    for (const [u, v] of everywhere) {
      const { way, steep } = downhill(u, v)
      if (steep < 0.02) continue
      expect(Math.hypot(...way)).toBeCloseTo(1, 6)
      expect(loss(u + way[0] * 0.01, v + way[1] * 0.01)).toBeLessThan(loss(u, v))
    }
  })

  it('is flat where a walk comes to rest', () => {
    expect(downhill(...descend(start).at(-1)!).steep).toBeLessThan(0.1)
  })
})
