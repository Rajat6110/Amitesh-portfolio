import type { Mode } from '../components/site/nav.ts'
import { poses, type Cut, type DesignRect, type Pose, type View } from '../three/terrain/frame.ts'
import { restingState, type WorldState } from '../three/terrain/states.ts'
import { ease, mix, part, swing } from './easing.ts'
import { beats, descend, introAt } from './intro.ts'

/** A piece of movement with a beginning and an end, and how many seconds of it have passed. */
export type Act = { name: 'intro' | 'sunrise' | 'nightfall' | 'signal'; t: number }
/** How long each one takes, in seconds. */
export const actLength: Record<Act['name'], number> = { intro: beats.end, sunrise: 1.5, nightfall: 1.7, signal: 1.6 }

export type Facts = {
  view: View
  mode: Mode
  cut: Cut
  rect: DesignRect
  /** How far Home has been scrolled away, or how much of the summit is still to come: 0 to 1. */
  passed: number
  /** From -1 to 1 in both directions, 0 when there is no pointer. */
  pointer: { x: number; y: number }
  act: Act | null
}

/** Everything the mountain shows at one moment. The same facts always give the same picture. */
export function sceneAt({ view, mode, cut, rect, passed, pointer, act }: Facts): { state: WorldState; pose: Pose } {
  let state = restingState(view, mode, cut)
  let pose = poses[view]
  /** How much the pointer and the scroll position count. */
  let awake = 1

  if (act && act.t < actLength[act.name]) {
    const { name, t } = act
    if (name === 'intro') {
      ;({ state, pose } = introAt(t, cut, rect))
      awake = part(t, beats.home, beats.end, swing)
    } else if (name === 'sunrise' && mode === 'personal') {
      state = { ...state, noon: part(t, 0.05, actLength.sunrise, swing) }
    } else if (name === 'nightfall' && mode === 'professional' && view === 'home') {
      // The sun sinks back to where it was before dawn, and the path is found again.
      state = {
        ...state,
        sun: mix(1.35, 1, part(t, 0, 1.4, swing)),
        trail: part(t, 0.1, 1.45, descend),
        head: part(t, 0, 0.1) * (1 - part(t, 1.4, actLength.nightfall)),
      }
    } else if (name === 'signal' && mode === 'professional' && view === 'home') {
      // A light runs up the finished trail and goes out at the summit.
      const { signal } = actLength
      state = { ...state, pulse: 1 - part(t, 0, signal * 0.85, ease.turn), head: part(t, 0, 0.15) * (1 - part(t, signal * 0.8, signal)) }
    }
  }

  if (view === 'summit' && passed > 0) state = { ...state, mist: state.mist + 0.8 * passed }

  const lean = [pointer.x * 0.05, pointer.y * 0.03, 0]
  const climb = view === 'home' ? [0, 0.07 * passed, 0.2 * passed] : [0, -0.05 * passed, -0.12 * passed]
  const eye = pose.eye.map((v, i) => v + (lean[i]! + climb[i]!) * awake) as Pose['eye']
  return { state, pose: { eye, turn: pose.turn } }
}
