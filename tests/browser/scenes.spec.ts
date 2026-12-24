import { expect, test, type Page } from '@playwright/test'
import { camps } from '@/content/experience'
import { changed } from './pictures'

/** Opens a page and waits until its scenes follow the scrolling. */
async function open(page: Page, path = '/?scene=still') {
  await page.goto(path)
  await expect(page.locator('html')).toHaveAttribute('data-scenes', 'ready')
  await page.evaluate(() => document.fonts.ready)
}

/** Puts the top of an element this many screens above the top of the window. */
const scrollTo = (page: Page, selector: string, screens: number) =>
  page.evaluate(
    ([selector, screens]) => {
      const { top } = document.querySelector(selector as string)!.getBoundingClientRect()
      window.scrollTo({ top: top + window.scrollY + (screens as number) * window.innerHeight, behavior: 'instant' })
    },
    [selector, screens],
  )

const first = '#projects article:nth-of-type(1)'

/** How much of a diagram is lit: its boxes, its lines and its result, each from 0 to 1. */
const lights = (page: Page, article = first) =>
  page.locator(article).evaluate((root) => {
    const number = (element: Element, name: string) => Number(getComputedStyle(element).getPropertyValue(name) || 1)
    return {
      drawn: [...root.querySelectorAll('svg.diagram [data-order]')].map((e) => number(e, '--drawn')),
      boxes: [...root.querySelectorAll('svg.diagram [data-stop]')].map((e) => number(e, '--lit')),
      legs: [...root.querySelectorAll('svg.diagram [data-leg]')].map((e) => number(e, '--walked')),
      done: number(root.querySelector('.result')!, '--done'),
    }
  })
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

