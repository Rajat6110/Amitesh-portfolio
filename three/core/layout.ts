/** Shared by the renderer and the page. Units: the layers have a radius of 1. */

/** One fixed camera for every layer, so they can slide up and down and still fit together. */
export const view = { tilt: 0.32, turn: -0.52, half: 1.04, top: 0.96, bottom: 0.5 }

/** How high each layer floats when the sample is pulled open, from the ground up. */
export const rise = { python: 0, arrays: 0.68, statistics: 1.38, ml: 2.32, days: 3.08 } as const
export type SlabId = keyof typeof rise

export const slabIds = Object.keys(rise) as SlabId[]

/** The picture of the whole stack, and where each layer sits in it, in percent. */
export function stack() {
  const lift = Math.cos(view.tilt)
  const top = Math.max(...Object.values(rise)) * lift
  const width = view.half * 2
  const height = view.top + view.bottom + top
  return {
    ratio: width / height,
    layers: slabIds.map((id) => ({
      id,
      /** Top edge of the layer's picture. */
      top: ((top - rise[id] * lift) / height) * 100,
      /** Height of the middle of the layer's surface, where its label belongs. */
      middle: ((top - rise[id] * lift + view.top) / height) * 100,
    })),
  }
}

/** The step from one layer down to the next while the sample is still in one piece, as a share of the picture's width.
 *  The valley has a high rim, so the summit on top of it sits further up. */
export const closed = [0.46, 0.21, 0.21, 0.21].map((step) => (step * Math.cos(view.tilt)) / (view.half * 2))
