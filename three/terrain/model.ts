import { fanMesh, lights, pointCloud, ribbon, wires, type Range } from './geometry.ts'
import type { Terrain } from './pack.ts'

/** Phones held upright get a lighter model of the part they can see. */
export type Detail = 'large' | 'phone'

const amounts: Record<Detail, { points: number; step: number; lights: number; range?: Range }> = {
  large: { points: 26000, step: 0.05, lights: 5 },
  phone: { points: 11000, step: 0.075, lights: 4, range: [0.5, 1.01] },
}

export const files: Record<Detail, string> = { large: '/terrain/mountain.bin', phone: '/terrain/mountain-phone.bin' }

/** Everything the graphics card needs, as plain arrays. */
export function buildModel(terrain: Terrain, detail: Detail) {
  const { points, step, lights: steps, range } = amounts[detail]
  return {
    mesh: fanMesh(terrain),
    wire: wires(terrain, step, range),
    cloud: pointCloud(terrain, points, range),
    line: ribbon(terrain.trail),
    lights: lights(terrain.trail, steps),
    trail: terrain.trail,
    glow: terrain.glow,
    skylines: terrain.skylines,
  }
}

export type Model = ReturnType<typeof buildModel>
