import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { describe, expect, test } from 'vitest'
import { roles } from '@/content/roles'
import { mix, part } from '@/motion/easing'
import { beats, descend, introAt } from '@/motion/intro'
import { arrival, flight, pitchCamps, reachedAt, travelled, type Point } from '@/motion/titles'
import { cutFor, project, viewRect } from '@/three/terrain/frame'
import { trailAt } from '@/three/terrain/geometry'
import { unpack } from '@/three/terrain/pack'
/** Where the words of the six role buttons are on the home screen, measured on the page: left, top, width and height. */
import buttons from './role-buttons.json'

const { trail } = unpack(inflateSync(readFileSync(new URL('../../public/terrain/mountain.bin', import.meta.url))))

/** The six camps on a screen of this size, just before the camera sets off for the home screen. */
function pitched(width: number, height: number) {
  const rect = viewRect('home', width, height)
  const { pose } = introAt(beats.home, cutFor('home', width, height), rect)
  const place = (progress: number): Point => project(trailAt(trail, progress), pose, rect, width, height)
  // The labels are larger than the buttons they turn into.
  const font = width < 640 || height < 480 ? Math.min(18, width * 0.046) : 23
  const labels = roles.map(({ title }) => ({ width: title.length * font * 0.52, height: font * 1.25 }))
  const camps = pitchCamps(place, labels, { width, height })
  const boxes = camps.map(({ progress, label: [x, y] }, i) => {
    const [px, py] = place(progress)
    return { left: px + x, top: py + y, right: px + x + labels[i]!.width, bottom: py + y + labels[i]!.height, px, py }
  })
  return { place, font, labels, camps, boxes }
}

describe.each([
  [1440, 900],
  [1920, 1080],
  [2560, 1080],
  [1024, 768],
  [820, 1180],
  [390, 844],
  [375, 667],
  [320, 568],
  [844, 390],
])('the six camps on a screen of %i by %i', (width, height) => {
  const { place, font, camps, boxes } = pitched(width, height)

  test('go down the trail in order, evenly spaced', () => {
    expect(camps).toHaveLength(6)
    const steps = boxes.slice(1).map((box, i) => box.py - boxes[i]!.py)
    const even = (boxes[5]!.py - boxes[0]!.py) / 5
    expect(even).toBeGreaterThan(font * 1.3)
    for (const step of steps) expect(Math.abs(step - even)).toBeLessThan(even * 0.3)
    for (const [i, camp] of camps.slice(1).entries()) expect(camp.progress).toBeGreaterThan(camps[i]!.progress)
  })

  test('keep every label on the screen and close to its camp', () => {
    for (const { left, top, right, bottom, px, py } of boxes) {
      expect(left).toBeGreaterThanOrEqual(8)
      expect(right).toBeLessThanOrEqual(width - 8)
      expect(bottom).toBeLessThanOrEqual(height - 4)
      expect(Math.max(left - px, px - right, 0)).toBeLessThan(26)
      expect(Math.max(top - py, py - bottom, 0)).toBeLessThan(font * 2)
    }
  })

  test('never let two labels touch, or cover the trail', () => {
    boxes.forEach((a, i) => {
      for (const b of boxes.slice(i + 1)) expect(a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom, `${roles[i]!.title}`).toBe(false)
      for (let p = 0; p <= 1; p += 0.002) {
        const [x, y] = place(p)
        expect(x > a.left && x < a.right && y > a.top && y < a.bottom, `${roles[i]!.title} at ${p.toFixed(3)}`).toBe(false)
      }
    })
  })

  test('light up one after the other during the descent', () => {
    const times = camps.map((camp) => reachedAt(camp.progress))
    expect(times[0]).toBeGreaterThan(beats.descent)
    expect(times[5]).toBeLessThan(beats.name)
    for (const [i, time] of times.slice(1).entries()) expect(time - times[i]!).toBeGreaterThan(0.05)
  })
})

test('a camp is reached exactly when the bright point gets there', () => {
  for (const progress of [0.05, 0.3, 0.62, 0.9]) expect(part(reachedAt(progress), beats.descent, beats.valley, descend)).toBeCloseTo(progress, 4)
})

describe('the name', () => {
  const large = { x: 320, y: 243, size: 117, track: -0.035 }
  const small = { x: 57.6, y: 40.5, size: 18, track: 0 }

  test('stands still until the camera sets off, and lands exactly on the name in the header', () => {
    expect(flight(beats.name, large, small)).toEqual(large)
    expect(flight(beats.home, large, small)).toEqual(large)
    expect(flight(beats.end, large, small)).toEqual(small)
  })

  test('flies in a straight line and only gets smaller', () => {
    let last = flight(beats.home, large, small)
    for (let t = beats.home; t <= beats.end; t += 0.05) {
      const now = flight(t, large, small)
      expect(now.size).toBeLessThanOrEqual(last.size)
      expect(now.x).toBeLessThanOrEqual(last.x)
      const along = (now.x - large.x) / (small.x - large.x)
      expect(now.y).toBeCloseTo(large.y + (small.y - large.y) * along, 6)
      last = now
    }
  })
})

test.each(Object.entries(buttons))('no role covers another on the way to the buttons, on %s', (size, words) => {
  const [width, height] = size.split('x').map(Number) as [number, number]
  const { labels, boxes } = pitched(width, height)
  for (let t = beats.home; t <= beats.landed; t += 1 / 120) {
    const names = boxes.map((from, i) => {
      const [left, top, w, h] = words[i] as [number, number, number, number]
      const [across, down] = travelled(t, i)
      const [x, y, high] = [mix(from.left, left, across), mix(from.top, top, down), mix(labels[i]!.height, h, down)]
      // The letters are not as tall as their line.
      return { left: x, right: x + mix(labels[i]!.width, w, down), top: y + high * 0.14, bottom: y + high * 0.86 }
    })
    names.forEach((a, i) => {
      for (const [j, b] of names.slice(i + 1).entries()) {
        const [across, down] = [Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom, height) - Math.max(a.top, b.top)]
        expect(across > 2 && down > 2, `${roles[i]!.title} and ${roles[i + j + 1]!.title} at ${t.toFixed(2)}`).toBe(false)
      }
    })
  }
})

test('every role starts at its camp and is at its button when the camera has landed', () => {
  for (const i of roles.keys()) {
    expect(travelled(beats.home, i)).toEqual([0, 0])
    expect(travelled(beats.landed, i)).toEqual([1, 1])
  }
})

test('the headline waits until the name has left its place', () => {
  const [width, height] = [1440, 900]
  const large = { x: 320, y: 0.27 * height, size: 120, track: -0.035 }
  const small = { x: 57.6, y: 40.5, size: 18, track: 0 }
  // The headline starts 135 pixels down on this screen.
  for (let t = beats.home; t < beats.end; t += 1 / 60) {
    const name = flight(t, large, small)
    if (name.y + name.size / 2 > 0.15 * height + 20) expect(arrival(t, 1)).toBeLessThan(0.12)
  }
  expect(width).toBeGreaterThan(height)
})

test('the rest of the home screen arrives in steps, and is all there at the end', () => {
  for (let step = 0; step <= 6; step++) {
    expect(arrival(beats.home, step)).toBe(0)
    expect(arrival(beats.end, step)).toBe(1)
    if (step) expect(arrival(6.6, step)).toBeLessThanOrEqual(arrival(6.6, step - 1))
  }
})
