import { expect, test, type Page } from '@playwright/test'
import { sideProjects } from '@/content/hobbies'
import { profile } from '@/content/profile'
import { published } from '../../playwright.config'

const section = '#side-projects'

/** A number from 0 to 1 that an object on the desk is drawn with at this moment. */
const now = (page: Page, object: 'map' | 'book', name: '--flat' | '--route' | '--open' | '--page') =>
  page.locator(`[data-object="${object}"]`).evaluate((e, name) => Number(getComputedStyle(e).getPropertyValue(name)), name)

for (const site of ['', published])
  test(`every side project is one large link to its code, ${site ? 'for visitors' : 'with samples'}`, async ({ page }) => {
    await page.goto(`${site}/personal?scene=still`)
    const cards = page.locator(`${section} li > a`)
    await expect(cards).toHaveCount(sideProjects.length)
    for (const [i, { name, line, text, href }] of sideProjects.entries()) {
      const card = cards.nth(i)
      await expect(card).toHaveAttribute('href', href)
      await expect(card).toHaveAttribute('target', '_blank')
      await expect(card).toHaveAccessibleName(`${name} ${line} ${text} See the code on GitHub, opens in a new tab`)
      expect((await card.boundingBox())!.height).toBeGreaterThan(340)
    }
  })

test('while there is nothing else, a button on the first screen leads to them', async ({ page }) => {
  await page.goto(`${published}/personal?scene=still`)
  const first = page.locator('[data-window="home"]')
  await expect(first.locator('li')).toHaveCount(0)
  await first.getByRole('link', { name: 'View side projects' }).click()
  await expect(page.getByRole('heading', { name: 'Side projects' })).toBeInViewport()
  await expect.poll(() => page.locator(section).evaluate((e) => Math.abs(Math.round(e.getBoundingClientRect().top)))).toBeLessThan(90)
})

test('the map unfolds and the book opens when they are first seen', async ({ page }) => {
  await page.goto(`${published}/personal?scene=still`)
  await expect.poll(() => now(page, 'map', '--flat')).toBe(0)
  expect(await now(page, 'map', '--route')).toBe(0)
  await expect.poll(() => now(page, 'book', '--open')).toBe(0)

  await page.locator('[data-object="map"]').scrollIntoViewIfNeeded()
  await expect.poll(() => now(page, 'map', '--flat')).toBeGreaterThan(0.7)
  await expect.poll(() => now(page, 'map', '--route')).toBe(1)
  await page.locator('[data-object="book"]').scrollIntoViewIfNeeded()
  await expect.poll(() => now(page, 'book', '--open')).toBe(1)
  // The page itself waits for the mouse.
  expect(await now(page, 'book', '--page')).toBe(0)
})

test('under a mouse or the keyboard the map lies flat and a page turns', async ({ page }) => {
  await page.goto('/personal?scene=still')
  const [map, book] = [page.locator(`${section} li > a`).nth(0), page.locator(`${section} li > a`).nth(1)]
  await map.scrollIntoViewIfNeeded()
  await expect.poll(() => now(page, 'map', '--route')).toBe(1)
  const rest = await now(page, 'map', '--flat')
  await map.hover()
  await expect.poll(() => now(page, 'map', '--flat')).toBeGreaterThan(rest + 0.1)
  await book.hover()
  await expect.poll(() => now(page, 'book', '--page')).toBe(1)
  await expect.poll(() => now(page, 'map', '--flat')).toBe(rest)
  await page.mouse.move(2, 2)
  await expect.poll(() => now(page, 'book', '--page')).toBe(0)

  await map.focus()
  await page.keyboard.press('Tab')
  await expect(book).toBeFocused()
  await expect.poll(() => now(page, 'book', '--page')).toBe(1)
})

test('on a touch screen the page has turned already, because nobody can hover there', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  await page.goto('/personal?scene=still')
  await page.locator('[data-object="book"]').scrollIntoViewIfNeeded()
  await expect.poll(() => now(page, 'book', '--open')).toBe(1)
  await expect.poll(() => now(page, 'book', '--page')).toBe(1)
  await context.close()
})

test('with less motion, and without scripts, nothing is left closed', async ({ browser }) => {
  for (const options of [{ reducedMotion: 'reduce' }, { javaScriptEnabled: false }] as const) {
    const context = await browser.newContext(options)
    const page = await context.newPage()
    await page.goto('/personal?scene=still')
    expect(await now(page, 'map', '--flat')).toBeGreaterThan(0.7)
    expect(await now(page, 'map', '--route')).toBe(1)
    expect(await now(page, 'book', '--open')).toBe(1)
    await context.close()
  }
})

test('the end of the page offers the way back to work and every contact as a button', async ({ page }) => {
  await page.goto('/personal?scene=still')
  const buttons = page.locator('footer .button')
  await expect(buttons).toHaveText(['Back to work', 'Email', 'GitHub', 'LinkedIn'])
  expect(await buttons.evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual(['/', `mailto:${profile.email}`, profile.github.href, profile.linkedin.href])
  for (const button of await buttons.all()) expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  // They stand on the dark end of a light page, and are drawn for the dark.
  const [text, ground] = await buttons.nth(1).evaluate((b) => {
    const light = (colour: string) => (colour.match(/[\d.]+/g) ?? []).slice(0, 3).reduce((sum, v) => sum + Number(v), 0) / 765
    return [light(getComputedStyle(b).color), light(getComputedStyle(b.closest('footer')!).backgroundColor)]
  })
  expect(text! - ground!).toBeGreaterThan(0.6)
})
