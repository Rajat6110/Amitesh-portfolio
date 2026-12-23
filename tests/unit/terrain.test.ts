import { describe, expect, test } from 'vitest'
import { pack } from '@/scripts/terrain/pack.mjs'
import { heightAt, placeAt, unpack, type Terrain } from '@/three/terrain/pack'

const FOCAL = 1374
const EYE = 1

/** A made-up landscape with a sharp ridge, on the same kind of grid as the real one. */
function sample(): Terrain {
  const fan = { columns: 61, rows: 47, near: 1.6, far: 16, left: -0.7, right: 0.7 }
  const heights = new Float32Array(fan.columns * fan.rows)
  for (let r = 0; r < fan.rows; r++)
    for (let c = 0; c < fan.columns; c++) {
      const [x, d] = placeAt(fan, c, r)
      heights[r * fan.columns + c] = 0.4 * Math.sin(x * 1.3) + Math.max(0, 1.4 - Math.abs(d - 8 + x * 0.3) * 2)
    }
  return {
    fan,
    heights,
    trail: new Float32Array([1.5, 1.47, 8.6, 1.2, 0.9, 7.9, 0.4, 0.2, 5.1]),
    glow: { x0: -0.5, d0: 4, cell: 0.25, columns: 3, rows: 2, light: new Uint8Array([0, 90, 255, 12, 13, 14]), progress: new Uint8Array([255, 200, 100, 50, 20, 0]) },
    skylines: { home: { from: -120, step: 0.5, y: new Float32Array([570.6, 551.25, 410.03, 412.5]) } },
  }
}

describe('packed terrain', () => {
  test('keeps every height within a quarter of a pixel on screen', () => {
    const before = sample()
    const after = unpack(pack(before))
    expect(after.fan).toEqual(before.fan)
    let worst = 0
    for (let r = 0; r < before.fan.rows; r++)
      for (let c = 0; c < before.fan.columns; c++) {
        const [, d] = placeAt(before.fan, c, r)
        const k = r * before.fan.columns + c
        worst = Math.max(worst, (Math.abs(after.heights[k]! - before.heights[k]!) / d) * FOCAL)
      }
    expect(worst).toBeLessThan(0.25)
  })

  test('keeps the trail, its glow and the skyline', () => {
    const before = sample()
    const after = unpack(pack(before))
    expect([...after.trail]).toHaveLength(9)
    after.trail.forEach((v, i) => expect(v).toBeCloseTo(before.trail[i]!, 3))
    expect(after.glow).toEqual(before.glow)
    after.skylines.home!.y.forEach((v, i) => expect(v).toBeCloseTo(before.skylines.home!.y[i]!, 1))
    expect(after.skylines.home!.from).toBe(-120)
  })
})

describe('heightAt', () => {
  test('returns the stored height at a grid place and the average halfway', () => {
    const t = sample()
    const [x, d] = placeAt(t.fan, 20, 30)
    const k = 30 * t.fan.columns + 20
    expect(heightAt(t, x, d)).toBeCloseTo(t.heights[k]!, 5)
    const [xNext] = placeAt(t.fan, 21, 30)
    expect(heightAt(t, (x + xNext) / 2, d)).toBeCloseTo((t.heights[k]! + t.heights[k + 1]!) / 2, 5)
  })

  test('holds the edge height outside the grid', () => {
    const t = sample()
    expect(heightAt(t, 100, 16)).toBeCloseTo(t.heights[t.heights.length - 1]!, 5)
    expect(Number.isFinite(heightAt(t, 0, 0.01))).toBe(true)
  })
})

test('screen height is measured from the eye of the approved view', () => {
  // A point at eye level stays on the horizon at any distance, so it must survive packing exactly.
  const t = sample()
  t.heights.fill(EYE)
  expect([...unpack(pack(t)).heights].every((h) => Math.abs(h - EYE) < 1e-6)).toBe(true)
})
