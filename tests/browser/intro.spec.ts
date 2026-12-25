import { expect, test, type Page, type Route } from '@playwright/test'
import { roles } from '../../content/roles'
import { published } from '../../playwright.config'
import { changed, difference, shifted } from './pictures'

// The site with the samples has no intro, so that all the other tests can start at once.
test.use({ baseURL: published, viewport: { width: 960, height: 600 } })

const skip = (page: Page) => page.getByRole('button', { name: 'Skip intro' })
const headline = (page: Page) => page.getByRole('heading', { level: 1 })
const over = (page: Page, timeout = 40_000) => expect(page.locator('html')).not.toHaveAttribute('data-intro', /./, { timeout })

/** Styles that the intro forgot to take back. */
const leftovers = (page: Page) =>
  page.locator('[data-role], [data-arrive], [data-wordmark]').evaluateAll((all) => all.map((e) => ['opacity', 'transform', '--shell'].map((name) => (e as HTMLElement).style.getPropertyValue(name)).join('')).filter(Boolean))

type Box = [left: number, top: number, right: number, bottom: number]
type Frame = { phase: string; name: Box | null; labels: (Box | null)[]; buttons: Box[]; headline: number }

/** Writes down where every word is, in every frame of the intro. */
const record = (page: Page) =>
  page.addInitScript(() => {
    const frames: Frame[] = []
    Object.assign(window, { frames })
    const words = (element: Element): Box => {
      const range = document.createRange()
      range.selectNodeContents(element)
      const { left, top, right, bottom } = range.getBoundingClientRect()
      return [left, top, right, bottom]
    }
    const shown = (element: Element | null) => (element?.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ? words(element) : null)
    const note = () => {
      const phase = document.documentElement?.dataset.intro
      if (phase && document.querySelector('[data-role]'))
        frames.push({
          phase,
          name: shown(document.querySelector('[data-title]')),
          labels: [...document.querySelectorAll('[data-label]')].map(shown),
          buttons: [...document.querySelectorAll('[data-role]')].map(words),
          headline: Number(getComputedStyle(document.querySelector('h1')!).opacity),
        })
      requestAnimationFrame(note)
    }
    requestAnimationFrame(note)
  })
const recorded = (page: Page) => page.evaluate(() => (window as unknown as { frames: Frame[] }).frames)

for (const [screen, width, height] of [
  ['laptop', 960, 600],
  ['phone', 390, 844],
] as const) {
  test(`tells the whole story on a ${screen} and ends on the home screen`, async ({ page, browser }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width, height })
    await record(page)
    await page.goto('/?scene=live')
    await expect(skip(page)).toBeVisible()
    await over(page, 70_000)
    const frames = await recorded(page)
    expect([...new Set(frames.map((f) => f.phase))]).toEqual(['dots', 'play', 'land'])

    const play = frames.filter((f) => f.phase === 'play')
    // The roles light up one after the other, and at sunrise the name joins them.
    const count = play.map((f) => f.labels.filter(Boolean).length)
    expect(count[0]).toBe(0)
    expect(count).toEqual([...count].sort((a, b) => a - b))
    expect(new Set(count).size).toBeGreaterThan(3)
    const last = play.at(-1)!
    expect(last.labels.every(Boolean)).toBe(true)
    expect(last.name).not.toBeNull()
    expect(play.find((f) => f.name)!.labels.every(Boolean)).toBe(true)

    // Every word is on the screen and none covers another.
    for (const { name, labels } of play) {
      const boxes = [name, ...labels].filter((b) => b !== null)
      for (const [i, a] of boxes.entries()) {
        expect(Math.min(a[0], a[1], width - a[2], height - a[3])).toBeGreaterThanOrEqual(0)
        for (const b of boxes.slice(i + 1)) expect(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]).toBe(false)
      }
    }

    // The labels become the buttons: the same words, with no jump at the hand-over.
    const first = frames.find((f) => f.phase === 'land')!
    roles.forEach((_, i) => {
      const [label, button] = [last.labels[i]!, first.buttons[i]!]
      expect((button[2] - button[0]) / (label[2] - label[0])).toBeGreaterThan(0.95)
      expect((button[2] - button[0]) / (label[2] - label[0])).toBeLessThan(1.01)
      expect(Math.hypot(label[0] - button[0], label[1] - button[1])).toBeLessThan(25)
    })

    // On the way, no name covers another.
    for (const { buttons } of frames.filter((f) => f.phase === 'land'))
      for (const [i, a] of buttons.entries())
        for (const b of buttons.slice(i + 1)) {
          const [across, down] = [Math.min(a[2], b[2]) - Math.max(a[0], b[0]), Math.min(a[3], b[3]) - Math.max(a[1], b[1])]
          // The letters are not as tall as their line.
          expect(across > 2 && down > 0.3 * (a[3] - a[1])).toBe(false)
        }

    // Nothing is left behind, and the page looks like it does for someone who has been here before.
    await expect(skip(page)).toHaveCount(0)
    await expect(page.locator('[data-title]')).toHaveCount(0)
    expect(await leftovers(page)).toEqual([])
    const again = await browser.newPage({ viewport: { width, height } })
    await again.goto('/?scene=live&intro=off')
    await expect(again.locator('html')).toHaveAttribute('data-live', /night/, { timeout: 20_000 })
    await page.waitForTimeout(700)
    await again.waitForTimeout(700)
    expect(await difference(await page.screenshot(), await again.screenshot())).toBeLessThan(1)
    await again.close()

    // And it is there again after a refresh.
    await page.reload({ waitUntil: 'commit' })
    await expect(page.locator('html')).toHaveAttribute('data-intro', 'play', { timeout: 20_000 })
  })
}

