/**
 * One set of curves and lengths for everything that moves.
 * The CSS uses the same ones: --ease-ui and --ease-scene in app/globals.css.
 */
export type Curve = [x1: number, y1: number, x2: number, y2: number]
export const curves = {
  /** Answers to a click or a pointer: quick at first, then settling. */
  ui: [0.2, 0.7, 0.2, 1],
  /** Scenes: a calm start and a long, soft landing. */
  scene: [0.55, 0, 0.15, 1],
  /** Movement that can turn around halfway: the same there and back. */
  turn: [0.65, 0, 0.35, 1],
} satisfies Record<string, Curve>

/** Seconds. */
export const lengths = { feedback: 0.2, scene: 0.9, switch: 1.2 }

export const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** The same as cubic-bezier() in CSS. */
function bezier([x1, y1, x2, y2]: Curve) {
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3
  return (t: number) => {
    if (t <= 0) return 0
    if (t >= 1) return 1
    let low = 0
    let high = 1
    for (let i = 0; i < 24; i++) {
      const middle = (low + high) / 2
      if (at(x1, x2, middle) < t) low = middle
      else high = middle
    }
    return at(y1, y2, (low + high) / 2)
  }
}

/** A gentle start and a gentle stop. */
export const swing = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2

export const ease = { ui: bezier(curves.ui), scene: bezier(curves.scene), turn: bezier(curves.turn) }

/** A curve as the browser's own animations take it. */
export const css = (name: keyof typeof curves) => `cubic-bezier(${curves[name].join(', ')})`

/** How far a timeline is through one of its pieces, from 0 to 1. */
export const part = (t: number, from: number, to: number, curve?: (t: number) => number) => {
  const p = clamp((t - from) / (to - from))
  return curve ? curve(p) : p
}
