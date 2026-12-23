// Opens the scene in headless Chromium and hands back a function that takes pictures of it.
import { createReadStream, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const require = createRequire(import.meta.url)
const root = fileURLToPath(new URL('../../', import.meta.url))

export async function openStage(entry = 'scripts/stills/page.ts') {
  const { chromium } = require('playwright')
  const bundle = await build({ entryPoints: [root + entry], bundle: true, write: false, format: 'esm', target: 'es2022', loader: { '.json': 'json' } })
  const script = bundle.outputFiles[0].text
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://stage').pathname
    if (path === '/') return res.setHeader('content-type', 'text/html').end('<!doctype html><style>body{margin:0}canvas{display:block}</style><canvas></canvas><script type="module" src="/page.js"></script>')
    if (path === '/page.js') return res.setHeader('content-type', 'text/javascript').end(script)
    // Finished files first, then what the build steps left behind.
    const file = ['public', '.cache'].map((folder) => `${root}${folder}${path}`).find((f) => existsSync(f))
    if (/^\/(terrain|rock)\/[\w.-]+$/.test(path) && file) return createReadStream(file).pipe(res)
    res.statusCode = 404
    res.end()
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const page = await browser.newPage()
  const problems = []
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()))
  page.on('pageerror', (e) => problems.push(String(e)))
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  await page.waitForFunction(() => 'renderStill' in window)

  return {
    problems,
    async shoot(shot, quality = 'final') {
      await page.evaluate(([s, q]) => window.renderStill(s, q), [shot, quality])
      const url = await page.evaluate(async () => {
        const blob = await new Promise((done) => document.querySelector('canvas').toBlob(done, 'image/png'))
        const bytes = new Uint8Array(await blob.arrayBuffer())
        let text = ''
        for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
        return btoa(text)
      })
      return Buffer.from(url, 'base64')
    },
    async close() {
      await browser.close()
      server.close()
    },
  }
}
