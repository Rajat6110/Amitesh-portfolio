import { expect, test, type Page } from '@playwright/test'

const log = (page: Page) => page.locator('#treks ul').first()
const pin = (page: Page, i: number) => page.locator('.trek-map button').nth(i).evaluate((e) => e.getBoundingClientRect().left + e.getBoundingClientRect().width / 2)
const prints = (page: Page) => page.locator('#treks figure')

async function open(page: Page) {
  await page.goto('/personal?scene=still', { waitUntil: 'networkidle' })
  await log(page).scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
}

test('the map travels to a chosen trek, and its photo lands on the last one', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  const [start, other] = [await pin(page, 0), await pin(page, 1)]
  await log(page).getByRole('button').nth(1).click()
  await page.waitForTimeout(60)
  // Both prints are there for a moment, but only the new one can be read out.
  await expect(prints(page)).toHaveCount(2)
  expect(Math.abs((await pin(page, 0)) - start)).toBeLessThan(60)
  await expect(prints(page)).toHaveCount(1)
  await expect(prints(page)).toContainText('Second trek, 3,100 m')
  await page.waitForTimeout(500)
  // The new pin has come to where the first one was, as far as the map reaches.
  expect(Math.abs((await pin(page, 1)) - start)).toBeLessThan(Math.abs(other - start) * 0.5)
})

test('on a phone, a trek chosen in the log is shown', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 })
  await open(page)
  const last = log(page).getByRole('button').nth(2)
  await last.evaluate((e) => window.scrollBy({ top: e.getBoundingClientRect().bottom - 300, behavior: 'instant' }))
  await expect(prints(page)).not.toBeInViewport({ ratio: 1 })
  await last.click()
  await expect(prints(page)).toHaveCount(1)
  await expect(prints(page)).toContainText('Third trek')
  await expect(prints(page)).toBeInViewport({ ratio: 0.99 })
  // It is clear of the header, which comes back when the page moves up.
  await page.waitForTimeout(600)
  const top = await prints(page).evaluate((e) => e.getBoundingClientRect().top)
  expect(top).toBeGreaterThanOrEqual(await page.locator('header').evaluate((e) => e.children[1]!.getBoundingClientRect().bottom))
})

test('the walk is drawn when the map comes into view, and always there with less motion', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/personal?scene=still', { waitUntil: 'networkidle' })
  const left = () => page.locator('.trek-walk').evaluate((e) => parseFloat(getComputedStyle(e).strokeDashoffset))
  expect(await left()).toBe(1)
  await page.locator('#treks').evaluate((e) => e.scrollIntoView({ behavior: 'instant' }))
  await expect.poll(left).toBeLessThan(0.9)
  await expect.poll(left).toBe(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  expect(await left()).toBe(0)
})

test('everything works while the moving parts are still missing', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(e.message))
  let loaded = false
  await page.route('**/*.js', (route) => (loaded ? route.abort() : route.continue()))
  await page.goto('/personal?scene=still')
  loaded = true
  await page.waitForTimeout(1500)
  await log(page).getByRole('button').nth(1).click()
  await expect(prints(page)).toHaveCount(1)
  await expect(prints(page)).toHaveCSS('opacity', '1')
  await expect(prints(page)).toContainText('Second trek')

  loaded = false
  await page.goto('/?scene=still')
  loaded = true
  await page.waitForTimeout(1500)
  await page.getByRole('button', { name: 'Analytics', exact: true }).click()
  await page.getByRole('button', { name: 'All projects', exact: true }).click()
  for (const row of await page.locator('#projects li:has(> a)').all()) await expect(row).toHaveCSS('opacity', '1')
  expect(problems).toEqual([])
})
