import { part, swing } from '../easing.ts'

type Sample = {
  /** Where each layer ends up, measured from the top of the picture, from the top layer down. */
  middles: number[]
  /** How far each layer has to move up to close the gap above it. */
  gaps: number[]
  /** How far the top of the picture has come up from the lower edge of the screen. */
  scrolled: number
  screen: number
}

/**
 * The core sample arrives as one piece. Scrolling pulls it apart from the top down: each layer lets go when its own
 * place comes into view, and takes everything below it along.
 */
export function pullApart({ middles, gaps, scrolled, screen }: Sample) {
  let lift = 0
  let above = 1
  return middles.map((middle, i) => {
    // Fully open once its place is 62% of the way down the screen.
    const open = i === 0 ? 1 : part(scrolled - middle, 0.02 * screen, 0.38 * screen, swing)
    lift += gaps[i]! * (1 - open)
    above = Math.min(above, open)
    return { /** How far it still sits above its place. */ lift, /** 1 once it is there. */ placed: above }
  })
}
