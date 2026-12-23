import { clamp, ease, mix, part } from './easing.ts'
import { beats, descend } from './intro.ts'

/**
 * What the words do during the intro. Six camps along the trail light up with a role, the name appears at sunrise,
 * and all of it travels to its place on the home screen. Plain functions of time and place, without a browser.
 */
export type Point = [x: number, y: number]
export type Size = { width: number; height: number }

/** The moment the bright point passes a place on the trail. */
export function reachedAt(progress: number) {
  let [low, high] = [0, 1]
  for (let i = 0; i < 30; i++) {
    const middle = (low + high) / 2
    if (descend(middle) < progress) low = middle
    else high = middle
  }
  return mix(beats.descent, beats.valley, high)
}

/** Where a camp is on the trail, and where its label goes: from the camp to the top left corner of the words. */
export type Camp = { progress: number; label: Point }

/**
 * Spreads the camps evenly down the part of the trail that is on the screen. Every label goes to the right of its
 * camp. Where it would cover the trail, another label or the edge of the screen, it moves up or down a little,
 * then in from the edge, and only then to the other side.
 */
export function pitchCamps(trail: (progress: number) => Point, labels: Size[], screen: Size): Camp[] {
  const steps = 400
  const margin = clamp(screen.width * 0.03, 10, 24)
  const gap = clamp(screen.width * 0.0125, 14, 20)
  const path = Array.from({ length: steps + 1 }, (_, i) => trail(i / steps))
  const gone = path.findIndex(([x, y]) => x > screen.width - margin || y > screen.height - margin)
  const seen = gone === -1 ? path : path.slice(0, gone)
  const [top, bottom] = [seen[0]![1], seen.at(-1)![1]]
  const taken: ({ left: number; top: number } & Size)[] = []

  return labels.map(({ width, height }, i) => {
    // The summit itself stays free.
    const y = mix(top, bottom, mix(0.12, 0.95, i / Math.max(1, labels.length - 1)))
    const step = seen.findIndex((place) => place[1] >= y)
    const [campX, campY] = seen[step]!

    const free = (left: number, top: number) => {
      if (left < margin || left + width > screen.width - margin || top + height > screen.height - margin / 2) return false
      if (taken.some((other) => left < other.left + other.width + 6 && other.left < left + width + 6 && top < other.top + other.height + 2 && other.top < top + height + 2)) return false
      return !path.some(([x, y]) => x > left - 5 && x < left + width + 5 && y > top - 3 && y < top + height + 3)
    }
    const [right, left] = [campX + gap, campX - gap - width]
    const across = [right, Math.min(right, screen.width - margin - width), left, Math.max(left, margin)]
    let place = { left: across[1]!, top: campY - height / 2 }
    search: for (const left of across)
      for (const lift of [0, -0.35, 0.35, -0.7, 0.7, -1.05, 1.05, -1.4, 1.4])
        if (free(left, campY + (lift - 0.5) * height)) {
          place = { left, top: campY + (lift - 0.5) * height }
          break search
        }
    taken.push({ ...place, width, height })
    return { progress: step / steps, label: [place.left - campX, place.top - campY] }
  })
}

/** The left end, the middle line, the font size and the space between letters (in em) of the name. */
export type Title = { x: number; y: number; size: number; track: number }

/** The name flies to the header as if the camera pulled away from it: in a straight line, smaller all the time. */
export function flight(t: number, from: Title, to: Title): Title {
  const k = part(t, beats.home, beats.landed, ease.scene)
  if (k === 0) return from
  if (k === 1) return to
  const size = from.size * (to.size / from.size) ** k
  const along = (from.size - size) / (from.size - to.size)
  return { x: mix(from.x, to.x, along), y: mix(from.y, to.y, along), size, track: mix(from.track, to.track, k) }
}

/**
 * How far each role is on the way from its camp to its button, across and down. They all make room sideways before they
 * come down. Straight lines would cross on most screens, and for a moment nobody could read the names.
 */
export function travelled(t: number, i: number): [across: number, down: number] {
  const from = beats.home + 0.01 * (5 - i)
  return [part(t, from, from + 0.88, ease.scene), part(t, from + 0.12, from + 1, ease.scene)]
}

/** How visible each part of the home screen is while the camera lands. */
export const arrival = (t: number, step: number) => part(t, beats.home + 0.3 + 0.08 * step, beats.home + 0.72 + 0.08 * step)
