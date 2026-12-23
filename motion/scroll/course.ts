import { clamp, part, swing } from '../easing.ts'

/** What a request does at one moment on its way through a system. Everything runs from 0 to 1. */
export type Moment = {
  /** How much of each leg has been walked. */
  legs: number[]
  /** How far each box is lit. It stays lit. */
  stops: number[]
  /** The box that is working on the request right now glows. */
  now: number[]
  /** Where the request is while it travels. null while a box works on it. */
  between: { leg: number; along: number } | null
}

/**
 * The timetable of one request: every box takes a moment to do its work, and long legs take longer than short ones.
 * There is one more box than there are legs.
 */
export function course(lengths: number[]) {
  const work = (0.6 * lengths.reduce((sum, v) => sum + v, 0)) / Math.max(1, lengths.length)
  let clock = 0
  const arrivals = [0]
  const departures: number[] = []
  for (const length of lengths) {
    clock += work
    departures.push(clock)
    clock += length
    arrivals.push(clock)
  }
  const total = clock + work

  return (p: number): Moment => {
    const t = clamp(p) * total
    const legs = lengths.map((length, i) => part(t, departures[i]!, departures[i]! + length))
    const leg = legs.findIndex((walked) => walked > 0 && walked < 1)
    return {
      legs,
      stops: arrivals.map((from) => part(t, from, from + work * 0.45)),
      now: arrivals.map((from) => part(t, from, from + work * 0.45) * (1 - part(t, from + work * 0.8, from + work))),
      between: leg === -1 ? null : { leg, along: legs[leg]! },
    }
  }
}

/**
 * The grey drawing that is there before the request comes. Every piece has a place in the order: boxes on whole
 * numbers, and lines on the half before the box they lead to.
 */
export function sketch(order: number[]) {
  const long = 1.6
  const end = Math.max(...order) + long
  return (p: number) => order.map((from) => part(p * end, from, from + long, swing))
}
