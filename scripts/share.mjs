// Makes the pictures that chat apps and social sites show next to a shared link, and the icons made from app/icon.svg.
// Run it after changing the name, the headline or the projects: npm run share
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { profile } from '../content/profile.ts'
import { projects } from '../content/projects.ts'
import { roles } from '../content/roles.ts'

const { chromium } = createRequire(import.meta.url)('playwright')
const root = fileURLToPath(new URL('../', import.meta.url))
const size = { width: 1200, height: 630 }

const text = (words) => words.replace(/[&<>]/g, (sign) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[sign])

/**
 * Each card is the mountain with a few large words on it. The view says how wide the picture is
 * and how far down the top of the trail lies. Across, the trail always starts right of the title.
 */
const cards = [
  {
    name: 'professional',
    scene: 'night',
    view: [1800, 190],
    html: `<p class="name">${text(profile.name)}</p>
      <h1 style="font-size: 92px">${profile.headline.map(text).join('<br>')}</h1>
      <p class="note">${roles.map((role) => text(role.title).replaceAll(' ', '&nbsp;')).join(', ')}</p>`,
  },
  {
    name: 'personal',
    scene: 'day',
    view: [1560, 372],
    html: `<p class="name">${text(profile.name)}</p>
      <h1 style="font-size: 116px">Same mountain,<br>day off.</h1>`,
  },
  ...projects.map((project, i) => ({
    name: project.slug,
    scene: 'night',
    // Every project looks at another part of the mountain.
    view: [1850 + (i % 4) * 200, 150 + (i % 3) * 85],
    html: `<p class="name">${text(profile.name)}</p>
      <h1 style="font-size: ${project.name.length > 22 ? 76 : project.name.length > 14 ? 92 : 112}px">${text(project.name)}</h1>
      <p class="line">${text(project.line)}</p>`,
  })),
]

const page = (card) => `<!doctype html><style>
  @font-face { font-family: Archivo; src: url(/app/fonts/Archivo.woff2); font-weight: 400 700; font-stretch: 100% 125% }
  * { margin: 0; box-sizing: border-box }
  body { ${Object.entries(size).map(([k, v]) => `${k}: ${v}px`).join(';')}; position: relative; overflow: hidden; font: 28px/1.35 Archivo; -webkit-font-smoothing: antialiased }
  img { position: absolute }
  .shade { position: absolute; inset: 0 }
  main { position: absolute; inset: 0; padding: 58px 64px 56px; display: flex; flex-direction: column }
  .name { font-size: 34px; font-weight: 640; font-stretch: 112%; letter-spacing: -.015em }
  h1 { margin-top: auto; font-weight: 640; font-stretch: 125%; letter-spacing: -.035em; line-height: 1.02; text-wrap: balance }
  .note, .line { margin-top: 26px; text-wrap: balance }
  .note { max-width: 900px; font-size: 30px }
  .line { font-size: 38px; line-height: 1.25; max-width: 900px }
  .night { color: #f2f1f0; background: #0e0e0f }
  .night .shade { background: linear-gradient(78deg, #0e0e0ff2 8%, #0e0e0fb0 42%, #0e0e0f00 74%) }
  .night .note { color: #dddcdb }
  .day { color: #2a1512; background: #ffc27d }
  .day h1 { margin-top: 34px }
</style><body class="${card.scene}"><img src="/public/scenes/${card.scene}-wide-1920.webp"><div class="shade"></div><main>${card.html}</main>`

const wanted = process.argv.slice(2)
const browser = await chromium.launch()
const tab = await browser.newPage({ viewport: size, deviceScaleFactor: 2 })
let html = ''
await tab.route('http://card/**', (route) => {
  const { pathname } = new URL(route.request().url())
  return pathname === '/' ? route.fulfill({ contentType: 'text/html', body: html }) : route.fulfill({ path: root + pathname })
})
mkdirSync(`${root}public/share`, { recursive: true })
for (const card of cards.filter(({ name }) => !wanted.length || wanted.includes(name))) {
  html = page(card)
  await tab.goto('http://card/', { waitUntil: 'networkidle' })
  await tab.evaluate(async ([width, down]) => {
    await document.fonts.ready
    // Where the trail starts in the picture, as parts of its width and height.
    const [x, y] = [0.63, 0.43]
    const title = document.createRange()
    title.selectNodeContents(document.querySelector('h1'))
    const across = Math.max(title.getBoundingClientRect().right + 60, 800)
    const wide = Math.max(width, across / x)
    const left = Math.min(0, Math.max(across - x * wide, innerWidth - wide))
    Object.assign(document.querySelector('img').style, { width: `${wide}px`, left: `${left}px`, top: `${Math.min(0, down - (y * wide) / 1.6)}px` })
  }, card.view)
  // Drawn twice as large and made smaller, so the words and the contour lines stay fine.
  await sharp(await tab.screenshot())
    .resize(size.width, size.height, { kernel: 'lanczos3' })
    .jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(`${root}public/share/${card.name}.jpg`)
}
await browser.close()

const icon = readFileSync(`${root}app/icon.svg`)
const png = (side, art = icon) => sharp(art, { density: (72 * side) / 32 }).resize(side, side).png().toBuffer()
// Phones round the corners themselves.
writeFileSync(`${root}app/apple-icon.png`, await png(180, Buffer.from(String(icon).replace(' rx="6"', ''))))
writeFileSync(`${root}app/favicon.ico`, ico(await Promise.all([16, 32, 48].map(async (side) => [side, await png(side)]))))

/** An icon file is a short list of sizes, followed by the pictures themselves. */
function ico(pictures) {
  const head = Buffer.alloc(6 + 16 * pictures.length)
  head.writeUInt16LE(1, 2)
  head.writeUInt16LE(pictures.length, 4)
  let place = head.length
  pictures.forEach(([side, data], i) => {
    const at = 6 + 16 * i
    head.writeUInt8(side, at)
    head.writeUInt8(side, at + 1)
    head.writeUInt16LE(1, at + 4)
    head.writeUInt16LE(32, at + 6)
    head.writeUInt32LE(data.length, at + 8)
    head.writeUInt32LE(place, at + 12)
    place += data.length
  })
  return Buffer.concat([head, ...pictures.map(([, data]) => data)])
}
