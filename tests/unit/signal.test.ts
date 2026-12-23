import { describe, expect, test } from 'vitest'
import { actLength, sceneAt, type Facts } from '@/motion/scene'

const facts: Facts = { view: 'home', mode: 'professional', cut: 'wide', rect: { x: 0, y: 0, width: 1600, height: 1000 }, passed: 0, pointer: { x: 0, y: 0 }, act: null }
const at = (t: number, more: Partial<Facts> = {}) => sceneAt({ ...facts, ...more, act: { name: 'signal', t } }).state

describe('the light that answers a choice', () => {
  const times = Array.from({ length: 60 }, (_, i) => (i / 60) * actLength.signal)

  test('runs up the trail, from its foot to the summit, and never back', () => {
    const places = times.map((t) => at(t).pulse)
    expect(places[0]).toBe(1)
    expect(places).toEqual([...places].sort((a, b) => b - a))
    expect(at(actLength.signal * 0.85).pulse).toBeCloseTo(0, 5)
  })
  test('is brightest on its way, and starts and ends dark', () => {
    expect(at(0).head).toBe(0)
    expect(Math.max(...times.map((t) => at(t).head))).toBe(1)
    expect(at(actLength.signal * 0.999).head).toBeLessThan(0.02)
  })
  test('leaves everything else as it is', () => {
    const rest = sceneAt(facts).state
    for (const t of times) expect({ ...at(t), pulse: rest.pulse, head: rest.head }).toEqual(rest)
    expect(at(actLength.signal)).toEqual(rest)
  })
  test('stays away from the summit view, and from the day', () => {
    expect(at(0.5, { mode: 'personal' })).toEqual(sceneAt({ ...facts, mode: 'personal' }).state)
    expect(at(0.5, { view: 'summit' })).toEqual(sceneAt({ ...facts, view: 'summit' }).state)
  })
})
