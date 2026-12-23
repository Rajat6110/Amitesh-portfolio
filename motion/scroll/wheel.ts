type Turn = Pick<WheelEvent, 'timeStamp' | 'deltaMode'> & { wheelDeltaY: number }

/** One notch of a mouse wheel, on every system. */
const notch = 120
/** After this many milliseconds a new movement begins. */
const pause = 200

/**
 * Tells a mouse wheel from a trackpad. A wheel jumps in whole notches and is worth smoothing. A trackpad sends a stream
 * of small steps that are smooth already, so it stays with the browser. One small step settles it for the whole movement.
 */
export function wheelSense() {
  let last = -Infinity
  let wheel = false
  return ({ timeStamp, wheelDeltaY, deltaMode }: Turn) => {
    const whole = deltaMode !== 0 || (wheelDeltaY !== 0 && wheelDeltaY % notch === 0)
    wheel = whole && (wheel || timeStamp - last > pause)
    last = timeStamp
    return wheel
  }
}