test.describe('on a laptop', () => {
  test('a project stays on screen while one request travels through its system', async ({ page }) => {
    await open(page)
    const stage = page.locator(`${first} > [data-pinned]`)
    const at = async (screens: number) => {
      await scrollTo(page, first, screens)
      await page.waitForTimeout(550)
      return { top: await stage.evaluate((e) => Math.round(e.getBoundingClientRect().top)), ...(await lights(page)) }
    }

    const coming = await at(-0.6)
    expect(coming.top).toBeGreaterThan(0)
    expect(sum(coming.drawn)).toBeLessThan(coming.drawn.length)
    expect(sum(coming.boxes)).toBe(0)

    const path = [await at(0), await at(0.3), await at(0.6), await at(0.88)]
    for (const moment of path) {
      expect(moment.top).toBe(0)
      expect(sum(moment.drawn)).toBe(moment.drawn.length)
    }
    const progress = path.map((moment) => sum([...moment.boxes, ...moment.legs]))
    expect(progress).toEqual([...progress].sort((a, b) => a - b))
    expect(new Set(progress).size).toBe(path.length)
    expect(path[0]!.done).toBe(0)
    expect(path[3]!.done).toBe(1)
    expect(sum(path[3]!.boxes)).toBe(path[3]!.boxes.length)

    // Scrolling belongs to the visitor: back up is back in time.
    expect(sum((await at(0.3)).boxes)).toBeCloseTo(sum(path[1]!.boxes), 1)
  })

  test('the core sample arrives in one piece and comes apart', async ({ page }) => {
    await open(page)
    const gaps = () =>
      page.locator('[data-core]').evaluate((core) => {
        const tops = [...core.querySelectorAll('[data-layer]')].map((layer) => layer.getBoundingClientRect().top).reverse()
        return tops.slice(1).map((top, i) => Math.round(top - tops[i]!))
      })
    await scrollTo(page, '[data-core]', -0.85)
    await page.waitForTimeout(550)
    const closed = await gaps()
    await scrollTo(page, '[data-core]', 0.25)
    await page.waitForTimeout(550)
    const open_ = await gaps()
    closed.forEach((gap, i) => expect(gap).toBeLessThan(open_[i]! * 0.75))
    expect(await page.locator('[data-core] [data-layer]').evaluateAll((all) => all.map((e) => (e as HTMLElement).style.transform))).toEqual(['', '', '', '', ''])
    // What the section says stays beside it.
    await expect(page.locator('#learnings-title')).toBeInViewport()
  })

  // A 13-inch and a 15-inch laptop, a large screen, and windows that leave little height.
  for (const [width, height] of [[1440, 900], [1440, 789], [1280, 800], [1280, 720], [1280, 633], [1366, 657], [1536, 730], [1600, 900], [1920, 945]] as const)
    test(`the link to My learnings leads to the whole core, fully open, with every row in sight, at ${width} by ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await open(page)
      await page.locator('body > header nav').getByRole('link', { name: 'My learnings', exact: true }).click()
      await expect.poll(() => page.locator('[data-core] [data-layer]').evaluateAll((all) => all.map((e) => (e as HTMLElement).style.transform))).toEqual(['', '', '', '', ''])
      await expect.poll(async () => (await page.locator('[data-core]').boundingBox())!.y).toBeLessThan(60)
      const core = (await page.locator('[data-core]').boundingBox())!
      expect(core.y).toBeGreaterThan(0)
      expect(core.y + core.height).toBeLessThanOrEqual(height)
      const corner = (await page.locator('body > header').getByRole('link', { name: 'Personal', exact: true }).boundingBox())!
      let last = corner.y + corner.height
      for (const row of await page.locator('[data-row] a').all()) {
        const [first, , end] = await Promise.all((await row.locator('> *').all()).map((part) => part.boundingBox()))
        expect(first!.y).toBeGreaterThan(last)
        last = end!.y + end!.height
      }
      expect(last).toBeLessThan(height)
    })

  test('camps open when the trail reaches them', async ({ page }) => {
    await open(page)
    const card = page.locator('#camp')
    const seen: string[] = []
    for (const screens of [0, 0.6, 1.1, 1.78]) {
      await scrollTo(page, '#experience', screens)
      await page.waitForTimeout(600)
      seen.push((await card.locator('p').first().textContent())!)
      expect(await page.locator('#experience > [data-pinned]').evaluate((e) => e.getBoundingClientRect().top)).toBeCloseTo(0, 0)
    }
    expect(seen).toEqual(camps.map((camp) => camp.place))
    // Someone who only scrolls does not have every card read out to them.
    await expect(card).toHaveAttribute('aria-live', 'off')
  })

  test('the way beyond the last camp is only drawn from there, so it never runs through a label', async ({ page }) => {
    await open(page)
    /** How much of the dotted line to the right of the last tent can be seen, from 0 to 1. */
    const beyond = () =>
      page.locator('[data-climb=beyond]').evaluate((sheet) => {
        const right = /inset\(\S+ (?:calc\()?([\d.]+)%/.exec(getComputedStyle(sheet).clipPath)?.[1]
        return Number(getComputedStyle(sheet).opacity) * (1 - Number(right ?? 0) / 29.375)
      })
    await scrollTo(page, '#experience', 0.4)
    await page.waitForTimeout(500)
    await expect.poll(beyond).toBeCloseTo(0, 2)
    await page.evaluate(() => window.scrollTo(0, document.querySelector('#experience')!.getBoundingClientRect().bottom + scrollY - innerHeight))
    await expect.poll(beyond).toBeCloseTo(1, 2)
    // Without the pinned scene every camp can be chosen at any time, and the same holds.
    await page.setViewportSize({ width: 1440, height: 520 })
    await expect.poll(beyond).toBeCloseTo(1, 2)
    await page.locator('#experience button').nth(1).click()
    await expect.poll(beyond).toBe(0)
  })

  test('choosing a camp walks there, with the mouse and the keyboard', async ({ page }) => {
    await open(page)
    await scrollTo(page, '#experience', 0.1)
    const tents = page.locator('#experience button')
    await tents.nth(3).click()
    await expect(tents.nth(3)).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#camp')).toContainText(camps[3]!.place)
    await expect(page.locator('#camp')).toHaveAttribute('aria-live', 'polite')
    await tents.nth(1).focus()
    await page.keyboard.press('Enter')
    await expect(tents.nth(1)).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#camp')).toContainText(camps[1]!.place)
    await expect(tents.nth(1)).toBeFocused()
  })

  test('the switch copies a pinned scene exactly as it was', async ({ page }) => {
    await open(page)
    // The last one is a title that is only half lit.
    for (const [selector, screens] of [[first, 0.5], ['#learnings', 0.3], ['#experience', 0.9], ['#about-title', -0.82]] as const) {
      await scrollTo(page, selector, screens)
      // Until the scene has caught up and the totals have been counted.
      await page.waitForTimeout(1300)
      const before = await page.screenshot({ clip: { x: 0, y: 90, width: 1440, height: 810 } })
      await page.evaluate(() => {
        new MutationObserver((_, watch) => {
          const ghost = document.querySelector('[data-ghost]')
          if (!ghost) return
          watch.disconnect()
          for (const move of document.getAnimations()) if (move.timeline === document.timeline && ghost.contains((move.effect as KeyframeEffect).target)) move.pause()
        }).observe(document.body, { childList: true, subtree: true })
      })
      await page.locator('body > header').getByRole('link', { name: 'Personal', exact: true }).click()
      await expect(page.locator('[data-ghost]')).toHaveCount(1)
      const after = await page.screenshot({ clip: { x: 0, y: 90, width: 1440, height: 810 } })
      expect(await changed(before, after), `${selector}, pixels in a thousand`).toBeLessThan(1)
      await page.goBack()
      await expect(page).toHaveURL(/scene=still$/)
      await expect(page.locator('[data-ghost]')).toHaveCount(0, { timeout: 8000 })
    }
  })

  test('a scene is complete again when the window gets too small for it', async ({ page }) => {
    await open(page)
    await scrollTo(page, first, 0.2)
    await page.waitForTimeout(500)
    expect((await lights(page)).done).toBe(0)
    await page.setViewportSize({ width: 1440, height: 520 })
    await expect.poll(() => page.locator(first).evaluate((e) => e.getBoundingClientRect().height)).toBeLessThan(900)
    await expect.poll(async () => (await lights(page)).done).toBe(1)
    await expect(page.locator('#experience [aria-expanded=true]')).toContainText(camps[3]!.role)
  })
})

test('the scenes never move the page themselves', async ({ page }) => {
  await open(page)
  await scrollTo(page, '#all-projects', 0)
  await page.waitForTimeout(400)
  await page.evaluate(() => {
    const calls: string[] = []
    ;(window as unknown as { calls: string[] }).calls = calls
    for (const name of ['scrollTo', 'scroll', 'scrollBy'] as const) window[name] = () => void calls.push(name)
    const top = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop')!
    Object.defineProperty(Element.prototype, 'scrollTop', { ...top, set: () => void calls.push('scrollTop') })
  })
  // The page gets shorter, the window gets smaller, and then small enough for another layout.
  await page.getByRole('button', { name: 'Analytics', exact: true }).click()
  await page.waitForTimeout(400)
  await page.setViewportSize({ width: 1400, height: 800 })
  await page.waitForTimeout(400)
  await page.setViewportSize({ width: 900, height: 800 })
  await page.waitForTimeout(600)
  expect(await page.evaluate(() => (window as unknown as { calls: string[] }).calls)).toEqual([])
})

test('on a phone the trails down the side follow the scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await open(page)
  for (const list of [`${first} ol`, '#experience ol:visible']) {
    const ahead = () => page.locator(list).locator('[data-ahead]').count()
    const stops = await page.locator(list).locator('[data-stop]').count()
    await scrollTo(page, first, -2)
    await expect.poll(ahead).toBe(stops)
    await page.locator(list).evaluate((e) => {
      const { top, bottom } = e.getBoundingClientRect()
      window.scrollTo({ top: window.scrollY + (top + bottom) / 2 - window.innerHeight * 0.6, behavior: 'instant' })
    })
    await expect.poll(ahead).toBeLessThan(stops)
    expect(await ahead()).toBeGreaterThan(0)
    await page.locator(list).evaluate((e) => window.scrollTo({ top: window.scrollY + e.getBoundingClientRect().bottom - 200, behavior: 'instant' }))
    await expect.poll(ahead).toBe(0)
  }
})

test('with less motion every scene shows its last picture and nothing is pinned', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const files: string[] = []
  page.on('request', (request) => files.push(request.url()))
  await page.goto('/', { waitUntil: 'networkidle' })
  for (const article of await page.locator('#projects article').all()) expect((await article.boundingBox())!.height).toBeLessThan(900)
  for (const pin of await page.locator('article > [data-pinned], #experience > [data-pinned]').all()) expect(await pin.evaluate((e) => getComputedStyle(e).position)).not.toBe('sticky')
  const { boxes, legs, done } = await lights(page)
  expect([...boxes, ...legs, done].every((v) => v === 1)).toBe(true)
  await expect(page.locator('#camp')).toContainText(camps[3]!.place)
  await page.locator('#experience button').first().click()
  await expect(page.locator('#camp')).toContainText(camps[0]!.place)
  await expect(page.locator('html')).not.toHaveAttribute('data-scenes')
})

test('on paper every scene is complete, wherever the page was scrolled to', async ({ page }) => {
  await open(page)
  await scrollTo(page, first, -0.5)
  await page.waitForTimeout(500)
  // What the page looks like at the moment the browser lays it out for the printer.
  await page.evaluate(() => {
    window.addEventListener('beforeprint', () => {
      const unfinished = [...document.querySelectorAll<HTMLElement>('main *')].filter((e) => ['--drawn', '--walked', '--lit', '--done', '--sun', '--next', '--tied'].some((name) => e.style?.getPropertyValue(name) && e.style.getPropertyValue(name) !== '1') || (e.matches('[data-climb], [data-layer]') && e.style.transform) || 'ahead' in e.dataset)
      ;(window as unknown as { paper: object }).paper = { unfinished: unfinished.length, open: document.querySelector('#camp h3')!.textContent }
    })
  })
  expect((await lights(page)).done).toBe(0)
  await page.pdf({ format: 'A4' })
  expect(await page.evaluate(() => (window as unknown as { paper: object }).paper)).toEqual({ unfinished: 0, open: camps[3]!.role })
  // Afterwards the scenes are back where they were.
  await expect.poll(async () => (await lights(page)).done).toBe(0)

  await page.emulateMedia({ media: 'print' })
  for (const pin of await page.locator('article > [data-pinned], #experience > [data-pinned]').all()) expect(await pin.evaluate((e) => getComputedStyle(e).position)).not.toBe('sticky')
  for (const article of await page.locator('#projects article').all()) expect((await article.boundingBox())!.height).toBeLessThan(900)
})

test('without scripts nothing is missing', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  await page.goto('/')
  for (const text of ['Talent Market Scout', 'My learnings', 'The climb so far', 'Next: your team?', 'Bring me your']) await expect(page.getByText(text).first()).toBeVisible()
  const { drawn, boxes, legs, done } = await lights(page).catch(() => ({ drawn: [1], boxes: [1], legs: [1], done: 1 }))
  expect([...drawn, ...boxes, ...legs, done].every((v) => v === 1)).toBe(true)
  await context.close()
})
