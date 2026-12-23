// Turns the finished mountain into the small file the browser reads. See three/terrain/pack.ts for the other half.
import scene from '../../three/terrain/scene.json' with { type: 'json' }
import { fine, placeAt, skylineFine } from '../../three/terrain/pack.ts'

/** Signed numbers as unsigned ones, low bytes first and high bytes after. */
function planes(values) {
  const out = new Uint8Array(values.length * 2)
  values.forEach((v, i) => {
    const folded = v < 0 ? -2 * v - 1 : 2 * v
    if (folded > 65535) throw new Error(`${v} is too large a step to store`)
    out[i] = folded & 255
    out[values.length + i] = folded >> 8
  })
  return out
}

export function pack({ fan, heights, trail, glow, skylines }) {
  const { columns, rows } = fan
  const level = new Int32Array(columns * rows)
  for (let r = 0; r < rows; r++) {
    const [, d] = placeAt(fan, 0, r)
    for (let c = 0; c < columns; c++) level[r * columns + c] = Math.round(((heights[r * columns + c] - scene.eye) / d) * fine)
  }
  const changes = Array.from(level, (v, k) => {
    const c = k % columns
    const left = c ? level[k - 1] : 0
    const front = k >= columns ? level[k - columns] : 0
    const corner = c && k >= columns ? level[k - columns - 1] : 0
    return v - left - front + corner
  })

  const { light, progress, ...place } = glow
  const header = {
    fan,
    trail: trail.length / 3,
    glow: place,
    skylines: Object.fromEntries(Object.entries(skylines).map(([name, { from, step, y }]) => [name, { from, step, count: y.length }])),
  }
  const text = new TextEncoder().encode(JSON.stringify(header))
  const size = new Uint8Array(new Uint32Array([text.length]).buffer)
  const profiles = Object.values(skylines).map(({ y }) => {
    const steps = Array.from(y, (v) => Math.round(v * skylineFine))
    return planes(steps.map((v, i) => (i ? v - steps[i - 1] : v)))
  })
  return Buffer.concat([size, text, planes(changes), new Uint8Array(trail.buffer, trail.byteOffset, trail.byteLength), light, progress, ...profiles])
}
