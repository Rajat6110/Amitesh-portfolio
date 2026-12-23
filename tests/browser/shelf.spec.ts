import { expect, test } from '@playwright/test'

const shelf = (page: import('@playwright/test').Page) => page.locator('#books ul').first()

for (const [width, height] of [[1600, 1000], [1280, 720], [820, 1180], [390, 844]] as const) {
  test(`a pulled book turns to show its cover and keeps clear of the text and the edges, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/personal?scene=still')
    const books = shelf(page).getByRole('button')
    const count = await books.count()
    for (const i of [0, 4, count - 2, count - 1]) {
      const book = books.nth(i)
      await book.focus()
      await page.keyboard.press('Enter')
      await expect(book).toHaveAttribute('aria-pressed', 'true')
      await expect(shelf(page).locator('[aria-pressed="true"]')).toHaveCount(1)
      await page.waitForTimeout(900)
      const place = await book.evaluate((button) => {
        const box = (e: Element) => e.getBoundingClientRect().toJSON() as DOMRect
        const text = button.closest('ul')!.nextElementSibling!
        return { spine: box(button.querySelector('.book-spine')!), cover: box(button.querySelector('.book-cover')!), text: box(text), wide: document.documentElement.scrollWidth, screen: document.documentElement.clientWidth }
      })
      const { spine, cover, text } = place
      const name = `book ${i}`
      expect(cover.width, name).toBeGreaterThan(80)
      expect(spine.width, name).toBeGreaterThan(20)
      expect(Math.min(spine.left, cover.left), name).toBeGreaterThanOrEqual(4)
      expect(Math.max(spine.right, cover.right), name).toBeLessThanOrEqual(place.screen - 4)
      expect(place.wide, name).toBe(place.screen)
      const beside = text.left >= cover.right || text.right <= spine.left
      const above = text.bottom <= Math.min(cover.top, spine.top)
      expect(beside || above, `${name}: ${JSON.stringify(place)}`).toBe(true)
    }
    // The same key puts it back.
    await page.keyboard.press('Enter')
    await expect(shelf(page).locator('[aria-pressed="true"]')).toHaveCount(0)
  })
}

test('on a phone the idea stays in sight, also for a book on a lower board', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto('/personal?scene=still')
  const book = shelf(page).getByRole('button').last()
  await book.evaluate((e) => e.scrollIntoView({ block: 'end', behavior: 'instant' }))
  await page.waitForTimeout(300)
  const y = await page.evaluate(() => window.scrollY)
  await book.click()
  await expect(page.locator('#books [aria-live]').first()).toContainText('Atomic Habits')
  await expect(page.locator('#books [aria-live] p').last()).toBeAttached()
  for (const line of await page.locator('#books [aria-live]').first().locator('p').all()) await expect(line).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => window.scrollY)).toBe(y)
})

test('a book is out at once with less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/personal?scene=still')
  const book = shelf(page).getByRole('button').nth(3)
  await book.click()
  const wide = () => book.locator('.book-cover').evaluate((e) => Math.round(e.getBoundingClientRect().width))
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  const first = await wide()
  expect(first).toBeGreaterThan(80)
  await page.waitForTimeout(400)
  expect(await wide()).toBe(first)
})
