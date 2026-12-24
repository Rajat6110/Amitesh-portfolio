import { expect, test, type Page } from '@playwright/test'

/** Opens a page and waits until its scenes follow the scrolling. */
async function open(page: Page, path = '/?scene=still') {
  await page.goto(path)
  await expect(page.locator('html')).toHaveAttribute('data-scenes', 'ready')
  await page.evaluate(() => document.fonts.ready)
}

/** Puts the top of an element this many screens above the top of the window, and waits until its scene is there. */
async function scrollTo(page: Page, selector: string, screens: number) {
  await page.evaluate(
    ([selector, screens]) => {
      const { top } = document.querySelector(selector as string)!.getBoundingClientRect()
      window.scrollTo({ top: top + window.scrollY + (screens as number) * window.innerHeight, behavior: 'instant' })
    },
    [selector, screens],
  )
  await page.waitForTimeout(550)
}

/** How a drawing stands: its angle to the screen in degrees, and whether it keeps to its place on the page. */
const stands = (page: Page, selector: string) =>
  page.locator(`${selector} svg.diagram`).evaluate((sheet) => {
    const { transform } = getComputedStyle(sheet)
    const { m22, m23 } = new DOMMatrix(transform === 'none' ? undefined : transform)
    const [box, place] = [sheet.getBoundingClientRect(), sheet.parentElement!.getBoundingClientRect()]
    return {
      flat: transform === 'none',
      angle: Math.round((Math.atan2(m23, m22) * 180) / Math.PI),
      inside: box.left >= place.left - 1 && box.right <= place.right + 1 && box.top >= place.top - 1 && box.bottom <= place.bottom + 1,
    }
  })

for (const [where, path, selector, before, there] of [
  ['of a featured project', '/?scene=still', '#projects article:nth-of-type(1)', [-0.6, -0.4], 0],
  ['of a case study', '/projects/aftermath', 'section[aria-labelledby="diagram"]', [-0.7, -0.6], -0.2],
] as const)
  test(`the drawing ${where} lies on the ground and stands up while it is drawn`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await open(page, path)
    const angles: number[] = []
    for (const screens of before) {
      await scrollTo(page, selector, screens)
      const now = await stands(page, selector)
      expect(now.inside, `at ${screens}: ${JSON.stringify(now)}`).toBe(true)
      angles.push(now.angle)
    }
    expect(angles[0]).toBeGreaterThan(angles[1]!)
    expect(angles[1]).toBeGreaterThan(3)
    // When there is something to read, it stands straight, and nothing blurs the words.
    await scrollTo(page, selector, there)
    expect(await stands(page, selector)).toEqual({ flat: true, angle: 0, inside: true })
    // Back up it lies down again.
    await scrollTo(page, selector, before[0])
    expect((await stands(page, selector)).angle).toBe(angles[0])
  })

test('it stands from the start with less motion, and on paper', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const project = '#projects article:nth-of-type(1)'
  await open(page)
  await scrollTo(page, project, -0.6)
  expect((await stands(page, project)).flat).toBe(false)
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  await page.emulateMedia({ media: 'print' })
  await expect.poll(async () => (await stands(page, project)).flat).toBe(true)
  await page.emulateMedia({ media: 'screen', reducedMotion: 'reduce' })
  await page.reload()
  await scrollTo(page, project, -0.6)
  expect((await stands(page, project)).flat).toBe(true)
})
