// Packs the finished mountain for the browser: node scripts/terrain/web.mjs
// Run scripts/terrain/build.mjs and scripts/stills/rock.mjs first.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { placeAt } from '../../three/terrain/pack.ts'
import { Grid } from './grid.mjs'
import { pack } from './pack.mjs'

const root = new URL('../../', import.meta.url)
const read = (name) => readFileSync(new URL(`.cache/${name}`, root))
const { nx, nd } = JSON.parse(read('terrain/meta.json'))
const heights = read('terrain/height.f32')
const ground = new Grid(nx, nd, new Float32Array(heights.buffer, heights.byteOffset, nx * nd))
const surface = read('terrain/surface.rgba')
const trail = JSON.parse(read('terrain/trail.json'))
const skyline = (name) => JSON.parse(read(`rock/${name}-skyline.json`))

/** The highest ground around each place, so the mesh always covers the painted rock. */
function cover(fan) {
  const out = new Float32Array(fan.columns * fan.rows)
  const ratio = Math.pow(fan.far / fan.near, 1 / (fan.rows - 1))
  for (let r = 0; r < fan.rows; r++)
    for (let c = 0; c < fan.columns; c++) {
      const [x, d] = placeAt(fan, c, r)
      const across = ((fan.right - fan.left) * d) / (fan.columns - 1) / 2
      const deep = (d * (ratio - 1)) / 2
      const [na, nb] = [across, deep].map((half) => Math.ceil(half / ground.cell))
      let top = -Infinity
      for (let j = -nb; j <= nb; j++) for (let i = -na; i <= na; i++) top = Math.max(top, ground.at(x + (i / Math.max(1, na)) * across, d + (j / Math.max(1, nb)) * deep))
      out[r * fan.columns + c] = top
    }
  return out
}

/** Light from the trail on the ground, and how far along the trail the nearest light is. */
function glow(cell = 0.035, reach = 0.7) {
  const [xs, ds] = [trail.map((p) => p[0]), trail.map((p) => p[2])]
  const x0 = Math.min(...xs) - 0.45
  const d0 = Math.min(...ds) - 0.45
  const columns = Math.ceil((Math.max(...xs) + 0.45 - x0) / cell)
  const rows = Math.ceil((Math.max(...ds) + 0.45 - d0) / cell)
  const light = new Uint8Array(columns * rows)
  const progress = new Uint8Array(columns * rows)
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < columns; c++) {
      const [x, d] = [x0 + (c + 0.5) * cell, d0 + (r + 0.5) * cell]
      const y = ground.at(x, d)
      let best = Infinity
      let step = 0
      trail.forEach((p, i) => {
        const away = Math.hypot(p[0] - x, p[2] - d, p[1] - y)
        if (away < best) [best, step] = [away, i]
      })
      const open = surface[(Math.round(ground.j(d)) * nx + Math.round(ground.i(x))) * 4 + 3] / 255
      const fall = Math.max(0, Math.exp(-best * 10) - Math.exp(-reach * 10))
      light[r * columns + c] = Math.round(fall * (0.45 + 0.55 * open) * 255)
      progress[r * columns + c] = Math.round((step / (trail.length - 1)) * 255)
    }
  return { x0, d0, cell, columns, rows, light, progress }
}

const shared = { trail: new Float32Array(trail.flat()), glow: glow(), skylines: { home: skyline('night'), summit: skyline('summit') } }
mkdirSync(new URL('public/terrain', root), { recursive: true })
const sizes = {
  mountain: { columns: 481, rows: 401, near: 1.6, far: 16.4, left: -0.7, right: 0.7 },
  // A phone held upright only sees the right half of the scene, so all of its detail goes there.
  'mountain-phone': { columns: 201, rows: 261, near: 1.6, far: 16.4, left: -0.04, right: 0.62 },
}
for (const [name, fan] of Object.entries(sizes)) {
  const file = deflateSync(pack({ fan, heights: cover(fan), ...shared }), { level: 9 })
  writeFileSync(new URL(`public/terrain/${name}.bin`, root), file)
  console.log(`${name.padEnd(16)} ${(file.length / 1024).toFixed(0)} KB`)
}