test('plays on every refresh, wherever the page was', async ({ page }) => {
  const html = page.locator('html')
  const top = () => page.evaluate(() => scrollY)
  await page.goto('/?scene=live')
  for (const time of ['first', 'second']) {
    await skip(page).click()
    await over(page, 1500)
    await page.mouse.wheel(0, 3000)
    await expect.poll(top, time).toBeGreaterThan(2000)
    await page.reload()
    // It starts at the top, plays, and is not ended by the browser on its way back down.
    await expect(html).toHaveAttribute('data-intro', 'play', { timeout: 20_000 })
    await page.waitForTimeout(600)
    await expect(html).toHaveAttribute('data-intro', 'play')
    expect(await top()).toBe(0)
  }
})

test('a link to a section leads there, and a refresh plays the intro', async ({ page }) => {
  await page.goto('/?role=ds&scene=live#skills')
  await expect(page.locator('#skills')).toBeInViewport()
  await expect(skip(page)).toHaveCount(0)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'play', { timeout: 20_000 })
  await skip(page).click()
  await over(page, 1500)
  // It ends on the home screen, with everything else as it was.
  await expect(headline(page)).toBeInViewport()
  await expect(page).toHaveURL(/\/\?role=ds&scene=live$/)
  await expect(page.getByRole('button', { name: 'Data Scientist' })).toHaveAttribute('aria-pressed', 'true')
})

test('someone who comes back with the back button goes on where they were', async ({ page }) => {
  await page.goto('/?scene=live')
  await skip(page).click()
  await over(page, 1500)
  await page.mouse.wheel(0, 2500)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1500)
  await page.waitForTimeout(500)
  await page.goto('/projects/urbanflow')
  await page.goBack({ waitUntil: 'commit' })
  await expect(page.locator('html')).not.toHaveAttribute('data-intro', /./)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1500)
})

const exits: [string, (page: Page) => Promise<unknown>][] = [
  ['the button', (page) => skip(page).click()],
  ['Escape', (page) => page.keyboard.press('Escape')],
  ['scrolling', (page) => page.mouse.wheel(0, 200)],
  ['tabbing into the page', (page) => page.locator('#content a').first().focus()],
]
for (const [way, act] of exits) {
  test(`ends at once with ${way}`, async ({ page }) => {
    await page.goto('/?scene=live')
    await expect(page.locator('html')).toHaveAttribute('data-intro', 'play', { timeout: 20_000 })
    await act(page)
    await over(page, 1500)
    await expect(skip(page)).toHaveCount(0, { timeout: 3000 })
    await expect(headline(page)).toBeVisible()
    expect(await leftovers(page)).toEqual([])
    if (way === 'scrolling') await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100)
  })
}

test('the first thing the keyboard reaches is the way out', async ({ page }) => {
  await page.goto('/?scene=live')
  await page.keyboard.press('Tab')
  await expect(skip(page)).toBeFocused()
  await page.keyboard.press('Enter')
  await over(page, 1500)
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to the content' })).toBeFocused()
})

