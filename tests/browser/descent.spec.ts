import { expect, test, type Page } from '@playwright/test'

/** The map in About: real gradient descent that a visitor can start anywhere. */
const map = '[data-descent] svg[role=img]'

/** How many of its steps the walk shows, how many there are, and where it starts, in shares of the map. */
const walk = (page: Page) =>
  page.locator(map).evaluate((svg) => {
    const steps = [...svg.querySelectorAll('[data-step]')]
    const sheet = svg.getBoundingClientRect()
    const first = steps[0]!.getBoundingClientRect()
    return {
      shown: steps.filter((step) => getComputedStyle(step).opacity === '1').length,
      all: steps.length,
      from: [(first.x + first.width / 2 - sheet.x) / sheet.width, (first.y + first.height / 2 - sheet.y) / sheet.height],
    }
  })

/** Presses the map at a place given in shares of its width and height. */
async function press(page: Page, x: number, y: number) {
  const { width, height } = (await page.locator(map).boundingBox())!
  await page.locator(map).click({ position: { x: width * x, y: height * y } })
}
const finished = (page: Page) => expect.poll(async () => { const { shown, all } = await walk(page); return shown / all }, { timeout: 8000 }).toBe(1)
const says = (page: Page) => page.locator('[data-descent] [role=status]')

test('the walk begins when the map is seen, and takes one step after the other', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 700 })
  await page.goto('/?scene=still')
  await expect.poll(async () => (await walk(page)).shown).toBe(1)
  await page.locator(map).scrollIntoViewIfNeeded()
  await expect.poll(async () => (await walk(page)).shown).toBeGreaterThan(2)
  expect((await walk(page)).shown).toBeLessThan((await walk(page)).all)
  await finished(page)
  await expect(page.locator(map).getByText('Lowest point')).toBeVisible()
  await expect(says(page)).toContainText('23 steps')
})

test('a visitor can start anywhere, and learns whether it found the lowest point or got stuck', async ({ page }) => {
  await page.goto('/?scene=still')
  for (const [x, y, result, label] of [
    [0.9, 0.16, /to the lowest point/, 'Lowest point'],
    [0.1, 0.86, /smaller valley/, 'Stuck here'],
    [0.7, 0.93, /to the lowest point/, 'Lowest point'],
  ] as const) {
    await press(page, x, y)
    const { from } = await walk(page)
    expect(from[0]).toBeCloseTo(x, 1.5)
    expect(from[1]).toBeCloseTo(y, 1.5)
    await finished(page)
    await expect(says(page)).toContainText(result)
    await expect(page.locator(map).getByText(label)).toBeVisible()
  }
})

test('it counts the steps while it walks', async ({ page }) => {
  await page.goto('/?scene=still')
  await page.locator(map).scrollIntoViewIfNeeded()
  await finished(page)
  await press(page, 0.9, 0.16)
  const seen: number[] = []
  await expect(async () => {
    const text = await says(page).innerText()
    const so = /^(\d+) steps so far/.exec(text)
    if (so) seen.push(Number(so[1]))
    expect(text).toContain('to the lowest point')
  }).toPass({ intervals: [60], timeout: 8000 })
  expect(new Set(seen).size).toBeGreaterThan(3)
  expect(seen).toEqual([...seen].sort((a, b) => a - b))
})

test('the words at the end of a walk do not lie on it', async ({ page }) => {
  await page.goto('/?scene=still')
  for (const [x, y] of [[0.7, 0.93], [0.9, 0.16], [0.02, 0.5], [0.6, 0.98], [0.35, 0.95]] as const) {
    await press(page, x, y)
    await finished(page)
    const covered = await page.locator(map).evaluate((svg) => {
      const words = [...svg.querySelectorAll('text')].at(-1)!.getBoundingClientRect()
      const line = svg.querySelector('[data-trail]') as SVGPolylineElement
      const matrix = line.getScreenCTM()!
      const length = line.getTotalLength()
      const points = Array.from({ length: 400 }, (_, i) => line.getPointAtLength((i / 399) * length).matrixTransform(matrix))
      return points.filter((p) => p.x > words.left && p.x < words.right && p.y > words.top && p.y < words.bottom).length / 400
    })
    // It may pass behind a corner of the words, never lengthwise.
    expect(covered, `from ${x}, ${y}`).toBeLessThan(0.06)
  }
})

