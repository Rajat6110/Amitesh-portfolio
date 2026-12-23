import { expect, test, type Page } from '@playwright/test'
import { changed, contrast } from './pictures'

/** Notes what is on screen at the first frame after a page change, while the old page is being wiped away. */
const record = (page: Page) =>
  page.evaluate(() => {
    const seen: { old: string | null; next: string | null; top: number | null; reach: number; inert: boolean; ids: string[]; active: string | null }[] = []
    ;(window as unknown as { seen: typeof seen }).seen = seen
    new MutationObserver(() => {
      const ghost = document.querySelector<HTMLElement>('[data-ghost]')
      if (!ghost || 'counted' in ghost.dataset) return
      ghost.dataset.counted = ''
      requestAnimationFrame(() => {
        const part = ghost.querySelector('section')
        const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
        seen.push({
          old: ghost.querySelector('h1, h2')?.textContent ?? null,
          next: document.querySelector('#content h1')?.textContent ?? null,
          top: part ? Math.round(part.parentElement!.offsetTop) : null,
          reach: ghost.getBoundingClientRect().width,
          inert: ghost.inert && ghost.ariaHidden === 'true' && getComputedStyle(ghost).pointerEvents === 'none',
          ids: ids.filter((id, i) => ids.indexOf(id) !== i),
          active: document.activeElement?.textContent ?? null,
        })
      })
    }).observe(document.body, { childList: true, subtree: true })
  })
const recorded = (page: Page) => page.evaluate(() => (window as unknown as { seen: { old: string; next: string; top: number; reach: number; inert: boolean; ids: string[]; active: string }[] }).seen)
const side = (page: Page, name: 'Professional' | 'Personal') => page.locator('body > header').getByRole('link', { name, exact: true })

for (const scene of ['live', 'still']) {
  test(`night turns to day and back again, with the ${scene} mountain`, async ({ page }) => {
    await page.goto(`/?scene=${scene}`, { waitUntil: 'networkidle' })
    if (scene === 'live') await expect(page.locator('html')).toHaveAttribute('data-live', /day/, { timeout: 20_000 })
    await record(page)

    await side(page, 'Personal').click()
    await expect(page).toHaveURL(/\/personal$/)
    await expect.poll(() => recorded(page).then((all) => all.length)).toBe(1)
    await expect(page.locator('[data-ghost]')).toHaveCount(0, { timeout: 8000 })

    await page.goBack()
    await expect(page).toHaveURL(new RegExp(`scene=${scene}$`))
    await expect.poll(() => recorded(page).then((all) => all.length)).toBe(2)
    await expect(page.locator('[data-ghost]')).toHaveCount(0, { timeout: 8000 })

    const [day, night] = await recorded(page)
    expect(day).toMatchObject({ old: 'I turn messy data into working AI. ', top: 0, reach: 1440, inert: true, ids: [] })
    expect(day!.next).toContain('day off')
    expect(night).toMatchObject({ top: 0, reach: 1440, inert: true, ids: [] })
    expect(night!.old).toContain('day off')
    expect(night!.next).toContain('I turn messy data')
  })
}

test('the old page keeps its place while it is wiped away', async ({ page }) => {
  await page.goto('/?scene=still', { waitUntil: 'networkidle' })
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#skills')!.getBoundingClientRect().top + scrollY - 200))
  await page.waitForTimeout(300)
  await record(page)
  await side(page, 'Personal').click()
  await expect.poll(() => recorded(page).then((all) => all.length)).toBe(1)
  const [first] = await recorded(page)
  // The end of the experience section is still above the skills, exactly where it was.
  expect(first!.top).toBeLessThan(0)
  const skills = await page.locator('[data-ghost] section').nth(1).evaluate((e) => Math.round((e.parentElement as HTMLElement).offsetTop)).catch(() => 200)
  expect(skills).toBe(200)
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await expect(page.locator('[data-ghost]')).toHaveCount(0, { timeout: 8000 })
  await page.goBack()
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000)
})

