import { describe, expect, test } from 'vitest'
import { wheelSense } from '@/motion/scroll/wheel'

const turn = (timeStamp: number, wheelDeltaY: number, deltaMode = 0) => ({ timeStamp, wheelDeltaY, deltaMode })

describe('telling a mouse wheel from a trackpad', () => {
  test('notches of a mouse wheel are smoothed, one by one and in a fast spin', () => {
    const isWheel = wheelSense()
    expect([turn(0, -120), turn(900, -120), turn(930, -240), turn(960, 120)].map(isWheel)).toEqual([true, true, true, true])
  })
  test('a wheel that counts in lines is a mouse wheel', () => {
    expect(wheelSense()(turn(0, -48, 1))).toBe(true)
  })
  test('a trackpad is left alone, also when one of its steps happens to be a full notch', () => {
    const isWheel = wheelSense()
    expect([turn(0, -3), turn(16, -39), turn(32, -120), turn(48, -240), turn(64, -51)].map(isWheel)).toEqual([false, false, false, false, false])
  })
  test('a trackpad that starts with a full notch is noticed at its second step, and stays noticed', () => {
    const isWheel = wheelSense()
    expect([turn(0, -120), turn(16, -87), turn(32, -120)].map(isWheel)).toEqual([true, false, false])
  })
  test('after a pause the next turn is judged on its own', () => {
    const isWheel = wheelSense()
    isWheel(turn(0, -7))
    expect(isWheel(turn(100, -120))).toBe(false)
    expect(isWheel(turn(500, -120))).toBe(true)
  })
  test('sideways movement is not a turn of the wheel', () => {
    expect(wheelSense()(turn(0, 0))).toBe(false)
  })
})