test('Skip works before the scripts of the page have loaded', async ({ page }) => {
  await page.route('**/*.js', () => {})
  await page.goto('/', { waitUntil: 'commit' })
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'dots')
  await skip(page).click()
  await over(page, 500)
  await expect(skip(page)).toBeHidden()
  await expect(headline(page)).toBeVisible()
})

test('goes home when the shape of the mountain never arrives', async ({ page }) => {
  await page.route('**/terrain/**', () => {})
  await page.goto('/?scene=live', { waitUntil: 'commit' })
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'dots')
  await page.waitForTimeout(2500)
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'dots')
  await over(page, 6000)
})

/** The code of the 3D scene, by the only words that nobody else has. */
const holdScene = (page: Page, answer: (route: Route) => unknown) =>
  page.route('**/_next/static/chunks/*.js', async (route) => {
    const response = await route.fetch()
    const body = await response.text()
    if (body.includes('THREE.Clock')) return answer(route)
    await route.fulfill({ response, body })
  })

const phases = (page: Page) => recorded(page).then((frames) => [...new Set(frames.map((f) => f.phase))])
/** Every role and the name have been on the screen, and nothing is left behind. */
async function toldEverything(page: Page) {
  await over(page, 40_000)
  expect(await phases(page)).toEqual(['dots', 'play', 'land'])
  const last = (await recorded(page)).filter((f) => f.phase === 'play').at(-1)!
  expect(last.labels.every(Boolean)).toBe(true)
  expect(last.name).not.toBeNull()
  await expect(skip(page)).toHaveCount(0)
  await expect(page.locator('[data-sketch]')).toHaveCount(0)
  expect(await leftovers(page)).toEqual([])
}

for (const [screen, width, height] of [['laptop', 1280, 720], ['phone', 390, 844]] as const)
  test(`plays without a graphics card on a ${screen}`, async ({ page }) => {
    test.setTimeout(60_000)
    await page.setViewportSize({ width, height })
    await record(page)
    // Without ?scene=live, this browser counts as a computer that has none.
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-intro', 'play', { timeout: 5000 })
    await expect(page.locator('[data-sketch]')).toBeVisible()
    await toldEverything(page)
    await expect(page.locator('[data-still=night] img')).toBeVisible()
  })

test('plays when the 3D code cannot be loaded, and when it takes too long', async ({ page }) => {
  test.setTimeout(60_000)
  await record(page)
  await holdScene(page, (route) => route.abort())
  await page.goto('/?scene=live')
  await toldEverything(page)
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  await holdScene(page, () => {})
  await page.reload({ waitUntil: 'commit' })
  await toldEverything(page)
})

test('goes on when the graphics card gives up in the middle', async ({ page }) => {
  test.setTimeout(60_000)
  await record(page)
  await page.goto('/?scene=live')
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'play', { timeout: 20_000 })
  await page.waitForTimeout(1500)
  await page.locator('.stage canvas').evaluate((canvas: HTMLCanvasElement) => canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  await expect(page.locator('[data-sketch]')).toBeVisible()
  await toldEverything(page)
})

test('goes home at once on a computer that cannot draw it', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto('/')
  await over(page, 2500)
  await expect(headline(page)).toBeVisible()
  await expect(skip(page)).toHaveCount(0)
})

for (const [where, path] of [
  ['a link to a section', '/#projects'],
  ['the personal side', '/personal'],
  ['a case study', '/projects/urbanflow'],
  ['the still pictures', '/?scene=still'],
] as const) {
  test(`stays out of the way of ${where}`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'commit' })
    await expect(page.locator('main h1, main h2').first()).toBeAttached()
    await expect(page.locator('html')).not.toHaveAttribute('data-intro', /./)
    await page.waitForLoadState('load')
    await expect(skip(page)).toHaveCount(0)
  })
}

test('never plays when someone asked for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?intro=play', { waitUntil: 'commit' })
  await expect(headline(page)).toBeVisible()
  await expect(page.locator('html')).not.toHaveAttribute('data-intro', /./)
})

