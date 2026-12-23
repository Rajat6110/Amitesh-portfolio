import { expect, test } from '@playwright/test'
import { projects } from '@/content/projects'
import { roles } from '@/content/roles'
import { layoutProblems } from './text'

const screens = [
  [320, 640], [375, 812], [430, 932], [600, 960], [768, 1024], [900, 1200], [1024, 768], [1184, 740], [1280, 720], [1366, 768], [1440, 900], [1600, 1000], [1920, 1080], [2560, 1440],
] as const

for (const [width, height] of screens) {
  test(`nothing overlaps at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    for (const path of ['/', '/personal', '/projects/talent-market-scout', '/no-such-page']) {
      await page.goto(path)
      expect(await layoutProblems(page), path).toEqual([])
    }
  })
}

test('every case study fits on a phone, a tablet and a laptop', async ({ page }) => {
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    for (const { slug } of projects) {
      await page.goto(`/projects/${slug}`)
      expect(await layoutProblems(page), `${slug} at ${width}`).toEqual([])
    }
  }
})

for (const width of [375, 1024, 1280, 1600]) {
  test(`every role fits at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const { id } of roles) {
      await page.goto(`/?role=${id}`)
      await expect(page.locator('button[aria-pressed="true"]').first()).toBeVisible()
      expect(await layoutProblems(page), id).toEqual([])
    }
  })
}

for (const width of [1024, 1152, 1280, 1440, 1600, 1920, 2560]) {
  test(`an open camp never covers the others at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const camps = page.locator('#experience button')
    await expect(camps).toHaveCount(4)
    for (const camp of await camps.all()) {
      await camp.focus()
      await page.keyboard.press('Enter')
      await expect(camp).toHaveAttribute('aria-expanded', 'true')
      const covered = await page.evaluate(() => {
        const card = document.querySelector('#camp')!.getBoundingClientRect()
        const parts = [...document.querySelectorAll('#experience button svg, #experience button > span > span')].filter((e) => !e.closest('.sr-only'))
        return parts.map((e) => ({ name: e.textContent || 'tent', box: e.getBoundingClientRect() })).filter(({ box }) => box.right > card.left && box.left < card.right && box.bottom > card.top && box.top < card.bottom).map(({ name }) => name)
      })
      expect(covered).toEqual([])
      expect(await layoutProblems(page)).toEqual([])
    }
  })
}
