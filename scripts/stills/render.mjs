// Renders the still images of the mountain: node scripts/stills/render.mjs [name ...]
// They stand in for the live scene until it loads, and wherever WebGL is missing.
import { mkdirSync, writeFileSync } from 'node:fs'
import { openStage } from './stage.mjs'

const wide = { rect: { x: 0, y: 0, width: 1600, height: 1000 }, width: 3200, height: 2000 }
const tablet = { rect: { x: 640, y: -60, width: 860, height: 1147 }, width: 1720, height: 2294 }
const phone = { rect: { x: 925, y: -220, width: 560, height: 1212 }, width: 1290, height: 2792 }
const above = { eye: [0.9, 1.75, 6.2], turn: 0.2, state: 'summit' }

export const shots = {
  'night-wide': { ...wide, state: 'night' },
  'night-tablet': { ...tablet, state: 'nightTablet' },
  'night-phone': { ...phone, state: 'nightPhone' },
  'day-wide': { ...wide, state: 'day' },
  'day-tablet': { ...tablet, state: 'day' },
  'day-phone': { ...phone, state: 'day' },
  'summit-wide': { ...wide, ...above },
  'summit-phone': { rect: { x: 690, y: -140, width: 640, height: 1140 }, width: 1290, height: 2298, ...above },
}

const out = new URL('../../.cache/stills/', import.meta.url)
mkdirSync(out, { recursive: true })
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(shots)
const stage = await openStage()
for (const name of names) {
  const clock = Date.now()
  writeFileSync(new URL(`${name}.png`, out), await stage.shoot(shots[name]))
  console.log(`${name.padEnd(14)} ${((Date.now() - clock) / 1000).toFixed(1)}s`)
}
const problems = stage.problems.filter((p) => !p.includes('ReadPixels'))
if (problems.length) console.log(problems.slice(0, 5).join('\n'))
await stage.close()