test('does not make the page wait: the largest paint is the headline, not the name at the end', async ({ page }) => {
  test.setTimeout(60_000)
  await page.setViewportSize({ width: 700, height: 640 })
  await page.addInitScript(() => {
    const paints: string[] = []
    Object.assign(window, { paints })
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const { element } = entry as PerformanceEntry & { element?: Element }
        paints.push(element?.closest('[data-title]') ? 'the name' : (element?.closest('section')?.getAttribute('aria-labelledby') ?? 'something else'))
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true })
  })
  await page.goto('/?scene=live')
  await over(page)
  await page.waitForTimeout(300)
  const paints = await page.evaluate(() => (window as unknown as { paints: string[] }).paints)
  expect([...new Set(paints)]).toEqual(['hero-title'])
})

test('the scene takes over the first data points unseen', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>((done) => (release = done))
  await page.route('**/terrain/**', async (route) => {
    await held
    await route.continue()
  })
  await page.clock.install()
  await page.goto('/?scene=live')
  await page.waitForTimeout(1000)
  const drawnByThePage = await page.screenshot()
  // From here on, time only moves by hand.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 50)
  release()
  const phase = () => page.evaluate(() => document.documentElement.dataset.intro)
  while ((await phase()) === 'dots') {
    await page.clock.runFor(17)
    await page.waitForTimeout(20)
  }
  expect(await phase()).toBe('play')
  const drawnByTheScene = await page.screenshot()
  // Only the soft edges of the dots are drawn a little differently. Dots that jump by a single pixel would show.
  const [taken, moved] = await Promise.all([changed(drawnByThePage, drawnByTheScene), shifted(drawnByThePage).then((picture) => changed(drawnByThePage, picture))])
  expect(taken).toBeLessThan(moved / 2)
})

const pathOf = (url: string) => new URL(url).pathname

test('asks for the mountain at once, while the scripts of the page are still loading', async ({ page }) => {
  const asked: string[] = []
  page.on('request', (request) => asked.push(pathOf(request.url())))
  let release = () => {}
  const held = new Promise<void>((done) => (release = done))
  // The scripts of the page itself. What it asks for ahead of time is not in this list.
  const html = await (await page.request.get('/')).text()
  const own = [...html.matchAll(/<script src="([^"]+)"/g)].map((match) => match[1]!)
  await page.route('**/_next/static/chunks/*.js', async (route) => {
    if (own.includes(pathOf(route.request().url()))) await held
    await route.continue()
  })
  await page.goto('/?scene=live', { waitUntil: 'commit' })
  await expect.poll(() => asked.filter((path) => path.startsWith('/terrain/')).length).toBe(1)
  await expect.poll(() => asked.filter((path) => path.startsWith('/rock/')).length).toBe(1)
  await expect.poll(() => asked.filter((path) => path.endsWith('.js') && !own.includes(path)).length).toBeGreaterThan(1)
  release()
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'play', { timeout: 20_000 })
  // Nothing was loaded for nothing, and nothing twice.
  expect(asked.filter((path) => path.startsWith('/terrain/'))).toHaveLength(1)
  expect(asked.filter((path) => path.startsWith('/rock/'))).toHaveLength(1)
  const scripts = asked.filter((path) => path.endsWith('.js') && !own.includes(path) && !path.includes('worker'))
  expect(new Set(scripts).size).toBe(scripts.length)
})

test('starts before the picture of the rock is there, and waits for it at sunrise', async ({ page }) => {
  test.setTimeout(90_000)
  let release = () => {}
  const held = new Promise<void>((done) => (release = done))
  await page.route('**/rock/night-*', async (route) => {
    await held
    await route.continue()
  })
  await page.goto('/?scene=live')
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'play', { timeout: 20_000 })
  release()
  await over(page, 70_000)
  await expect(page.locator('html')).toHaveAttribute('data-live', /night/)
})

test('goes to the home screen when the picture of the rock never comes', async ({ page }) => {
  test.setTimeout(90_000)
  await page.route('**/rock/night-*', (route) => route.abort())
  await page.goto('/?scene=live')
  await over(page, 30_000)
  await expect(headline(page)).toBeVisible()
})

test('asks for nothing ahead of time when it does not play', async ({ page }) => {
  for (const path of ['/personal', '/?intro=off', '/?scene=still']) {
    await page.goto(path, { waitUntil: 'commit' })
    expect(await page.evaluate(() => 'early' in window), path).toBe(false)
  }
})
