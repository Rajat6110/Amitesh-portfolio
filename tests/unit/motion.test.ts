import { describe, expect, test } from 'vitest'
import { curves, ease, part } from '@/motion/easing'
import { beats, introAt } from '@/motion/intro'
import { poses, viewRect, type Cut } from '@/three/terrain/frame'
import { restingState, type WorldState } from '@/three/terrain/states'

describe('the shared curves', () => {
  test('start at 0, end at 1 and never run backwards', () => {
    for (const name of Object.keys(curves) as (keyof typeof curves)[]) {
      expect(ease[name](0)).toBe(0)
      expect(ease[name](1)).toBe(1)
      let last = 0
      for (let t = 0; t <= 1; t += 0.02) {
        expect(ease[name](t)).toBeGreaterThanOrEqual(last)
        last = ease[name](t)
      }
    }
  })

  test('follow the same shape as the browser: cubic-bezier(0.2, 0.7, 0.2, 1) is far along early', () => {
    expect(ease.ui(0.25)).toBeGreaterThan(0.6)
    expect(ease.scene(0.5)).toBeGreaterThan(0.4)
    expect(ease.scene(0.1)).toBeLessThan(0.1)
  })

  test('part() is the progress through a piece of a timeline', () => {
    expect(part(1, 2, 4)).toBe(0)
    expect(part(3, 2, 4)).toBe(0.5)
    expect(part(9, 2, 4)).toBe(1)
  })
})

const screens: [Cut, number, number][] = [
  ['wide', 1440, 900],
  ['tablet', 820, 1180],
  ['phone', 390, 844],
]

describe.each(screens)('the intro on a %s screen', (cut, width, height) => {
  const rect = viewRect('home', width, height)
  const [left, right] = [rect.x / 1600, (rect.x + rect.width) / 1600]
  const at = (t: number) => introAt(t, cut, rect)

  test('opens with nothing but the first data points', () => {
    const { state } = at(0)
    expect(state.stream).toBe(0)
    expect(state.points).toBe(1)
    expect(state.pointEnd).toBeGreaterThan(right)
    expect(state.wire).toBeGreaterThanOrEqual(right)
    expect(state.solid).toBeGreaterThanOrEqual(right)
    expect(state.trail).toBe(0)
    expect(state.sun).toBe(0)
  })

  test('has thousands of points on their way at 1.5 seconds, and the mesh begins on the right', () => {
    const { state } = at(1.5)
    expect(state.stream).toBeGreaterThan(0.4)
    expect(state.stream).toBeLessThan(1)
    expect(state.wire).toBeLessThan(right)
    expect(state.wire).toBeGreaterThan((left + right) / 2)
  })

  test('is a whole wireframe at 3 seconds, just before the descent', () => {
    const { state } = at(beats.descent)
    expect(state.stream).toBe(1)
    expect(state.wire + 0.1 * state.spread).toBeLessThanOrEqual(left)
    expect(state.wireEnd).toBeGreaterThan(right)
    expect(state.solid).toBeGreaterThan(right)
    expect(state.trail).toBeLessThan(0.02)
    expect(state.sun).toBe(0)
  })

  test('has left the whole trail when the sun rises at 5 seconds', () => {
    const { state } = at(5)
    expect(state.trail).toBe(1)
    expect(state.sun).toBeGreaterThan(0.05)
  })

  test('is all rock in full light before it moves on to the home screen', () => {
    const { state } = at(beats.home)
    expect(state.sun).toBe(1)
    expect(state.solid + 0.17 * state.spread).toBeLessThan(left)
  })

  test('ends exactly on the home screen', () => {
    const { state, pose } = at(beats.end)
    expect(state).toEqual(restingState('home', 'professional', cut))
    expect(pose).toEqual(poses.home)
    expect(at(99)).toEqual(at(beats.end))
  })

  test('never jumps: from one frame to the next every value moves a little', () => {
    const limits: Partial<Record<keyof WorldState, number>> = { wireEnd: 0.07, solid: 0.07, wire: 0.07, fill: 0.07, pointEnd: 0.07, sun: 0.07, trail: 0.07, stream: 0.07, settle: 0.07, points: 0.07, spark: 0.2, head: 0.25 }
    let last = at(0)
    for (let t = 1 / 60; t <= beats.end + 0.1; t += 1 / 60) {
      const now = at(t)
      for (const [key, limit] of Object.entries(limits) as [keyof WorldState, number][]) expect(Math.abs(now.state[key] - last.state[key]), `${key} at ${t.toFixed(2)}s`).toBeLessThan(limit)
      now.pose.eye.forEach((v, i) => expect(Math.abs(v - last.pose.eye[i]!), `eye at ${t.toFixed(2)}s`).toBeLessThan(0.05))
      last = now
    }
  })

  test('stays close to the painted view while rock is visible', () => {
    for (let t = 4.6; t <= beats.end; t += 0.05) {
      const { eye } = at(t).pose
      expect(Math.hypot(eye[0] - poses.home.eye[0], eye[1] - poses.home.eye[1], eye[2] - poses.home.eye[2])).toBeLessThan(0.3)
    }
  })
})
