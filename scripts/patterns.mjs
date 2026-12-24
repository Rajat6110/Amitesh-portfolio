// Draws the maps that are plain files: node scripts/patterns.mjs
//   contours.svg   the pattern behind the dark sections, a square tile without a seam
//   relief.svg     the fine lines that appear on a button in the light of the pointer, a tile as well
//   trek-map.svg   the map under the trek log
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { contourAreas, contourPaths } from '../lib/contours.ts'
import { makeNoise } from '../three/terrain/noise.ts'

const out = fileURLToPath(new URL('../public/patterns/', import.meta.url))
mkdirSync(out, { recursive: true })
const whole = (d) => d.replace(/-?\d+\.\d+/g, (n) => Math.round(+n))
const save = (name, width, height, body) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">${body}</svg>`
  writeFileSync(out + name, svg)
  console.log(`${name} ${(svg.length / 1024).toFixed(0)} KB`)
}

{
  const size = 1440
  const { noise } = makeNoise(57)
  // Whole periods on every layer make the edges meet.
  const hills = (x, y) => {
    const [u, v] = [x / size + 1, y / size + 1]
    return noise(u * 4, v * 4, 4) + 0.42 * noise(u * 8 + 3.3, v * 8 + 1.7, 8) + 0.12 * noise(u * 18 + 0.4, v * 18 + 9.1, 18)
  }
  const levels = Array.from({ length: 41 }, (_, i) => (i - 20) * 0.078)
  const lines = contourPaths(hills, { width: size, height: size, cell: 12, levels, margin: 36 })
  const pick = (strong) => whole(lines.filter((_, i) => (i % 5 === 0) === strong).map((l) => l.d).join(''))
  save('contours.svg', size, size, `<path d="${pick(false)}" stroke="#1b1b1d"/><path d="${pick(true)}" stroke="#2c2c2f" stroke-width="1.25"/>`)
}
{
  const size = 280
  const { noise } = makeNoise(12)
  const hills = (x, y) => {
    const [u, v] = [x / size + 1, y / size + 1]
    return noise(u * 3, v * 3, 3) + 0.3 * noise(u * 6 + 3.3, v * 6 + 1.7, 6)
  }
  const levels = Array.from({ length: 25 }, (_, i) => (i - 12) * 0.09)
  const lines = contourPaths(hills, { width: size, height: size, cell: 5, levels, margin: 15 })
  save('relief.svg', size, size, `<path d="${whole(lines.map((l) => l.d).join(''))}" stroke="#000"/>`)
}

{
  const [width, height] = [1500, 1400]
  const { noise } = makeNoise(112)
  const land = (x, y) => {
    const [u, v] = [x / 330 + 1.68, y / 330 + 0.1]
    const bend = 0.35 * noise(u * 1.3 + 9, v * 1.3 + 4)
    return noise(u + bend + 2.1, v - bend + 6.4) + 0.4 * noise(u * 2.1 + 5.2, v * 2.1 + 1.3) + 0.15 * noise(u * 4.6, v * 4.6 + 8) + 0.05 * noise(u * 10 + 3, v * 10)
  }
  const step = 0.075
  const levels = Array.from({ length: 28 }, (_, i) => -1.05 + i * step)
  const sheet = { width, height, cell: 13, levels, margin: 39 }
  const water = -0.62
  const tone = (level) => {
    if (level < water) return '#d4ccd6'
    const stops = [[-0.62, 255, 194, 125], [-0.1, 255, 205, 146], [0.35, 255, 226, 190], [0.75, 255, 244, 230], [1.05, 255, 255, 255]]
    const i = Math.max(1, stops.findIndex((s) => s[0] >= level) === -1 ? stops.length - 1 : stops.findIndex((s) => s[0] >= level))
    const [a, b] = [stops[i - 1], stops[i]]
    const t = Math.min(1, Math.max(0, (level - a[0]) / (b[0] - a[0])))
    return '#' + [1, 2, 3].map((k) => Math.round(a[k] + (b[k] - a[k]) * t).toString(16).padStart(2, '0')).join('')
  }
  const areas = contourAreas(land, sheet)
  const lines = contourPaths(land, sheet)
  const strong = (i) => i % 5 === 1
  const above = (l) => l.level > water - step * 0.9
  save(
    'trek-map.svg',
    width,
    height,
    `<rect width="${width}" height="${height}" fill="#d4ccd6"/>` +
      areas.filter((a) => a.d && a.level >= water).map((a) => `<path d="${whole(a.d)}" fill="${tone(a.level)}" fill-rule="evenodd"/>`).join('') +
      `<path d="${whole(lines.filter((l, i) => !strong(i) && above(l)).map((l) => l.d).join(''))}" stroke="#c65f38" stroke-opacity=".38"/>` +
      `<path d="${whole(lines.filter((_, i) => strong(i)).map((l) => l.d).join(''))}" stroke="#c65f38" stroke-width="1.5"/>`,
  )
}
