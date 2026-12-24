// Makes the web versions of every picture: node scripts/encode.mjs [scenes|rock|work|core]
// Dark skies band easily, so the scenes are saved as 10-bit AVIF with a WebP fallback.
// A scene is skipped when its web version is newer than the still it comes from.
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import scene from '../three/terrain/scene.json' with { type: 'json' }
import { addScreenshot } from './pictures.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const fresh = (to, from) => existsSync(to) && statSync(to).mtimeMs > statSync(from).mtimeMs
const only = process.argv[2]

const widths = {
  wide: [1280, 1920, 2560, 3200, 3840],
  tablet: [860, 1290, 1720],
  phone: [430, 750, 1080, 1290],
}

async function scenes() {
  mkdirSync(`${root}public/scenes`, { recursive: true })
  const jobs = []
  for (const file of readdirSync(`${root}.cache/stills`).filter((f) => f.endsWith('.png'))) {
    const name = file.slice(0, -4)
    const sizes = widths[name.split('-').at(-1)]
    if (!sizes) continue
    const still = `${root}.cache/stills/${file}`
    const add = (ending, make) => {
      const to = `${root}public/scenes/${name}-${ending}`
      if (!fresh(to, still)) jobs.push(() => make().toFile(to))
    }
    for (const w of sizes) {
      const quality = w > 2000 ? 68 : 74
      add(`${w}.avif`, () => sharp(still).resize(w, null, { kernel: 'lanczos3' }).avif({ quality, effort: 5, bitdepth: 10, chromaSubsampling: '4:4:4' }))
    }
    const fallback = sizes[Math.min(1, sizes.length - 1)]
    add(`${fallback}.webp`, () => sharp(still).resize(fallback).webp({ quality: 88, smartSubsample: true }))
  }
  await run(jobs)
}

/** The paintings that the live mountain wears. Browsers without AVIF show the stills instead. */
async function rock() {
  mkdirSync(`${root}public/rock`, { recursive: true })
  const jobs = []
  for (const [name, cuts] of [['night', scene.rock.home], ['day', scene.rock.home], ['summit', scene.rock.summit]])
    for (const [cut, { widths }] of Object.entries(cuts))
      for (const w of widths) {
        const from = `${root}.cache/rock/${name}-${cut}.png`
        const to = `${root}public/rock/${name}-${cut}-${w}.avif`
        if (!fresh(to, from)) jobs.push(() => sharp(from).resize(w, null, { kernel: 'lanczos3' }).avif({ quality: 72, effort: 5, bitdepth: 10, chromaSubsampling: '4:4:4' }).toFile(to))
      }
  await run(jobs)
}

async function work() {
  for (const file of readdirSync(`${root}.cache/shots`)) await addScreenshot(`${root}.cache/shots/${file}`, { pictures: `${root}public/work`, list: `${root}content/shots.json` })
}

/** The layers of the core sample keep their transparent background. */
async function core() {
  mkdirSync(`${root}public/core`, { recursive: true })
  const jobs = []
  for (const file of readdirSync(`${root}.cache/core`)) {
    const name = file.slice(0, -4)
    const image = (w) => sharp(`${root}.cache/core/${file}`).resize(w, null, { kernel: 'lanczos3' })
    for (const w of [520, 1040, 1560]) jobs.push(() => image(w).avif({ quality: 66, effort: 5, chromaSubsampling: '4:4:4' }).toFile(`${root}public/core/${name}-${w}.avif`))
    jobs.push(() => image(1040).webp({ quality: 86, alphaQuality: 92 }).toFile(`${root}public/core/${name}.webp`))
  }
  await run(jobs)
}

/** A few at a time: each encode already uses several threads. */
async function run(jobs) {
  const queue = [...jobs]
  await Promise.all([1, 2, 3].map(async () => {
    while (queue.length) await queue.shift()()
  }))
}

const all = { scenes, rock, work, core }
for (const [name, make] of Object.entries(all)) if (!only || only === name) await make()
