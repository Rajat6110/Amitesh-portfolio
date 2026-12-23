// Lays the trail again on the existing mountain: node scripts/terrain/relay-trail.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { Grid } from './grid.mjs'
import { layTrail, trailGlow } from './trail.mjs'

const dir = new URL('../../.cache/terrain/', import.meta.url)
const { nx, nd } = JSON.parse(readFileSync(new URL('meta.json', dir)))
const raw = readFileSync(new URL('height.f32', dir))
const grid = new Grid(nx, nd, new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))
const trail = layTrail(grid)
const half = grid.resample(1024, 922)
const glow = new Grid(1024, 922, trailGlow(half, trail)).resample(nx, nd)
writeFileSync(new URL('glow.r8', dir), Uint8Array.from(glow.data, (v) => Math.max(0, Math.min(255, Math.round(v * 255)))))
writeFileSync(new URL('trail.json', dir), JSON.stringify(trail.map((p) => p.map((v) => +v.toFixed(4)))))
console.log(`trail: ${trail.length} points`)
