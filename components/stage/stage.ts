import { modeOf, type Mode } from '@/components/site/nav'
import type { Act } from '@/motion/scene'

/**
 * waiting: the still pictures are on screen, the live scene may follow
 * live:    the live scene is on screen
 * still:   this visit stays with the still pictures
 */
export type Status = 'waiting' | 'live' | 'still'

/** What the live scene lets the rest of the page do. */
export type Live = { wake(): void; copy(): HTMLCanvasElement | null; trail: Float32Array }

/** `from` skips the beginning. `onFrame` runs before each frame is drawn, `onEnd` with the last one. */
type Listeners = { onFrame?: (t: number) => void; onEnd?: () => void }
/** `until` holds the movement at one moment, for as long as something is missing. */
type Playing = Act & Listeners & { until?: number }

/** What the page knows. The live scene reads it once per frame, in look.ts. */
export const now = {
  mode: 'professional' as Mode,
  act: null as Playing | null,
  /** From -1 to 1, right and up. The weight is 0 when no pointer is on the page. */
  pointer: { x: 0, y: 0, weight: 0 },
  /** Set whenever someone scrolls or points. */
  touched: false,
}

let status: Status = 'waiting'
let live: Live | null = null
const watchers = new Set<() => void>()

/** The page writes here. Without a live scene, everything is still allowed and nothing moves. */
export const stage = {
  get status() {
    return status
  },
  watch(watcher: () => void) {
    watchers.add(watcher)
    return () => void watchers.delete(watcher)
  },
  set(next: Status, scene: Live | null = null) {
    status = next
    live = scene
    if (!live) stage.rest()
    watchers.forEach((watcher) => watcher())
  },
  /** Called when the page changes. The next frame is drawn before the new page is painted, so it never shows the old mountain. */
  open(path: string) {
    now.mode = modeOf(path)
    live?.wake()
  },
  /** Plays one piece of movement. A new one replaces the one before it. */
  play(name: Act['name'], { from = 0, ...listeners }: Listeners & { from?: number } = {}) {
    if (!live) return listeners.onEnd?.()
    now.act = { name, t: from, ...listeners }
    live.wake()
  },
  /** Ends whatever is playing. The scene goes straight to its resting state. */
  rest() {
    now.act = null
    live?.wake()
  },
  point(x: number, y: number) {
    now.pointer = { x, y, weight: 1 }
    now.touched = true
    live?.wake()
  },
  leave() {
    now.pointer = { ...now.pointer, weight: 0 }
    live?.wake()
  },
  scrolled() {
    now.touched = true
    live?.wake()
  },
  /** A frozen copy of what the live scene shows, or nothing when it shows nothing. */
  copy: () => live?.copy() ?? null,
  /** The steps of the trail, in the space of the mountain. */
  trail: () => live?.trail ?? null,
}
