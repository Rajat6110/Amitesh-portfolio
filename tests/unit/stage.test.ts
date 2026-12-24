import { describe, expect, test } from 'vitest'
import { firstFiles, needs } from '@/components/stage/early'
import { createPace } from '@/components/stage/pace'
import { density, paintingFor } from '@/components/stage/paintings'
import { isProcessor } from '@/components/stage/support'
import { beats } from '@/motion/intro'
import { sceneAt, type Facts } from '@/motion/scene'
import { poses, viewRect } from '@/three/terrain/frame'
import { files } from '@/three/terrain/model'
import { restingState } from '@/three/terrain/states'

const rect = viewRect('home', 1440, 900)
const home: Facts = { view: 'home', mode: 'professional', cut: 'wide', rect, passed: 0, pointer: { x: 0, y: 0 }, act: null }

describe('what the mountain shows', () => {
  test('is the still picture when nothing happens, so the two can be swapped unseen', () => {
    expect(sceneAt(home)).toEqual({ state: restingState('home', 'professional', 'wide'), pose: poses.home })
    expect(sceneAt({ ...home, mode: 'personal' })).toEqual({ state: restingState('home', 'personal', 'wide'), pose: poses.home })
    expect(sceneAt({ ...home, view: 'summit' })).toEqual({ state: restingState('summit', 'professional', 'wide'), pose: poses.summit })
  })

  test('leans a little towards the pointer, and never far', () => {
    const right = sceneAt({ ...home, pointer: { x: 1, y: 1 } }).pose.eye
    const left = sceneAt({ ...home, pointer: { x: -1, y: -1 } }).pose.eye
    expect(right[0]).toBeGreaterThan(poses.home.eye[0])
    expect(left[0]).toBeLessThan(poses.home.eye[0])
    expect(Math.hypot(right[0] - left[0], right[1] - left[1])).toBeLessThan(0.16)
  })

  test('climbs while Home is scrolled away', () => {
    const { pose } = sceneAt({ ...home, passed: 1 })
    expect(pose.eye[1]).toBeGreaterThan(poses.home.eye[1])
    expect(pose.eye[2]).toBeGreaterThan(poses.home.eye[2])
    expect(pose.eye[2] - poses.home.eye[2]).toBeLessThan(0.3)
  })

  test('rises out of the clouds on the way to the summit', () => {
    const below = sceneAt({ ...home, view: 'summit', passed: 1 }).state.mist
    const above = sceneAt({ ...home, view: 'summit', passed: 0 }).state.mist
    expect(below).toBeGreaterThan(above + 0.4)
  })

  test('starts at first light after the switch and ends in full daylight', () => {
    const day = (t: number) => sceneAt({ ...home, mode: 'personal', act: { name: 'sunrise', t } }).state
    expect(day(0).noon).toBe(0)
    expect(day(0.7).noon).toBeGreaterThan(0.2)
    expect(day(0.7).noon).toBeLessThan(0.9)
    expect(day(1.6)).toEqual(restingState('home', 'personal', 'wide'))
  })

  test('lets the sun go down and lights the trail again on the way back', () => {
    const night = (t: number) => sceneAt({ ...home, act: { name: 'nightfall', t } }).state
    expect(night(0).sun).toBeGreaterThan(1.1)
    expect(night(0).trail).toBe(0)
    expect(night(0.8).trail).toBeGreaterThan(0.3)
    expect(night(1.8)).toEqual(restingState('home', 'professional', 'wide'))
  })

  test('ignores the pointer until the intro has landed', () => {
    const still = sceneAt({ ...home, act: { name: 'intro', t: 3 } })
    expect(sceneAt({ ...home, act: { name: 'intro', t: 3 }, pointer: { x: 1, y: 1 } })).toEqual(still)
    const landed = sceneAt({ ...home, act: { name: 'intro', t: beats.end }, pointer: { x: 1, y: 1 } })
    expect(landed.pose.eye[0]).toBeGreaterThan(poses.home.eye[0])
  })
})

describe('the painting for a screen', () => {
  test('has at least as many pixels as the screen shows', () => {
    expect(paintingFor('night', 1440, 900, 1)).toMatchObject({ src: '/rock/night-wide-2392.avif', cut: 'wide' })
    expect(paintingFor('night', 1440, 900, 2)).toMatchObject({ src: '/rock/night-wide-3680.avif' })
    expect(paintingFor('day', 820, 1180, 2)).toMatchObject({ src: '/rock/day-tablet-2016.avif', cut: 'tablet' })
    expect(paintingFor('day', 390, 844, 2)).toMatchObject({ src: '/rock/day-phone-1365.avif', cut: 'phone' })
    expect(paintingFor('night', 3840, 2160, 1)).toMatchObject({ src: '/rock/night-wide-4416.avif' })
    expect(paintingFor('summit', 820, 1180, 2)).toMatchObject({ src: '/rock/summit-phone-1480.avif', cut: 'phone' })
  })
})

