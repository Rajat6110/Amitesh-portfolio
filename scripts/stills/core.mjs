// Renders the layers of the core sample: node scripts/stills/core.mjs [width] [samples] [layer ...]
import { mkdirSync, writeFileSync } from 'node:fs'
import { rise, slabIds } from '../../three/core/layout.ts'
import { openStage } from './stage.mjs'

const [width = 1560, samples = 128, ...only] = process.argv.slice(2)
/** Distance to the next layer, whose shadow falls on this one. */
const above = (id) => {
  const next = slabIds[slabIds.indexOf(id) + 1]
  return next ? rise[next] - rise[id] : null
}
const out = new URL('../../.cache/core/', import.meta.url)
mkdirSync(out, { recursive: true })

const queue = slabIds.filter((id) => !only.length || only.includes(id))
await Promise.all(
  [1, 2, 3].map(async () => {
    if (!queue.length) return
    const stage = await openStage('scripts/stills/core-page.ts')
    while (queue.length) {
      const id = queue.shift()
      const clock = Date.now()
      writeFileSync(new URL(`${id}.png`, out), await stage.shoot({ id, width: +width, samples: +samples, cover: above(id) }))
      console.log(`${id.padEnd(12)}${((Date.now() - clock) / 1000).toFixed(1)}s`)
    }
    const problems = stage.problems.filter((p) => !p.includes('ReadPixels'))
    if (problems.length) console.log(problems.slice(0, 4).join('\n').slice(0, 1500))
    await stage.close()
  }),
)
