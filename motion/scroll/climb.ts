import { mix, part, swing } from '../easing.ts'

type Way = {
  /** Where the camps are, from left to right. */
  spots: number[]
  start: number
  /** When the first camp is reached, as a share of the whole scene. Until then the scene is still coming into view. */
  arrive: number
}

/** The timetable of the climb: a walk to every camp, a rest there, and at the end a look at the way ahead. */
export function climb({ spots, start, arrive }: Way) {
  const rest = 0.42
  const last = spots.length - 1
  // One walk counts as 1. The way ahead is shorter, and the scene ends with a little rest.
  const ahead = 0.6
  const total = last * (1 + rest) + rest + ahead + 0.12
  const share = (units: number) => arrive + (units / total) * (1 - arrive)
  const arrivals = spots.map((_, i) => share(i * (1 + rest)))
  const departures = arrivals.map((from) => from + (rest / total) * (1 - arrive))

  return {
    /** Where to scroll to, to stand at a camp. */
    stop: (i: number) => mix(arrivals[i]!, departures[i]!, 0.5),
    at(p: number) {
      const camp = Math.max(0, arrivals.findLastIndex((from) => p >= from))
      const walked = p < arrivals[0]! ? mix(start, spots[0]!, part(p, 0, arrivals[0]!)) : camp === last ? spots[last]! : mix(spots[camp]!, spots[camp + 1]!, part(p, departures[camp]!, arrivals[camp + 1]!, swing))
      return {
        /** How far the trail has been walked. */
        x: walked,
        camp,
        ahead: part(p, departures[last]!, share(total - 0.12), swing),
        walking: p > 0 && !spots.includes(walked) && walked !== start,
      }
    },
  }
}
