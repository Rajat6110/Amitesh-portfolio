import { rng } from './noise.ts'

export type Dot = { x: number; y: number; size: number; ember: boolean; wait: number }

/**
 * The first data points of the intro, placed in parts of the screen.
 * The page draws them before the 3D scene has loaded, and the scene carries on with the same ones.
 */
export function firstDots(count = 150): Dot[] {
  const random = rng(907)
  return Array.from({ length: count }, () => {
    const big = random()
    return {
      x: 0.02 + random() * 0.96,
      y: 0.03 + random() * 0.94,
      size: big < 0.6 ? 3 + random() * 2 : big < 0.9 ? 5.5 + random() * 3 : 9 + random() * 4,
      ember: random() < 0.78,
      wait: random(),
    }
  })
}
