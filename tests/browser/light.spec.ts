import { expect, test, type Page } from '@playwright/test'
import { certifications } from '@/content/certifications'

const titles = ['about-title', 'learnings-title', 'skills-title', 'contact-title']

/** How far a title is lit, from 0 to 1. */
const lit = (page: Page, id: string) => page.locator(`#${id}`).evaluate((e) => Number(getComputedStyle(e).getPropertyValue('--dawn')))
/** Puts the top of a title at this share of the window's height. */
const put = (page: Page, id: string, share: number) =>
  page.locator(`#${id}`).evaluate(async (e, share) => {
    window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * share, behavior: 'instant' })
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
  }, share)

for (const [width, height] of [[1440, 900], [390, 844]] as const)
  test(`section titles light up while they come in, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/?scene=still')
    for (const id of titles) {
      await put(page, id, 1.05)
      expect(await lit(page, id), id).toBe(0)
      await put(page, id, 0.8)
      const half = await lit(page, id)
      expect(half, id).toBeGreaterThan(0.05)
      expect(half, id).toBeLessThan(0.95)
      // Long before anyone has to read it, all of it is there.
      await put(page, id, 0.6)
      expect(await lit(page, id), id).toBe(1)
    }
  })

test('titles are complete with less motion and on paper', async ({ page }) => {
  await page.goto('/?scene=still')
  await page.emulateMedia({ media: 'print' })
  for (const id of titles) expect(await lit(page, id), id).toBe(1)
  await page.emulateMedia({ media: 'screen', reducedMotion: 'reduce' })
  for (const id of titles) expect(await lit(page, id), id).toBe(1)
})

/** Every slide of the line in the header stops halfway, so there is time to look at it. */
const holdSlides = (page: Page) =>
  page.addInitScript(() => {
    const animate = Element.prototype.animate
    Element.prototype.animate = function (...how) {
      const slide = animate.apply(this, how)
      if (this.matches('[data-marker]')) {
        slide.pause()
        slide.currentTime = Number(slide.effect!.getTiming().duration) / 2
      }
      return slide
    }
  })

for (const [path, one, two] of [['/?scene=still', 'Skills', 'Experience'], ['/personal?scene=still', 'Books', 'Treks']] as const)
  test(`the line in the header slides from ${one} to ${two}`, async ({ page }) => {
    await holdSlides(page)
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto(path)
    const nav = page.getByRole('navigation', { name: 'Sections' })
    const link = (name: string) => nav.getByRole('link', { name, exact: true })
    const line = nav.locator('[data-marker]')
    const arrive = () => line.evaluate((e) => e.getAnimations().forEach((a) => a.finish()))
    await page.locator(`#${one.toLowerCase()}`).evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + scrollY + 120, behavior: 'instant' }))
    await page.mouse.move(800, 450)
    // The links are there while somebody scrolls up.
    await page.mouse.wheel(0, -60)
    await expect(link(one)).toHaveAttribute('aria-current', 'true')
    await arrive()
    if (path === '/?scene=still')
      await expect(async () => {
        await page.mouse.wheel(0, -200)
        await expect(link(two)).toHaveAttribute('aria-current', 'true', { timeout: 300 })
      }).toPass()
    else await link(two).press('Enter')
    await expect(link(two)).toHaveAttribute('aria-current', 'true')

    await expect(line).toHaveCount(1)
    const [from, to, now] = [(await link(one).boundingBox())!, (await link(two).boundingBox())!, (await line.boundingBox())!]
    const [low, high] = [from.x, to.x].sort((a, b) => a - b)
    expect(now.x).toBeGreaterThan(low! + 5)
    expect(now.x).toBeLessThan(high! - 5)
    // And in the end it fits the new word.
    await arrive()
    const rest = (await line.boundingBox())!
    expect(Math.abs(rest.x - to.x)).toBeLessThan(1)
    expect(Math.abs(rest.width - to.width)).toBeLessThan(1)
  })

test('every certificate has a hill of its own, and the pointer lights it', async ({ page }) => {
  await page.goto('/?scene=still')
  const cards = page.locator('#certifications li > *')
  await expect(cards).toHaveCount(certifications.length)
  const hills = await cards.evaluateAll((all) => all.map((card) => card.querySelector('path')?.getAttribute('d')))
  expect(new Set(hills).size).toBe(certifications.length)
  expect(hills).not.toContain(undefined)

  const card = cards.nth(1)
  await card.scrollIntoViewIfNeeded()
  const light = () => card.evaluate((e) => ({ on: Number(getComputedStyle(e).getPropertyValue('--on')), x: parseFloat(getComputedStyle(e).getPropertyValue('--lx')), y: parseFloat(getComputedStyle(e).getPropertyValue('--ly')) }))
  expect((await light()).on).toBe(0)
  await card.hover({ position: { x: 60, y: 40 } })
  await expect.poll(async () => (await light()).on).toBe(1)
  const { x, y } = await light()
  // The card leans, so its edge moves by a few pixels.
  expect(Math.abs(x - 60)).toBeLessThan(12)
  expect(Math.abs(y - 40)).toBeLessThan(12)
})
