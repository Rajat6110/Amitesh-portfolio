// Paints the rock for the live scene: node scripts/stills/rock.mjs [night|day|summit ...]
// Each light is painted once from the camera of its view, larger than any screen shows, and cut for every kind of screen.
// The line where rock meets sky is saved as numbers, so its edge stays sharp at every size.
import { mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import scene from '../../three/terrain/scene.json' with { type: 'json' }
import { openStage } from './stage.mjs'

const home = { eye: [0, scene.eye, 0], turn: 0 }
const views = {
  night: { ...home, paint: { day: 0, sunAt: scene.sun.screen, front: 1 } },
  day: { ...home, paint: { day: 1, sunAt: scene.sun.screen, front: 1 } },
  summit: { ...scene.summit.view, paint: { day: 0, sunAt: scene.summit.sun, front: 0 } },
}
/** The painted part of the design, with room around the screen for the camera to move. */
const rect = scene.rock.painted
/** Pixels painted for every pixel of the design. */
const scale = 4

const out = new URL('../../.cache/rock/', import.meta.url)
mkdirSync(out, { recursive: true })
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(views)
const stage = await openStage('scripts/stills/rock-page.ts')
const [width, height] = [rect.width * scale, rect.height * scale]

for (const name of names) {
  const clock = Date.now()
  const png = await stage.shoot({ ...views[name], rect, width, height })
  const { data } = await sharp(png, { limitInputPixels: false }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })

  // Below the skyline everything is rock, so counting the clear pixels of a column finds it.
  const clear = new Float32Array(width)
  const top = new Int32Array(width).fill(-1)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3]
      clear[x] += 1 - alpha / 255
      if (alpha === 255 && top[x] < 0) top[x] = y
    }
  const step = 0.5
  const each = step * scale
  const y = Array.from({ length: width / each }, (_, i) => {
    let sum = 0
    for (let k = 0; k < each; k++) sum += clear[i * each + k]
    return +(rect.y + sum / each / scale).toFixed(3)
  })
  writeFileSync(new URL(`${name}-skyline.json`, out), JSON.stringify({ from: rect.x + step / 2, step, y }))

  // The colour of the rock carries on above its edge, so no sky or black can bleed into it.
  const rgb = Buffer.alloc(width * height * 3)
  for (let x = 0; x < width; x++) {
    const edge = Math.min(height - 1, top[x] + 3)
    for (let y = 0; y < height; y++) {
      const from = (Math.max(edge, y) * width + x) * 4
      data.copy(rgb, (y * width + x) * 3, from, from + 3)
    }
  }
  const whole = sharp(rgb, { raw: { width, height, channels: 3 }, limitInputPixels: false })
  for (const [cut, { widths, ...part }] of Object.entries(name === 'summit' ? scene.rock.summit : scene.rock.home)) {
    const piece = { left: (part.x - rect.x) * scale, top: (part.y - rect.y) * scale, width: part.width * scale, height: part.height * scale }
    await whole.clone().extract(piece).resize(Math.max(...widths), null, { kernel: 'lanczos3' }).png({ compressionLevel: 4 }).toFile(new URL(`${name}-${cut}.png`, out).pathname)
  }
  console.log(`${name.padEnd(8)} ${((Date.now() - clock) / 1000).toFixed(1)}s`)
}
const problems = stage.problems.filter((p) => !p.includes('ReadPixels'))
if (problems.length) console.log(problems.slice(0, 5).join('\n'))
await stage.close()