for (const width of [320, 390, 768, 1440])
  test(`the button stays under the finger that presses it, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/?scene=still')
    await page.locator(map).scrollIntoViewIfNeeded()
    const button = page.getByRole('button', { name: 'Try another start' })
    const place = () => button.evaluate((b) => Math.round(b.getBoundingClientRect().top - b.closest('[data-descent]')!.getBoundingClientRect().top))
    const before = await place()
    // The first of these gets stuck, the second one does not. Their texts have different lengths.
    for (const result of ['smaller valley', 'to the lowest point']) {
      await button.click()
      await expect(says(page)).toContainText('so far')
      expect(await place(), 'while it walks').toBe(before)
      await expect(says(page)).toContainText(result, { timeout: 8000 })
      expect(await place(), `at the end: ${result}`).toBe(before)
    }
  })

test('the keyboard can start other walks, and the result is read out', async ({ page }) => {
  await page.goto('/?scene=still')
  const button = page.locator('[data-descent]').getByRole('button', { name: 'Try another start' })
  const starts = new Set<string>()
  const seen: string[] = []
  for (let i = 0; i < 4; i++) {
    await button.focus()
    await page.keyboard.press('Enter')
    await finished(page)
    const status = page.locator('[data-descent]').getByRole('status')
    await expect(status).toContainText(/\d+ steps/)
    seen.push((await status.textContent())!)
    starts.add((await walk(page)).from.map((v) => v.toFixed(2)).join())
  }
  // Different starts, different ends.
  expect(starts.size).toBe(4)
  expect(seen.some((text) => /smaller valley/.test(text))).toBe(true)
  expect(seen.some((text) => /lowest point/.test(text))).toBe(true)
})

test('nothing below the map moves while it walks', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/?scene=still')
    const facts = page.locator('#about dl')
    await press(page, 0.1, 0.86)
    const during = (await facts.boundingBox())!.y
    await finished(page)
    const stuck = (await facts.boundingBox())!.y
    await press(page, 0.9, 0.16)
    await finished(page)
    expect([during, stuck, (await facts.boundingBox())!.y]).toEqual([stuck, stuck, stuck])
  }
})

test('with a mouse, an arrow shows which way is down', async ({ page }) => {
  await page.goto('/?scene=still')
  const { x, y, width, height } = (await page.locator(map).evaluate((e) => { e.scrollIntoView({ block: 'center', behavior: 'instant' }); return e.getBoundingClientRect().toJSON() })) as DOMRect
  const arrow = page.locator('[data-descent] [data-down]')
  await expect(arrow).toHaveCSS('opacity', '0')
  /** Where the arrow points, in degrees: 0 is right, 90 is down. */
  const angle = () => arrow.evaluate((e) => { const { a, b } = (e as SVGGElement).getCTM()!; return Math.round((Math.atan2(b, a) * 180) / Math.PI) })
  // The lowest point is at 69% across and 64% down. Left of it, down is to the right. Above it, down is downwards.
  await page.mouse.move(x + width * 0.55, y + height * 0.64)
  await expect(arrow).toHaveCSS('opacity', '1')
  expect(Math.abs(await angle())).toBeLessThan(35)
  await page.mouse.move(x + width * 0.69, y + height * 0.4)
  await expect.poll(angle).toBeGreaterThan(55)
  expect(await angle()).toBeLessThan(125)
})

test('on paper the walk is finished, even if nobody has seen it yet', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 700 })
  await page.goto('/?scene=still')
  await expect.poll(async () => (await walk(page)).shown).toBe(1)
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  expect(await walk(page)).toMatchObject({ shown: 24, all: 24 })
})

test('with less motion and without scripts the finished walk is there at once', async ({ browser }) => {
  for (const options of [{ reducedMotion: 'reduce' as const }, { javaScriptEnabled: false }]) {
    const context = await browser.newContext(options)
    const page = await context.newPage()
    await page.goto('/?scene=still')
    const count = page.locator(`${map} [data-step]`)
    if (options.javaScriptEnabled === false) {
      await expect(count).toHaveCount(24)
      for (const step of await count.all()) await expect(step).toHaveCSS('opacity', '1')
    } else {
      expect(await walk(page)).toMatchObject({ shown: 24, all: 24 })
      await press(page, 0.9, 0.16)
      const after = await walk(page)
      expect(after.shown).toBe(after.all)
      await expect(says(page)).toContainText('to the lowest point')
    }
    await context.close()
  }
})
