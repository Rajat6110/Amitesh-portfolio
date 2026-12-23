import type { Cut, View } from './frame.ts'

/** Everything the intro, the scroll scenes and the switch animate. */
export type WorldState = {
  /** 0 for the night scene, 1 for the day scene. Nothing in between. */
  day: number
  /** Sunrise over the night scene, 0 to 1. */
  sun: number
  /** Sunrise over the day scene, from first light to full daylight. */
  noon: number
  /** How many of the points have arrived, 0 to 1. */
  stream: number
  /** 0 when points float freely, 1 when each has found its place on the mesh. */
  settle: number
  /** How visible the points are, and how large. Both are 1 at rest. */
  points: number
  pointSize: number
  /** Where things start and end, across the approved screen: 0 at its left edge, 1 at its right. */
  pointEnd: number
  wire: number
  wireEnd: number
  fill: number
  solid: number
  /** How wide the hand-overs between them are. 1 on a wide screen. */
  spread: number
  /** A warm front along the edge of the growing mesh. */
  spark: number
  /** How much of the trail is drawn, from the summit down, and how bright its leading point is. */
  trail: number
  head: number
  /** Where a light is that runs along the finished trail: 0 at the summit, 1 at the foot. Below 0 there is none. */
  pulse: number
  /** Height of the cloud sea in the summit view. 0 for none. */
  mist: number
}

const base = { day: 0, sun: 1, noon: 1, stream: 1, settle: 0, points: 1, pointSize: 1, spark: 0, trail: 1, head: 0, pulse: -1, mist: 0 }
const allRock = { points: 0, settle: 1, pointEnd: -1, wire: 2, wireEnd: 3, fill: -1, solid: -1, spread: 1 }

/** Professional home: data points on the left become mesh, then rock at sunrise. */
const night: Record<Cut, WorldState> = {
  wide: { ...base, pointEnd: 0.3, wire: 0.25, wireEnd: 0.54, fill: 0.3, solid: 0.47, spread: 1 },
  tablet: { ...base, pointEnd: 0.47, wire: 0.44, wireEnd: 0.61, fill: 0.46, solid: 0.55, spread: 0.62 },
  phone: { ...base, pointEnd: 0.6, wire: 0.585, wireEnd: 0.68, fill: 0.59, solid: 0.625, spread: 0.36 },
}
/** Personal home: the same mountain in daylight. */
const day: WorldState = { ...base, ...allRock, day: 1, trail: 0 }
/** Contact: above the clouds, next to the highest peak. */
const summit: WorldState = { ...base, ...allRock, mist: 0.95 }

/** What each scene looks like at rest. */
export function restingState(view: View, mode: 'professional' | 'personal', cut: Cut): WorldState {
  if (view === 'summit') return summit
  return mode === 'personal' ? day : night[cut]
}

/** Halfway states, for every number at once. */
export function mixStates(a: WorldState, b: WorldState, t: number): WorldState {
  const out = { ...a }
  for (const key of Object.keys(a) as (keyof WorldState)[]) out[key] = a[key] + (b[key] - a[key]) * t
  return out
}