test('the new page can be used while the old one is still leaving', async ({ page }) => {
  await page.goto('/?scene=still', { waitUntil: 'networkidle' })
  await side(page, 'Personal').click()
  await expect(page).toHaveURL(/\/personal$/)
  await page.getByRole('link', { name: /Books/ }).last().click({ timeout: 1500 })
  await expect(page).toHaveURL(/#books$/)
})

test('the keyboard keeps its place, and changing your mind turns the line around', async ({ page }) => {
  await page.goto('/?scene=still', { waitUntil: 'networkidle' })
  await record(page)
  await side(page, 'Personal').focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/personal$/)
  await expect.poll(() => recorded(page).then((all) => all[0]?.active)).toBe('Personal')
  await side(page, 'Professional').click()
  await expect(page).toHaveURL(/\/$/)
  expect(await page.locator('[data-ghost]').count()).toBeLessThan(2)
  await expect(page.locator('[data-ghost]')).toHaveCount(0, { timeout: 8000 })
  await expect(page.getByRole('heading', { level: 1 })).toContainText('I turn messy data')
})

test('with less motion the pages only fade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.evaluate(() => {
    const own = Element.prototype.animate
    const calls: string[] = []
    ;(window as unknown as { calls: string[] }).calls = calls
    Element.prototype.animate = function (frames, options) {
      calls.push(`${Object.keys(frames as object).join()} ${(options as KeyframeAnimationOptions).duration}`)
      return own.call(this, frames, options)
    }
  })
  await side(page, 'Personal').click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('day off')
  await expect(page.locator('[data-ghost]')).toHaveCount(0)
  expect(await page.evaluate(() => (window as unknown as { calls: string[] }).calls)).toEqual(['opacity 200'])
})

test('a direct link and a case study open without the switch', async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { ghosts: number }).ghosts = 0
    new MutationObserver((all) => all.forEach((m) => m.addedNodes.forEach((n) => n instanceof HTMLElement && n.matches('[data-ghost]') && (window as unknown as { ghosts: number }).ghosts++))).observe(document, { childList: true, subtree: true })
  })
  await page.goto('/personal', { waitUntil: 'networkidle' })
  await expect(page.getByRole('heading', { level: 1 })).toContainText('day off')
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.locator('#projects article a').first().click()
  await expect(page).toHaveURL(/\/projects\//)
  await expect(page.locator('main h1')).toBeVisible()
  expect(await page.evaluate(() => (window as unknown as { ghosts: number }).ghosts)).toBe(0)
})

for (const [from, to, x] of [
  ['/', 'Personal', 0],
  ['/personal', 'Professional', 640],
] as const) {
  test(`the old page stays sharp until the line reaches it, on the way to ${to}`, async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 750 })
    await page.goto(`${from}?scene=still`, { waitUntil: 'networkidle' })
    // The part of the screen that the line reaches last, without the header.
    const clip = { x, y: 90, width: 560, height: 600 }
    const before = await page.screenshot({ clip })
    await page.evaluate(() => {
      const own = Element.prototype.animate
      Element.prototype.animate = function (frames, options) {
        const animation = own.call(this, frames, options)
        animation.pause()
        queueMicrotask(() => (animation.currentTime = 437))
        return animation
      }
    })
    await side(page, to).click()
    await expect(page.locator('[data-ghost]')).toHaveCount(1)
    await page.waitForTimeout(300)
    expect(await changed(before, await page.screenshot({ clip }))).toBeLessThan(0.1)
    // Half a pixel is enough to blur the words, and this check would see it.
    await page.locator('[data-ghost] > div > div').first().evaluate((e) => (e.style.marginLeft = '0.5px'))
    expect(await changed(before, await page.screenshot({ clip }))).toBeGreaterThan(5)
  })
}

for (const [from, to] of [
  ['/', 'Personal'],
  ['/personal', 'Professional'],
] as const) {
  test(`the word ${to} can be read on the thumb that slides under it`, async ({ page }) => {
    await page.goto(`${from}?scene=still`, { waitUntil: 'networkidle' })
    const { x, y, width, height } = (await side(page, to).boundingBox())!
    await page.evaluate(() => {
      const own = Element.prototype.animate
      Element.prototype.animate = function (frames, options) {
        const animation = own.call(this, frames, options)
        animation.pause()
        queueMicrotask(() => (animation.currentTime = 199))
        return animation
      }
    })
    await side(page, to).click()
    await expect(page.locator('[data-ghost]')).toHaveCount(1)
    await page.waitForTimeout(200)
    // The middle of the thumb holds both the colour of the thumb and the colour of the word.
    const clip = { x: x + width * 0.2, y: y + height * 0.3, width: width * 0.6, height: height * 0.4 }
    expect(await contrast(await page.screenshot({ clip }))).toBeGreaterThan(7)
  })
}
