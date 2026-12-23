/** Longer than this between two frames, and movement starts to look rough. */
const rough = 1 / 40
/** Up to here it still is movement. */
const fair = 1 / 24
const steps = [1, 0.8, 0.64, 0.5]
const last = steps.length - 1

/** A very long frame counts for all the frames it took the place of. */
const weigh = (frames: number[]) => frames.reduce((sum, seconds) => sum + Math.max(1, seconds * 20), 0)
const mean = (frames: number[]) => frames.reduce((sum, seconds) => sum + seconds, 0) / frames.length

/**
 * Watches how fast frames come while something moves. On a slow device the moving picture is drawn
 * with fewer pixels. Once it rests, the stage draws it again in full.
 */
export function createPace() {
  let step = 0
  let limit = rough
  let slow: number[] = []
  let gaps = 0
  /** How long a slow frame took when all pixels were drawn. */
  let full = 0
  /** For how many seconds even the smallest picture has come too slowly. */
  let lost = 0
  return {
    /** Tell it how many seconds passed since the frame before. */
    frame(seconds: number) {
      // One or two long gaps are a pause or a busy moment. If they go on, that is the speed of drawing.
      gaps = seconds > 0.25 ? gaps + 1 : Math.max(0, gaps - 0.1)
      if (seconds > 0.25 && gaps <= 2) return
      if (step === last) lost = seconds > 1 / 12 ? lost + seconds : Math.max(0, lost - 0.15)
      if (seconds > limit) slow.push(seconds)
      else slow.splice(-2)
      if (weigh(slow) < 8) return

      const usual = mean(slow)
      slow = []
      if (step === 0) full = usual
      if (step === last && usual < fair && usual > full * 0.9) {
        // A quarter of the pixels, and nothing got faster: the browser itself holds back, for example to save power.
        step = 0
        limit = fair
      } else step = Math.min(last, step + 1)
    },
    /** Part of the full width and height to draw while things move. */
    get scale() {
      return steps[step]!
    },
    /** Even the smallest picture comes too slowly. */
    get tooSlow() {
      return lost > 1.7
    },
  }
}

export type Pace = ReturnType<typeof createPace>
