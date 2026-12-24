import { clamp } from '@/motion/easing'
import { actLength, sceneAt } from '@/motion/scene'
import { cutFor, viewRect, type Cut, type DesignRect, type Pose, type View } from '@/three/terrain/frame'
import type { WorldState } from '@/three/terrain/states'
import type { Painting } from '@/three/terrain/world'
import { now } from './stage'

export type Look = {
  view: View
  painting: Painting
  cut: Cut
  rect: DesignRect
  state: WorldState
  pose: Pose
  /** Where the pointer is, from -1 to 1, and how strongly it counts. */
  touch: { x: number; y: number; weight: number }
  drift: number
  /** Something is still on its way, so another frame should follow. */
  moving: boolean
}

/** The smooth movement that follows the pointer. */
const lean = { x: 0, y: 0, weight: 0 }
/** Clouds drift for a few seconds after someone scrolls or points, and then come to rest. */
const clouds = { drift: 0, left: 0 }
/** Someone scrolled or pointed a moment ago, so sharpness can wait. */
let busy = 0
/** The frame before this one asked for more. If not, the time since then was a pause. */
let running = false

/** The part of the page that opens a view on the mountain, if one is on screen or about to be. */
function openWindow(): { view: View; top: number } | null {
  const margin = 120
  for (const element of document.querySelectorAll<HTMLElement>('[data-window]')) {
    const { top, bottom } = element.getBoundingClientRect()
    if (bottom > -margin && top < window.innerHeight + margin) return { view: element.dataset.window as View, top }
  }
  return null
}

/** Works out the next frame. Returns nothing when no part of the mountain is on screen. */
export function look(width: number, height: number, passedTime: number): Look | null {
  const open = openWindow()
  if (!open) {
    // Nobody can see it, so whatever was playing is over.
    const { act } = now
    now.act = null
    act?.onEnd?.()
    running = false
    return null
  }
  const { view } = open
  // After a pause or a hiccup, movement carries on where it was instead of skipping ahead.
  const seconds = running ? Math.min(passedTime, 0.1) : Math.min(passedTime, 1 / 60)
  if (now.touched) {
    now.touched = false
    busy = 0.18
    clouds.left = 4
  }
  busy = Math.max(0, busy - seconds)
  let moving = busy > 0

  // The pointer is followed softly, and let go of softly.
  const follow = 1 - Math.exp(-seconds * 5)
  for (const key of ['x', 'y', 'weight'] as const) {
    const left = now.pointer[key] - lean[key]
    lean[key] += left * follow
    if (Math.abs(left) > 0.002) moving = true
    else lean[key] = now.pointer[key]
  }

  if (now.act) {
    const { act } = now
    act.t = Math.min(act.t + seconds, act.until ?? Infinity)
    act.onFrame?.(Math.min(act.t, actLength[act.name]))
    if (act.t >= actLength[act.name] && now.act === act) {
      now.act = null
      act.onEnd?.()
    }
    moving = true
  }

  if (view === 'summit' && clouds.left > 0) {
    clouds.left = Math.max(0, clouds.left - seconds)
    clouds.drift += seconds * 0.05 * Math.min(1, clouds.left / 2)
    moving = true
  }

  running = moving
  const cut = cutFor(view, width, height)
  const rect = viewRect(view, width, height)
  const passed = clamp((view === 'home' ? -open.top : open.top) / window.innerHeight)
  const { mode, act } = now
  const { state, pose } = sceneAt({ view, mode, cut, rect, passed, act, pointer: { x: lean.x * lean.weight, y: lean.y * lean.weight } })
  const painting: Painting = view === 'summit' ? 'summit' : mode === 'personal' ? 'day' : 'night'
  return { view, painting, cut, rect, state, pose, touch: { ...lean, weight: act?.name === 'intro' ? 0 : lean.weight }, drift: clouds.drift, moving }
}
