import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { describe, expect, test } from 'vitest'
import { firstDots } from '@/three/terrain/dots'
import { across, crossing, fanMesh, pointCloud, ribbon, wires } from '@/three/terrain/geometry'
import { heightAt, unpack } from '@/three/terrain/pack'

const load = (name: string) => readFileSync(new URL(`../../public/terrain/${name}.bin`, import.meta.url))
const whole = unpack(inflateSync(load('mountain')))
const phone = unpack(inflateSync(load('mountain-phone')))

describe('the files visitors download', () => {
  test('stay small', () => {
    expect(load('mountain').length).toBeLessThan(130_000)
    expect(load('mountain-phone').length).toBeLessThan(55_000)
  })

  test('hold the mountain, with its highest peak where the approved screen has it', () => {
    const { from, step, y } = whole.skylines.home!
    const top = Math.min(...y)
    const x = from + step * y.indexOf(top)
    expect(top).toBeGreaterThan(400)
    expect(top).toBeLessThan(430)
    expect(x).toBeGreaterThan(1180)
    expect(x).toBeLessThan(1220)
  })
})

describe.each([
  ['the large mesh', whole],
  ['the phone mesh', phone],
])('%s', (_, terrain) => {
  const mesh = fanMesh(terrain)
  const { columns, rows } = terrain.fan

  test('has two triangles for every cell and only uses its own places', () => {
    expect(mesh.position).toHaveLength(columns * rows * 3)
    expect(mesh.index).toHaveLength((columns - 1) * (rows - 1) * 6)
    expect(mesh.index.reduce((a, b) => Math.max(a, b), 0)).toBe(columns * rows - 1)
  })

  test('runs from the back to the front, so the soft edge of a crest blends with the ground behind it', () => {
    const depth = (triangle: number) => -mesh.position[mesh.index[triangle * 3]! * 3 + 2]!
    const triangles = mesh.index.length / 3
    expect(depth(0)).toBeGreaterThan(depth(triangles - 1))
    let last = Infinity
    for (let t = 0; t < triangles; t += (columns - 1) * 2) {
      expect(depth(t)).toBeLessThan(last)
      last = depth(t)
    }
  })

  test('covers the skyline of the painted rock, so its edge is never cut by the mesh', () => {
    const best = new Map<number, number>()
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < columns; c++) {
        const k = (r * columns + c) * 3
        const rise = (mesh.position[k + 1]! - 1) / -mesh.position[k + 2]!
        best.set(c, Math.max(best.get(c) ?? -9, rise))
      }
    const { from, step, y } = terrain.skylines.home!
    for (const [c, rise] of best) {
      const { left, right } = terrain.fan
      const x = 800 + (left + (c / (columns - 1)) * (right - left)) * 1374
      const i = Math.round((x - from) / step)
      if (i < 0 || i >= y.length) continue
      expect(560 - rise * 1374).toBeLessThan(y[i]! + 1)
    }
  })
})

describe('the wireframe', () => {
  const wire = wires(whole, 0.09)

  test('lies on the ground', () => {
    expect(wire.from.length).toBe(wire.to.length)
    expect(wire.look.length / 2).toBe(wire.from.length / 3)
    for (let i = 0; i < wire.from.length; i += 300) {
      const [x, y, z] = wire.from.subarray(i, i + 3)
      expect(y).toBeCloseTo(heightAt(whole, x!, -z!), 4)
    }
  })

  test('fills the whole width of the screen for the intro', () => {
    const places = Array.from({ length: wire.from.length / 3 }, (_, i) => across(wire.from[i * 3]!, -wire.from[i * 3 + 2]!))
    expect(Math.min(...places)).toBeLessThan(0)
    expect(Math.max(...places)).toBeGreaterThan(1)
  })

  test('can be limited to the part a phone shows', () => {
    const part = wires(phone, 0.09, [0.5, 1])
    for (let i = 0; i < part.from.length; i += 3) {
      const a = across(part.from[i]!, -part.from[i + 2]!)
      expect(a).toBeGreaterThanOrEqual(0.5)
      expect(a).toBeLessThanOrEqual(1)
    }
    expect(part.from.length).toBeLessThan(wire.from.length * 0.7)
  })
})

describe('the points', () => {
  const cloud = pointCloud(whole, 3000)

  test('all know their place on the mesh', () => {
    expect(cloud.home).toHaveLength(9000)
    for (let i = 0; i < 9000; i += 3) {
      const [x, y, z] = cloud.home.subarray(i, i + 3)
      const [cx, cd] = crossing(x!, -z!)
      expect(x).toBeCloseTo(cx, 4)
      expect(-z!).toBeCloseTo(cd, 4)
      expect(y).toBeCloseTo(heightAt(whole, x!, -z!), 4)
    }
  })

  test('start with the dots that the page shows before the 3D scene is ready', () => {
    firstDots().forEach((dot, i) => {
      expect(cloud.start[i * 4]).toBeCloseTo(dot.x * 2 - 1, 4)
      expect(cloud.start[i * 4 + 1]).toBeCloseTo(1 - dot.y * 2, 4)
      expect(cloud.look[i * 4 + 2]).toBe(dot.ember ? 1 : 0)
    })
  })

  test('are the same on every visit', () => {
    expect(pointCloud(whole, 3000).position).toEqual(cloud.position)
  })
})

test('the trail begins on top of its peak: nothing around it is higher', () => {
  const [x, y, d] = whole.trail
  for (const away of [0.04, 0.08, 0.15, 0.25, 0.4])
    for (let turn = 0; turn < 24; turn++) {
      const angle = (turn / 24) * Math.PI * 2
      expect(heightAt(whole, x! + Math.cos(angle) * away, d! + Math.sin(angle) * away)).toBeLessThan(y! + 0.03)
    }
})

test('the trail runs from 0 at the summit to 1 in the valley', () => {
  const line = ribbon(whole.trail)
  const progress = Array.from({ length: line.look.length / 3 }, (_, i) => line.look[i * 3 + 1]!)
  expect(progress[0]).toBe(0)
  expect(progress.at(-1)).toBeCloseTo(1, 6)
  progress.forEach((p, i) => i > 0 && expect(p).toBeGreaterThanOrEqual(progress[i - 1]!))
  // The summit end is the high one.
  expect(line.position[1]).toBeGreaterThan(line.position.at(-2)! + 0.8)
})