describe('what the page asks for before its scripts have loaded', () => {
  test.each([
    [390, 844, 3], [430, 932, 2], [820, 1180, 2], [1024, 768, 1], [1280, 720, 1], [1440, 900, 2], [1920, 1080, 1], [2560, 1440, 1.5], [3440, 1440, 1], [3840, 2160, 1],
  ])('is what the scene will use at %i by %i, %f', (width, height, screen) => {
    const { src, cut } = paintingFor('night', width, height, density(width, height, screen))
    expect(firstFiles(needs, width, height, screen)).toEqual([files[cut === 'phone' ? 'phone' : 'large'], src])
  })
})

describe('sharpness', () => {
  test('follows the screen, up to twice the size and a sensible number of pixels', () => {
    expect(density(1440, 900, 1)).toBe(1)
    expect(density(1440, 900, 2)).toBe(2)
    expect(density(390, 844, 3)).toBe(2)
    const large = density(2560, 1440, 2)
    expect(large).toBeLessThan(2)
    expect(large).toBeGreaterThanOrEqual(1)
    expect(large * large * 2560 * 1440).toBeLessThan(8_300_000)
    // A 4K screen gets every one of its pixels, however large its owner has set the text.
    expect(density(3840, 2160, 1)).toBe(1)
    expect(density(2560, 1440, 1.5)).toBe(1.5)
    expect(density(1920, 1080, 2)).toBe(2)
    expect(density(5120, 2880, 1)).toBeLessThan(1)
  })
})

describe('the graphics card', () => {
  test.each([
    'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
    'llvmpipe (LLVM 19.1.7, 256 bits)',
    'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'Apple Software Renderer',
  ])('%s is only the processor', (name) => expect(isProcessor(name)).toBe(true))

  test.each([
    'Apple GPU',
    'ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)',
    'ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00003EA0) Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'Adreno (TM) 740',
    'Mali-G78',
    'PowerVR Rogue GE8320',
    'Radeon R9 200 Series, or similar',
  ])('%s can draw the mountain', (name) => expect(isProcessor(name)).toBe(false))
})

describe('the pace', () => {
  const run = (pace: ReturnType<typeof createPace>, seconds: number, frames: number) => {
    for (let i = 0; i < frames; i++) pace.frame(seconds)
  }

  test('keeps full sharpness on a fast device', () => {
    const pace = createPace()
    run(pace, 1 / 60, 300)
    expect(pace.scale).toBe(1)
  })

  test('draws fewer pixels while things move on a slow device', () => {
    const pace = createPace()
    run(pace, 1 / 25, 20)
    expect(pace.scale).toBeLessThan(1)
    run(pace, 1 / 25, 400)
    expect(pace.scale).toBeGreaterThanOrEqual(0.5)
  })

  test('does not judge a single slow frame, or the pause before a movement', () => {
    const pace = createPace()
    for (let i = 0; i < 30; i++) pace.frame(i % 10 === 0 ? 0.3 : 1 / 60)
    expect(pace.scale).toBe(1)
  })

  test('says when even the smallest size is too slow, so the still pictures can take over', () => {
    const pace = createPace()
    run(pace, 1 / 60, 100)
    expect(pace.tooSlow).toBe(false)
    run(pace, 1 / 6, 200)
    expect(pace.tooSlow).toBe(true)
  })

  test.each([
    ['', [0.6]],
    [', also with a quick frame now and then', [0.6, 0.6, 1 / 60]],
  ])('sees within a few seconds that a graphics card is far too slow%s', (_, frames) => {
    const pace = createPace()
    let seconds = 0
    for (let i = 0; !pace.tooSlow && seconds < 60; i++) {
      pace.frame(frames[i % frames.length]!)
      seconds += frames[i % frames.length]!
    }
    expect(seconds).toBeLessThan(5.5)
  })

  test('two long gaps in a row can still be a busy moment', () => {
    const pace = createPace()
    for (let i = 0; i < 300; i++) pace.frame(i % 60 < 2 ? 0.4 : 1 / 60)
    expect(pace.scale).toBe(1)
    expect(pace.tooSlow).toBe(false)
  })

  test('stays sharp when the browser itself only shows 30 pictures a second to save power', () => {
    const pace = createPace()
    run(pace, 1 / 30, 45)
    expect(pace.scale).toBe(1)
    run(pace, 1 / 30, 600)
    expect(pace.scale).toBe(1)
    // Slower than that is the drawing again.
    run(pace, 1 / 20, 20)
    expect(pace.scale).toBeLessThan(1)
  })

  test('keeps drawing fewer pixels when that is what makes it fast', () => {
    const pace = createPace()
    // This one needs 30 ms for all pixels, and the screen shows a new picture every 17 ms.
    for (let i = 0; i < 400; i++) pace.frame(Math.ceil((0.03 * pace.scale ** 2) / (1 / 60)) / 60)
    expect(pace.scale).toBeLessThan(1)
    expect(pace.scale).toBeGreaterThan(0.6)
  })
})
