// Renders the still images of the mountain: node scripts/stills/render.mjs [name ...]
// They stand in for the live scene until it loads, and wherever WebGL is missing.
import { mkdirSync, writeFileSync } from 'node:fs'
import scene from '../../three/terrain/scene.json' with { type: 'json' }
import { restingState } from '../../three/terrain/states.ts'
import { openStage } from './stage.mjs'

/** Width in pixels, and how many of them make one CSS pixel on a screen like this. */
const sizes = { wide: [3840, 2.4], tablet: [1720, 2], phone: [1290, 3] }

function shot(view, mode, cut) {
  const { until, ...rect } = scene.cuts[view][cut]
  const [width, density] = sizes[cut]
  const height = Math.round((width / rect.width) * rect.height)
  return { view, detail: cut === 'phone' ? 'phone' : 'large', cut, rect, width, height, density, state: restingState(view, mode, cut) }
}

export const shots = {
  'night-wide': shot('home', 'professional', 'wide'),
  'night-tablet': shot('home', 'professional', 'tablet'),
  'night-phone': shot('home', 'professional', 'phone'),
  'day-wide': shot('home', 'personal', 'wide'),
  'day-tablet': shot('home', 'personal', 'tablet'),
  'day-phone': shot('home', 'personal', 'phone'),
  'summit-wide': shot('summit', 'professional', 'wide'),
  'summit-phone': shot('summit', 'professional', 'phone'),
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
