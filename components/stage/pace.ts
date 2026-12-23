/** Longer than this between two frames, and movement starts to look rough. */
const rough = 1 / 40
const steps = [1, 0.8, 0.64, 0.5]

/**
 * Watches how fast frames come while something moves. On a slow device the moving picture is drawn
 * with fewer pixels. Once it rests, the stage draws it again in full.
 */
export function createPace() {
  let step = 0
  let slow = 0
  let hopeless = 0
  return {
    /** Tell it how many seconds passed since the frame before. */
    frame(seconds: number) {
      // A gap this long is a pause or a busy moment, not the speed of drawing.
      if (seconds > 0.25) return
      slow = seconds > rough ? slow + 1 : Math.max(0, slow - 2)
      if (step === steps.length - 1) hopeless = seconds > 1 / 12 ? hopeless + 1 : Math.max(0, hopeless - 2)
      if (slow < 8) return
      slow = 0
      step = Math.min(steps.length - 1, step + 1)
    },
    /** Part of the full width and height to draw while things move. */
    get scale() {
      return steps[step]!
    },
    /** Even the smallest picture comes too slowly. */
    get tooSlow() {
      return hopeless > 20
    },
  }
}

export type Pace = ReturnType<typeof createPace>
