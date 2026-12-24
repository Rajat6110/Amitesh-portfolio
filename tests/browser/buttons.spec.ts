import { expect, test, type Page } from '@playwright/test'
import { signFor } from '@/lib/signs'

const pages = ['/?scene=still', '/personal?scene=still', '/projects/talent-market-scout', '/projects/wafer-fault-detection', '/no-such-page']

test('every button carries the sign for what it does', async ({ page }) => {
  let seen = 0
  for (const path of pages) {
    await page.goto(path)
    const links = await page.locator('a.button').evaluateAll((all) => (all as HTMLAnchorElement[]).map((a) => ({ name: a.textContent, href: a.getAttribute('href')!, save: a.hasAttribute('download'), sign: a.querySelector('[data-sign]')?.getAttribute('data-sign') })))
    for (const { name, href, save, sign } of links) expect(sign, `${name} on ${path}`).toBe(signFor(href, save))
    seen += links.length
  }
  expect(seen).toBeGreaterThan(15)
})

/** What the light on a button looks like: how bright it is, and where it is inside the button. */
const light = (page: Page, name: string) =>
  page
    .getByRole('link', { name, exact: true })
    .first()
    .evaluate((e) => {
      const style = getComputedStyle(e)
      return { on: Number(style.getPropertyValue('--on')), x: Math.round(parseFloat(style.getPropertyValue('--lx'))), y: Math.round(parseFloat(style.getPropertyValue('--ly'))) }
    })

test('a light follows the pointer over a button and goes out behind it', async ({ page }) => {
  await page.goto('/?scene=still', { waitUntil: 'networkidle' })
  for (const name of ['View projects', 'Download resume']) {
    const box = (await page.getByRole('link', { name, exact: true }).first().boundingBox())!
    expect((await light(page, name)).on).toBe(0)
    await page.mouse.move(box.x + 30, box.y + 20)
    await expect.poll(async () => (await light(page, name)).on).toBe(1)
    expect(await light(page, name)).toEqual({ on: 1, x: 30, y: 20 })
    await page.mouse.move(box.x + 90, box.y + 40)
    await expect.poll(() => light(page, name)).toEqual({ on: 1, x: 90, y: 40 })
    await page.mouse.move(box.x + 30, box.y - 60)
    await expect.poll(async () => (await light(page, name)).on).toBe(0)
  }
})

test('a button gives way while it is pressed, but not for those who want less motion', async ({ page }) => {
  await page.goto('/?scene=still')
  const button = page.getByRole('button', { name: 'Copy email' })
  await button.scrollIntoViewIfNeeded()
  const size = () => button.evaluate((e) => Number(getComputedStyle(e).scale === 'none' ? 1 : getComputedStyle(e).scale))
  for (const [motion, smallest] of [['no-preference', 0.99], ['reduce', 1]] as const) {
    await page.emulateMedia({ reducedMotion: motion })
    await button.hover()
    expect(await size()).toBe(1)
    await page.mouse.down()
    if (motion === 'reduce') await page.waitForTimeout(200)
    await expect.poll(size).toBeLessThanOrEqual(smallest)
    if (motion === 'reduce') expect(await size()).toBe(1)
    await page.mouse.up()
    await expect.poll(size).toBe(1)
  }
})

test('the ring around a focused button follows its shape', async ({ page }) => {
  for (const path of pages) {
    await page.goto(path)
    const square = await page.locator('.button:visible, .chip:visible').evaluateAll((all) =>
      (all as HTMLElement[])
        .filter((e) => {
          e.focus({ focusVisible: true } as FocusOptions)
          return e.matches(':focus-visible') && parseFloat(getComputedStyle(e).borderRadius) < e.offsetHeight / 2 - 1
        })
        .map((e) => e.textContent),
    )
    expect(square, path).toEqual([])
  }
})

test('the light fill slides from the old choice to the new one', async ({ page }) => {
  await page.goto('/?scene=still', { waitUntil: 'networkidle' })
  for (const [group, before, after] of [['#projects [role=group]', 'All projects', 'Products'], ['fieldset', 'AI Engineer', 'Data Analyst']] as const) {
    const chips = page.locator(group)
    const chip = (name: string) => chips.getByRole('button', { name, exact: true })
    if ((await chip(before).getAttribute('aria-pressed')) === 'false') await chip(before).click()
    await expect(chip(before).locator('.thumb')).toHaveCount(1)
    await page.waitForTimeout(500)
    const [from, to] = [(await chip(before).boundingBox())!, (await chip(after).boundingBox())!]
    // Every place the fill passes on its way.
    await chips.evaluate((root) => {
      const places: number[] = ((window as unknown as { places: number[] }).places = [])
      const look = () => {
        const thumb = root.querySelector('.thumb')
        if (thumb) places.push(thumb.getBoundingClientRect().left)
        if (places.length < 90) requestAnimationFrame(look)
      }
      look()
    })
    await chip(after).click()
    await expect(chip(after).locator('.thumb')).toHaveCount(1)
    await expect(chips.locator('.thumb')).toHaveCount(1)
    await page.waitForTimeout(700)
    const places = await page.evaluate(() => (window as unknown as { places: number[] }).places)
    const between = places.filter((x) => x > from.x + 20 && x < to.x - 20)
    // It passes the places in between, in order. How many of them can be seen depends on how busy the computer is.
    expect(between.length, group).toBeGreaterThan(0)
    expect(between).toEqual([...between].sort((a, b) => a - b))
    expect(Math.abs(places.at(-1)! - to.x)).toBeLessThan(3)
  }
})

test('"Read the code" looks like a button before anyone points at it', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [1280, 633], [820, 1180], [390, 844], [320, 640]] as const) {
    await page.setViewportSize({ width, height })
    await page.goto('/?scene=still')
    const all = page.locator('#learnings').getByText('Read the code').locator('xpath=ancestor-or-self::*[contains(@class, "button")][1]')
    await expect(all).toHaveCount(5)
    for (const button of await all.all()) {
      const look = await button.evaluate((e) => {
        const style = getComputedStyle(e)
        return { height: e.getBoundingClientRect().height, edge: parseFloat(style.borderTopWidth), round: parseFloat(style.borderRadius), sign: e.querySelector('[data-sign]')?.getAttribute('data-sign') }
      })
      expect(look.height).toBeGreaterThanOrEqual(30)
      expect(look.edge).toBeGreaterThanOrEqual(1)
      expect(look.round).toBeGreaterThanOrEqual(15)
      expect(look.sign).toBe('github')
    }
  }
})

test('the two buttons on the home screen share a line on every common phone', async ({ page }) => {
  for (const width of [360, 375, 390, 412, 430]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/?scene=still')
    const [a, b] = await Promise.all(['View projects', 'Download resume'].map(async (name) => (await page.getByRole('link', { name, exact: true }).first().boundingBox())!))
    expect(a!.y, `${width}`).toBe(b!.y)
    expect(b!.x + b!.width, `${width}`).toBeLessThanOrEqual(width - 20)
    expect(Math.min(a!.height, b!.height)).toBeGreaterThanOrEqual(48)
  }
})
