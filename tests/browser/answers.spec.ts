import { expect, test, type Page } from '@playwright/test'
import { layers } from '@/content/learnings'
import { projects } from '@/content/projects'
import { skillGroups } from '@/content/skills'
import { projectsWith } from '@/lib/order'

/** Where the light on the skill map is, on its sheet of 1600 by 770. */
const light = (page: Page) =>
  page.locator('.map-light').evaluate((e) => {
    const { e: x, f: y } = new DOMMatrix(getComputedStyle(e).transform)
    return [Math.round(x), Math.round(y)]
  })

test('a chosen skill lights the ground around it, and skills from other projects step back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/?scene=still')
  const map = page.locator('#skills')
  await expect(page.locator('.map-light')).toHaveCount(0)
  await map.getByRole('button', { name: 'XGBoost' }).hover()
  await expect(map.getByRole('link', { name: 'UrbanFlow' })).toBeVisible()
  expect(await light(page)).toEqual([1108, 258])
  const mine = projectsWith(projects, 'xgboost')
  const shares = (id: string) => projectsWith(projects, id).some((project) => mine.includes(project))
  const all = skillGroups.flatMap((group) => group.skills)
  expect(all.some(({ id }) => !shares(id))).toBe(true)
  for (const { id, name } of all) {
    const button = map.getByRole('button', { name: new RegExp(`^${name} ?,`) })
    await expect.poll(() => button.evaluate((e) => Number(getComputedStyle(e).opacity)), { message: name }).toBe(shares(id) ? 1 : 0.6)
  }

  // The light travels to the next skill, it does not jump there.
  await map.getByRole('button', { name: 'SQL' }).hover()
  const [x] = await light(page)
  expect(x).toBeGreaterThan(700)
  await expect.poll(() => light(page)).toEqual([560, 497])
  await expect(page.locator('.map-light')).toHaveCount(1)
})

test('a certificate leans towards the pointer and lies flat again', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/?scene=still')
  const card = page.locator('#certifications li').nth(1)
  const lean = () => card.evaluate((e) => new DOMMatrix(getComputedStyle(e.firstElementChild!).transform).is2D === false)
  await card.scrollIntoViewIfNeeded()
  expect(await lean()).toBe(false)
  const box = (await card.boundingBox())!
  await page.mouse.move(box.x + 30, box.y + 20)
  await expect.poll(lean).toBe(true)
  await page.mouse.move(box.x + 30, box.y - 200)
  await expect.poll(lean).toBe(false)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.mouse.move(box.x + 30, box.y + 20)
  await page.waitForTimeout(300)
  expect(await lean()).toBe(false)
})

test('the totals count up once, and are always read out in full', async ({ page }) => {
  await page.goto('/?scene=still', { waitUntil: 'networkidle' })
  const lines = layers.reduce((sum, l) => sum + l.lines, 0).toLocaleString('en-US')
  const total = page.locator('#learnings dd').nth(1)
  const shown = () => total.locator('[data-count]').innerText()
  await expect(total.locator('.sr-only')).toHaveText(lines)
  expect(await shown()).toBe('0')
  await total.scrollIntoViewIfNeeded()
  await expect.poll(shown, { intervals: [20] }).not.toBe('0')
  await expect.poll(shown).toBe(lines)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForTimeout(200)
  expect(await shown()).toBe(lines)
})

test('the totals are simply there with less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?scene=still', { waitUntil: 'networkidle' })
  expect(await page.locator('#learnings dd [data-count]').first().innerText()).toBe(String(layers.reduce((sum, l) => sum + l.notebooks, 0)))
})

test('the phone menu rolls down and up, and lets taps through as soon as it closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?scene=still')
  const menu = page.getByRole('dialog', { name: 'Menu', includeHidden: true })
  const covered = () => menu.evaluate((e) => (getComputedStyle(e).display === 'none' ? 0 : 100 - parseFloat(getComputedStyle(e).clipPath.split(' ')[2] ?? '0')))
  await page.getByRole('button', { name: 'Open the menu' }).click()
  await expect.poll(covered).toBe(100)
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCSS('pointer-events', 'none')
  await expect.poll(covered).toBe(0)
  await expect(menu).toBeHidden()
})

test('from a case study, a section link leads there without loading the page again', async ({ page }) => {
  await page.goto('/projects/aftermath?scene=still')
  await page.evaluate(() => Object.assign(window, { same: true }))
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Skills' }).click()
  await expect(page).toHaveURL(/\/#skills$/)
  await expect(page.locator('#skills')).toBeInViewport()
  await expect.poll(() => page.locator('#skills').evaluate((e) => Math.abs(e.getBoundingClientRect().top))).toBeLessThan(120)
  expect(await page.evaluate(() => 'same' in window)).toBe(true)
})
