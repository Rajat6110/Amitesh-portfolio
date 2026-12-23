import { expect, test, type Page } from '@playwright/test'
import { difference } from './pictures'

/** The test computer has no graphics card, so the tests ask for the live scene. Visitors without one get the pictures. */
const live = async (page: Page, name: 'night' | 'day' | 'summit' = 'night') => {
  await expect(page.locator('html')).toHaveAttribute('data-live', new RegExp(name), { timeout: 20_000 })
  await page.waitForFunction(() => [...document.querySelectorAll('[data-still]')].every((e) => getComputedStyle(e).opacity === '0' || !document.documentElement.dataset.live!.includes((e as HTMLElement).dataset.still!)))
}

for (const [device, width, height] of [['laptop', 1440, 900], ['tablet', 820, 1180], ['phone', 390, 844]] as const) {
  test(`the live mountain looks the same as the picture on a ${device}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    for (const [path, name] of [['/', 'night'], ['/personal', 'day']] as const) {
      await page.goto(`${path}?scene=still`, { waitUntil: 'networkidle' })
      const still = await page.screenshot()
      await expect(page.locator('.stage canvas')).toHaveCount(0)
      await page.goto(`${path}?scene=live`)
      await live(page, name)
      expect(await difference(still, await page.screenshot()), name).toBeLessThan(2)
    }
  })
}

test('the summit is the same in the picture and live', async ({ page }) => {
  const shots: Buffer[] = []
  for (const scene of ['still', 'live']) {
    await page.goto(`/?scene=${scene}`)
    if (scene === 'live') await live(page, 'summit')
    await page.locator('#contact').scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(600)
    shots.push(await page.screenshot())
  }
  // Clouds drift for a moment after scrolling, so this allows a little more.
  expect(await difference(shots[0]!, shots[1]!)).toBeLessThan(4)
})

test('a turning card leaves the rest of the page in one piece', async ({ page }) => {
  // Otherwise the browser splits the page at the card on every hover, and can lose half of the mountain while it does.
  await page.goto('/?scene=still')
  await page.addStyleTag({ content: '.leaning > li > * { transition-duration: 30s !important }' })
  const card = page.locator('.leaning > li').nth(2)
  await card.scrollIntoViewIfNeeded()
  const { x, y } = (await card.boundingBox())!
  await page.mouse.move(x - 8, y + 40)

  const devtools = await page.context().newCDPSession(page)
  let layers: string[] = []
  devtools.on('LayerTree.layerTreeDidChange', ({ layers: all = [] }) => {
    layers = all.filter((layer) => layer.drawsContent).map(({ width, height }) => `${Math.round(width)} x ${Math.round(height)}`)
  })
  await devtools.send('LayerTree.enable')
  await expect.poll(() => layers.length).toBeGreaterThan(0)
  await page.waitForTimeout(800)
  const before = [...layers]
  await page.mouse.move(x + 8, y + 40)
  await expect.poll(() => layers.length, 'the card has a layer of its own').toBeGreaterThan(before.length)
  const added = layers.filter((layer) => !before.includes(layer))
  expect(added).toHaveLength(1)
  expect(layers).toHaveLength(before.length + 1)
})

test('one canvas stays while the page changes', async ({ page }) => {
  await page.goto('/?scene=live')
  await live(page, 'day')
  await page.locator('.stage canvas').evaluate((canvas) => canvas.setAttribute('data-first', ''))
  const nav = page.getByRole('navigation', { name: 'Professional or personal' })
  await nav.getByRole('link', { name: 'Personal' }).click()
  await expect(page).toHaveURL(/\/personal$/)
  await page.goBack()
  await expect(page).toHaveURL(/scene=live$/)
  await expect(page.locator('.stage canvas[data-first]')).toHaveCount(1)
})

test('a computer without a graphics card keeps the still pictures and never loads the 3D code', async ({ page }) => {
  const asked: string[] = []
  page.on('request', (request) => asked.push(new URL(request.url()).pathname))
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveAttribute('data-live')
  expect(asked.filter((path) => path.startsWith('/terrain/') && !path.match(/\.(avif|webp|jpg|png)$/))).toEqual([])
})

test('visitors who prefer less motion keep the still pictures', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?scene=live', { waitUntil: 'networkidle' })
  await page.waitForTimeout(500)
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('[data-still=night] img')).toBeVisible()
})

test('turning on less motion later brings the pictures back', async ({ page }) => {
  await page.goto('/?scene=live')
  await live(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveAttribute('data-live')
})

test('without WebGL the page is complete and prints no error', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))
  page.on('pageerror', (error) => problems.push(error.message))
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto('/?scene=live', { waitUntil: 'networkidle' })
  await expect(page.locator('[data-still=night] img')).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
  expect(problems).toEqual([])
})

test('the pictures return when the graphics card gives up', async ({ page }) => {
  await page.goto('/?scene=live')
  await live(page)
  await page.locator('.stage canvas').evaluate((canvas: HTMLCanvasElement) => canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  await expect(page.locator('html')).not.toHaveAttribute('data-live')
  await expect(page.locator('[data-still=night] img')).toBeVisible()
})

test('a page without the mountain never shows it', async ({ page }) => {
  for (const path of ['/', '/personal', '/projects/aftermath']) {
    await page.goto(path)
    const open = await page.evaluate(() => {
      const solid = (element: Element | null): boolean => {
        for (let e = element; e; e = e.parentElement) {
          if (e.matches('[data-window]')) return true
          const colour = getComputedStyle(e).backgroundColor
          if (!/, 0(\.\d+)?\)$|transparent|\/ 0/.test(colour) && e !== document.documentElement) return true
        }
        return false
      }
      return [...document.querySelectorAll('main > *, main ~ *')].filter((e) => e.getBoundingClientRect().height > 0 && getComputedStyle(e).position !== 'fixed' && !solid(e)).map((e) => e.id || e.tagName)
    })
    expect(open, path).toEqual([])
  }
})

test('turning a phone keeps the mountain sharp and complete', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?scene=live')
  await live(page)
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect.poll(() => page.locator('.stage canvas').evaluate((c: HTMLCanvasElement) => c.width).catch(() => 0), { timeout: 20_000 }).toBe(1280)
  await live(page)
})
