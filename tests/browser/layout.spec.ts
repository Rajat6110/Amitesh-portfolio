import { expect, test, type Page } from '@playwright/test'
import { projects } from '@/content/projects'
import { roles } from '@/content/roles'
import { layoutProblems } from './text'

const screens = [
  [320, 640], [375, 812], [430, 932], [600, 960], [768, 1024], [900, 1200], [1024, 768], [1184, 740], [1280, 720], [1366, 768], [1440, 900], [1600, 1000], [1920, 1080], [2560, 1440], [3440, 1440], [3840, 2160],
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

test('a 4K screen is filled like a laptop, not with small print in the middle', async ({ page }) => {
  const measure = async (width: number, height: number) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    return page.evaluate(() => {
      const line = document.querySelector('h1')!.getBoundingClientRect()
      return { left: line.left / innerWidth, text: parseFloat(getComputedStyle(document.body).fontSize) }
    })
  }
  expect((await measure(1920, 1080)).text).toBe(17)
  const large = await measure(3840, 2160)
  expect(large.left).toBeLessThan(0.12)
  expect(large.text).toBeGreaterThan(28)
  // A wide but low window has no room for larger type.
  expect((await measure(3440, 1080)).text).toBe(17)
})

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

/** Waits until the page has stood still for a third of a second. */
const settle = (page: Page) =>
  page.evaluate(() => new Promise<void>((done) => {
    let last = scrollY
    let still = 0
    const look = () => {
      still = scrollY === last ? still + 1 : 0
      last = scrollY
      if (still > 20) done()
      else requestAnimationFrame(look)
    }
    look()
  }))

// The last ones are laptops with a browser window that leaves little height, and visitors who want less motion.
for (const [width, height, motion] of [
  [1024, 900], [1152, 900], [1280, 900], [1440, 900], [1600, 900], [1920, 900], [2560, 900],
  [1024, 700], [1280, 650], [1366, 625], [1440, 700], [1536, 730], [1920, 700],
  [1024, 900, 'reduce'], [1366, 625, 'reduce'], [1920, 900, 'reduce'],
] as const) {
  test(`an open camp never covers the others at ${width} by ${height}${motion ? ' without motion' : ''}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    if (motion) await page.emulateMedia({ reducedMotion: motion })
    await page.goto('/')
    if (!motion) await expect(page.locator('html')).toHaveAttribute('data-scenes', 'ready')
    const camps = page.locator('#experience button')
    await expect(camps).toHaveCount(4)
    for (const camp of await camps.all()) {
      await camp.focus()
      await page.keyboard.press('Enter')
      await expect(camp).toHaveAttribute('aria-expanded', 'true')
      await settle(page)
      await expect(camp).toHaveAttribute('aria-expanded', 'true')
      const covered = await page.evaluate(() => {
        const card = document.querySelector('#camp')!.getBoundingClientRect()
        const parts = [...document.querySelectorAll('#experience button svg, #experience button > span > span, #experience .next-camp, #experience h2, #experience h2 + p')].filter((e) => !e.closest('.sr-only'))
        return parts.map((e) => ({ name: e.textContent || 'tent', box: e.getBoundingClientRect() })).filter(({ box }) => box.right > card.left && box.left < card.right && box.bottom > card.top && box.top < card.bottom).map(({ name }) => name)
      })
      expect(covered).toEqual([])
      expect(await layoutProblems(page)).toEqual([])
    }
  })
}

test('the chosen trek is never hidden and no name on the map is cut', async ({ page }) => {
  // This is about places, so the map does not have to travel there each time.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/personal')
  for (const width of [320, 375, 430, 640, 768, 900, 1024, 1180, 1280, 1440, 1600, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 })
    for (const pin of await page.locator('.trek-map button').all()) {
      await pin.focus()
      await expect(pin).toHaveAttribute('aria-pressed', 'true')
      // The photo that is on its way out does not matter here.
      await page.waitForFunction(() => ['.trek-map', '#treks figure:not([inert])'].every((part) => document.querySelector(part)!.getAnimations({ subtree: true }).every((a) => a.playState !== 'running')))
      const problems = await page.evaluate(() => {
        const map = document.querySelector('.trek-map')!
        const panel = map.parentElement!.getBoundingClientRect()
        const photo = document.querySelector('#treks figure:not([inert])')!.getBoundingClientRect()
        const inside = (b: DOMRect) => b.left >= panel.left && b.right <= panel.right && b.top >= panel.top && b.bottom <= panel.bottom
        const outside = (b: DOMRect) => b.right < panel.left || b.left > panel.right || b.bottom < panel.top || b.top > panel.bottom
        const found: string[] = []
        const whole = map.getBoundingClientRect()
        if (whole.left > panel.left + 1 || whole.right < panel.right - 1 || whole.top > panel.top + 1 || whole.bottom < panel.bottom - 1) found.push('the map ends inside its panel')
        for (const button of map.querySelectorAll('button')) {
          const name = button.querySelector('span')!
          if (button.getAttribute('aria-pressed') === 'true') {
            const tent = button.querySelector('path')!.getBoundingClientRect()
            const covered = tent.right > photo.left && tent.left < photo.right && tent.bottom > photo.top && tent.top < photo.bottom
            if (!inside(tent) || covered) found.push(`${name.textContent} is hidden`)
          } else if (!name.matches('.sr-only') && getComputedStyle(name).opacity !== '0' && name.offsetWidth > 1) {
            const box = name.getBoundingClientRect()
            if (!inside(box) && !outside(box)) found.push(`${name.textContent} is cut`)
          }
        }
        return found
      })
      expect(problems, `${await pin.textContent()} at ${width}`).toEqual([])
    }
  }
})
