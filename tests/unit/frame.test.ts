import { PerspectiveCamera, Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { cutFor, frameCamera, project, viewRect } from '@/three/terrain/frame'

describe('the part of the scene a screen shows', () => {
  test('follows the same rule as the still pictures', () => {
    expect(cutFor('home', 1440, 900)).toBe('wide')
    expect(cutFor('home', 820, 1180)).toBe('tablet')
    expect(cutFor('home', 390, 844)).toBe('phone')
    expect(cutFor('summit', 820, 1180)).toBe('phone')
    expect(cutFor('summit', 1024, 1100)).toBe('wide')
  })

  test('is the whole design at 1600 x 1000', () => {
    expect(viewRect('home', 1600, 1000)).toEqual({ x: 0, y: 0, width: 1600, height: 1000 })
  })

  test('covers other screens evenly around the middle, like object-fit: cover', () => {
    expect(viewRect('home', 1920, 1080)).toEqual({ x: 0, y: 50, width: 1600, height: 900 })
    const square = viewRect('home', 1200, 1000)
    expect(square.width / square.height).toBeCloseTo(1.2, 6)
    expect(square.x + square.width / 2).toBeCloseTo(800, 6)
    const phone = viewRect('home', 390, 844)
    expect(phone.width / phone.height).toBeCloseTo(390 / 844, 6)
    expect(phone.x + phone.width / 2).toBeCloseTo(1205, 6)
  })
})

test('a place in the scene lands on the same pixel through the camera and through project()', () => {
  const rect = viewRect('home', 1440, 900)
  const camera = new PerspectiveCamera()
  const pose = { eye: [0.2, 1.1, 0.4] as [number, number, number], turn: 0.05 }
  camera.position.set(pose.eye[0], pose.eye[1], -pose.eye[2])
  camera.rotation.set(0, -pose.turn, 0)
  camera.updateMatrixWorld()
  frameCamera(camera, rect)
  const seen = new Vector3(1.5, 1.2, -8).project(camera)
  const [x, y] = project([1.5, 1.2, 8], pose, rect, 1440, 900)
  expect(x).toBeCloseTo(((seen.x + 1) / 2) * 1440, 3)
  expect(y).toBeCloseTo(((1 - seen.y) / 2) * 900, 3)
})
