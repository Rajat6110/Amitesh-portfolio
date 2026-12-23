// Builds the mountain: node scripts/terrain/build.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { scene } from './crests.mjs'
import { bakeSky, bakeSun, bakeTilt } from './bake.mjs'
import { Grid } from './grid.mjs'
import { makeNoise } from '../../three/terrain/noise.ts'
import { erode } from './erode.mjs'
import { carve, weather } from './rivers.mjs'
import { fitCrests, skylineError, synthesise } from './synth.mjs'
import { layTrail, trailGlow } from './trail.mjs'

const out = new URL(`../../.cache/${process.env.TERRAIN_OUT ?? 'terrain'}/`, import.meta.url)
mkdirSync(out, { recursive: true })
let clock = Date.now()
const lap = (label) => {
  console.log(`${label.padEnd(22)} ${((Date.now() - clock) / 1000).toFixed(1)}s`)
  clock = Date.now()
}

/** Hard and soft bands of rock: some stand as cliffs, some lie back as slopes. */
function cliffs(grid, seed, low, high) {
  const { fbm } = makeNoise(seed)
  const out = new Float32Array(grid.nx * grid.nd)
  for (let j = 0; j < grid.nd; j++)
    for (let i = 0; i < grid.nx; i++) {
      const v = Math.min(1, Math.max(0, 0.5 + 1.1 * fbm(grid.x(i) * 2.2, grid.d(j) * 2.2, 4)))
      out[j * grid.nx + i] = low + (high - low) * v
    }
  return out
}

const { grid: rough } = synthesise(1024, 922)
fitCrests(rough, { soft: true, radius: 1.3, passes: 2 })
fitCrests(rough)
lap('raise')
carve(rough, { passes: 16, strength: 0.021, cliff: cliffs(rough, 61, 0.6, 1.75) })
fitCrests(rough)
weather(rough, { passes: 2 })
lap('rivers')

const grid = rough.resample(2048, 1844)
const { fbm, ridged } = makeNoise(203)
for (let j = 0; j < grid.nd; j++)
  for (let i = 0; i < grid.nx; i++) {
    const x = grid.x(i)
    const d = grid.d(j)
    grid.data[j * grid.nx + i] += 0.02 * (ridged(x * 5.2, d * 4.4, 4) - 0.5) + 0.006 * fbm(x * 21, d * 21, 3)
  }
carve(grid, { passes: 2, strength: 0.016, exponent: 0.42, pull: 0.1, talus: 1.9, seed: 8, cliff: cliffs(grid, 67, 0.7, 1.9) })
erode(grid, { drops: 260000, radius: 3, life: 42, erodeRate: 0.22 })
fitCrests(grid, { radius: 0.16 })
weather(grid, { passes: 2, low: 0.4, high: 1.3 })
lap('fine gullies')

const sun = bakeSun(grid, scene.keyLight)
lap('sun shadows')
const half = grid.resample(1024, 922)
const sky = bakeSky(half).resample(2048, 1844)
lap('sky light')
const { right, front } = bakeTilt(grid)
const trail = layTrail(grid)
const glow = trailGlow(half, trail)
lap('trail')

writeFileSync(new URL('height.f32', out), Buffer.from(grid.data.buffer))
const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)))
const n = grid.nx * grid.nd
const surface = new Uint8Array(n * 4)
const glowGrid = new Grid(1024, 922, glow).resample(2048, 1844)
for (let k = 0; k < n; k++) {
  const l = 1 / Math.hypot(right.data[k], 1, front.data[k])
  surface[k * 4] = byte(right.data[k] * l * 0.5 + 0.5)
  surface[k * 4 + 1] = byte(front.data[k] * l * 0.5 + 0.5)
  surface[k * 4 + 2] = byte(sun.data[k])
  surface[k * 4 + 3] = byte(sky.data[k])
}
writeFileSync(new URL('surface.rgba', out), surface)
writeFileSync(new URL('glow.r8', out), Uint8Array.from(glowGrid.data, byte))
writeFileSync(new URL('trail.json', out), JSON.stringify(trail.map((p) => p.map((v) => +v.toFixed(4)))))
writeFileSync(new URL('meta.json', out), JSON.stringify({ nx: grid.nx, nd: grid.nd }))
lap('write')
const err = skylineError(grid)
console.log(`skyline: median ${err.median.toFixed(2)} px, 95% within ${err.p95.toFixed(1)} px, trail ${trail.length} points`)
