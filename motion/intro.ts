import { poses, type Cut, type DesignRect, type Pose } from '../three/terrain/frame.ts'
import { mixStates, restingState, type WorldState } from '../three/terrain/states.ts'
import { ease, mix, part, swing } from './easing.ts'

/** The approved storyboard, in seconds. */
export const beats = {
  /** A few data points blink on. */
  dots: 0,
  /** Thousands stream in and settle. */
  stream: 0.7,
  /** One bright point runs down the surface. */
  descent: 3,
  /** It has reached the valley. */
  valley: 4.7,
  /** The sun rises and rock fills in. */
  sunrise: 4.6,
  name: 5,
  /** Everything travels to its place on the home screen. */
  home: 6,
  landed: 7.1,
  end: 7.2,
}

/**
 * The whole intro as one function of time. The home screen is its last frame, so there is no cut.
 * `rise` is how far the camera leans back at sunrise. Over a still picture it cannot.
 * Fronts run from the right edge of the screen to the left, starting where the sun will rise.
 */
export function introAt(t: number, cut: Cut, rect: DesignRect, rise = 1): { state: WorldState; pose: Pose } {
  const home = restingState('home', 'professional', cut)
  const { spread } = home
  const left = rect.x / 1600 - 0.02
  const right = (rect.x + rect.width) / 1600 + 0.02

  const growing = part(t, 1.05, 2.95, swing)
  const dawn = part(t, beats.sunrise, 5.75, swing)
  const wire = mix(right, left - 0.17 * spread, growing)
  const solid = mix(right + 0.15 * spread, left - 0.32 * spread, dawn)
  const mountain: WorldState = {
    ...home,
    stream: part(t, beats.stream, 2.1, swing),
    settle: part(t, 1.3, 2.9, swing),
    pointSize: 1 + 0.9 * (1 - part(t, 1.6, 2.9, swing)),
    pointEnd: mix(right + 0.13, left - 0.14 * spread - 0.15, part(t, 1.3, 3.1, swing)),
    wire,
    fill: wire + 0.05 * spread,
    wireEnd: solid + 0.17 * spread,
    solid,
    spark: part(t, 1.05, 1.4) * (1 - part(t, 2.6, 3.05)),
    trail: part(t, beats.descent, beats.valley, descend),
    head: part(t, beats.descent - 0.25, beats.descent) * (1 - part(t, 4.65, 5.05)),
    sun: part(t, beats.sunrise, 5.9, swing),
  }

  const landing = part(t, beats.home, beats.landed, ease.scene)
  // The camera comes down from above the data to the foot of the mountain, and looks up at sunrise.
  const down = 1 - part(t, 0.6, 3.5, swing)
  const lean = part(t, beats.sunrise, beats.home, swing) * (1 - landing) * rise
  const [x, y, d] = poses.home.eye
  return {
    state: landing < 1 ? mixStates(mountain, home, landing) : home,
    pose: landing < 1 ? { eye: [x - 0.5 * down, y + 1.15 * down + 0.03 * lean, d - 0.35 * down + 0.2 * lean], turn: 0 } : poses.home,
  }
}

/** The descent: slow to leave the summit, fast on the steep part, careful near the lowest point. */
export function descend(t: number) {
  return swing(t ** 0.92)
}
