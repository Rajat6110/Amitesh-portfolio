import { expect, test, type Page } from '@playwright/test'
import { projects } from '@/content/projects'
import { contrast } from './pictures'

const withPictures = projects.filter((project) => project.shots?.length)
const without = projects.filter((project) => !project.shots?.length)
const first = withPictures[0]!
const bare = without[0]!

const turned = (page: Page, selector: string) => page.locator(selector).evaluate((e) => !new DOMMatrix(getComputedStyle(e).transform).is2D)
/** Every number of the 3D pose, rounded. */
const pose = (page: Page, selector: string) => page.locator(selector).evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).toFloat32Array().map((v) => Math.round(v * 1000) / 1000).join())
const settle = (page: Page) => page.evaluate(() => Promise.allSettled(document.getAnimations().map((move) => move.timeline === document.timeline && move.finished)))

test.describe('the first screen of a case study', () => {
  test('shows the first picture at an angle, and it turns flat under the pointer', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`/projects/${first.slug}`)
    const picture = page.locator('header figure').getByRole('img', { name: first.shots![0]!.alt })
    await expect(picture).toBeInViewport({ ratio: 0.95 })
    await settle(page)
    expect(await turned(page, '[data-slab]')).toBe(true)
    await picture.hover()
    await expect.poll(() => pose(page, '[data-slab]')).toBe('1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1')
    // Nothing lies on top of it.
    const { x, y, width, height } = (await picture.boundingBox())!
    expect(await contrast(await page.screenshot({ clip: { x: x + 20, y: y + 20, width: width - 40, height: height - 40 } }))).toBeGreaterThan(7)
    await page.mouse.move(40, 700)
    await expect.poll(() => turned(page, '[data-slab]')).toBe(true)
  })

  test('is a plain picture on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/projects/${first.slug}`)
    await settle(page)
    expect(await turned(page, '[data-slab]')).toBe(false)
  })

  test('shows a mountain of its own when there is no picture yet, with the trail up to its top', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const shapes = new Set<string>()
    for (const { slug } of without.slice(0, 3)) {
      await page.goto(`/projects/${slug}`)
      const relief = page.locator('header [data-relief]')
      await expect(relief).toBeInViewport({ ratio: 0.9 })
      const layers = relief.locator('svg')
      await expect(layers).toHaveCount(7)
      await settle(page)
      // Every layer stands higher than the one below it.
      const heights = await layers.evaluateAll((all) => all.map((layer) => new DOMMatrix(getComputedStyle(layer).transform).m43))
      expect(heights).toEqual([...heights].sort((a, b) => a - b))
      expect(new Set(heights).size).toBe(7)
      // And the whole trail is drawn, without a gap between two floors.
      const steps = relief.locator('[data-step]')
      await expect(steps).toHaveCount(6)
      for (const step of await steps.all()) expect((await step.boundingBox())!.height).toBeGreaterThan(8)
      expect(await relief.locator('[data-leg]').evaluateAll((all) => all.map((leg) => parseFloat(getComputedStyle(leg).strokeDashoffset)))).toEqual(Array(7).fill(0))
      shapes.add((await layers.first().locator('path').first().getAttribute('d'))!)
    }
    expect(shapes.size).toBe(3)
  })

  test('the mountain turns with the pointer, and not with less motion', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`/projects/${bare.slug}`)
    await settle(page)
    const model = 'header [data-relief] [data-model]'
    const left = async () => {
      await page.mouse.move(90, 420)
      await expect(page.locator('header [data-turning]')).toHaveAttribute('style', /--x: -0\.\d/)
      await settle(page)
      return pose(page, model)
    }
    const rest = await pose(page, model)
    expect(await left()).not.toBe(rest)
    await page.mouse.move(20, 880)
    await expect.poll(() => pose(page, model)).toBe(rest)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect(await left()).toBe(rest)
  })
})

test('every picture of a project is on its page once', async ({ page }) => {
  for (const { slug, shots } of withPictures) {
    await page.goto(`/projects/${slug}`)
    for (const { alt } of shots!) await expect(page.getByRole('img', { name: alt, exact: true }), `${slug}: ${alt}`).toHaveCount(1)
    // A single picture never stands next to an empty column.
    const lonely = await page.locator('main figure').evaluateAll((all) => all.filter((figure) => {
      const row = figure.parentElement!
      return !figure.closest('header') && getComputedStyle(row).gridTemplateColumns.split(' ').length > 1 && row.children.length === 1
    }).length)
    expect(lonely, slug).toBe(0)
  }
})

test('the way to the next project shows what it looks like', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const { slug } of [projects[0]!, projects[1]!]) {
    const next = projects[projects.findIndex((project) => project.slug === slug) + 1]!
    await page.goto(`/projects/${slug}`)
    const link = page.getByRole('navigation', { name: 'Next project' }).getByRole('link')
    await link.scrollIntoViewIfNeeded()
    await expect(link).toHaveAccessibleName(`Next project ${next.name} ${next.line}`)
    await expect(link.locator(next.shots?.length ? 'img' : '[data-relief]')).toBeVisible()
  }
})
