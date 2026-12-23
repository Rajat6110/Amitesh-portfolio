// Makes the web versions of every picture: node scripts/encode.mjs [scenes|work|core]
// Dark skies band easily, so the scenes are saved as 10-bit AVIF with a WebP fallback.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = fileURLToPath(new URL('..', import.meta.url))
const only = process.argv[2]

const widths = {
  wide: [1280, 1920, 2560, 3200],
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
    for (const w of sizes) {
      const image = () => sharp(`${root}.cache/stills/${file}`).resize(w, null, { kernel: 'lanczos3' })
      const quality = w > 2000 ? 68 : 74
      jobs.push(() => image().avif({ quality, effort: 5, bitdepth: 10, chromaSubsampling: '4:4:4' }).toFile(`${root}public/scenes/${name}-${w}.avif`))
    }
    const fallback = sizes[Math.min(1, sizes.length - 1)]
    jobs.push(() => sharp(`${root}.cache/stills/${file}`).resize(fallback).webp({ quality: 88, smartSubsample: true }).toFile(`${root}public/scenes/${name}-${fallback}.webp`))
  }
  await run(jobs)
}

async function work() {
  mkdirSync(`${root}public/work`, { recursive: true })
  const sizes = {}
  const jobs = []
  for (const file of readdirSync(`${root}.cache/shots`)) {
    const name = file.replace(/\.\w+$/, '')
    const { width, height } = await sharp(`${root}.cache/shots/${file}`).metadata()
    sizes[name] = { width, height }
    const full = Math.min(width, 2000)
    for (const w of new Set([Math.min(900, full), full])) {
      const image = () => sharp(`${root}.cache/shots/${file}`).resize(w)
      jobs.push(() => image().avif({ quality: 60, effort: 5, chromaSubsampling: '4:4:4' }).toFile(`${root}public/work/${name}-${w}.avif`))
    }
    jobs.push(() => sharp(`${root}.cache/shots/${file}`).resize(Math.min(1400, full)).webp({ quality: 82 }).toFile(`${root}public/work/${name}.webp`))
  }
  await run(jobs)
  writeFileSync(`${root}content/shots.json`, JSON.stringify(sizes, null, 2) + '\n')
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

const all = { scenes, work, core }
for (const [name, make] of Object.entries(all)) if (!only || only === name) await make()
