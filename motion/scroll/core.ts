import { part, swing } from '../easing.ts'

type Sample = {
  /** Where each layer ends up, measured from the top of the picture, from the top layer down. */
  middles: number[]
  /** How far each layer has to move up to close the gap above it. */
  gaps: number[]
  /** The whole picture, down to the foot of the last layer. */
  height: number
  /** How far the top of the picture has come up from the lower edge of the screen. */
  scrolled: number
  screen: number
}

/**
 * The core sample arrives as one piece. Scrolling pulls it apart from the top down: each layer lets go once it can be
 * seen, and takes everything below it along. As soon as the whole picture is on the screen, it is fully open.
 */
export function pullApart({ middles, gaps, height, scrolled, screen }: Sample) {
  let shut = 0
  const starts = middles.map((middle, i) => middle - (shut += gaps[i]!) + 0.06 * screen)
  const length = height - starts.at(-1)!
  let lift = 0
  let above = 1
  return starts.map((start, i) => {
    const open = i === 0 ? 1 : part(scrolled, start, start + length, swing)
    lift += gaps[i]! * (1 - open)
    above = Math.min(above, open)
    return { /** How far it still sits above its place. */ lift, /** 1 once it is there. */ placed: above }
  })
}
