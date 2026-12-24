import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const rules = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

async function check(page: Page, label: string) {
  // Colours are measured once every fade has finished. What follows the scrolling never finishes by itself.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((animation) => animation.timeline === document.timeline && animation.finished)))
  const { violations } = await new AxeBuilder({ page }).withTags(rules).analyze()
  const short = violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`)
  expect(short, label).toEqual([])
}

for (const [name, width, height] of [['phone', 375, 812], ['laptop', 1440, 900]] as const) {
  for (const path of ['/', '/personal', '/projects/talent-market-scout', '/projects/wafer-fault-detection', '/no-such-page']) {
    test(`axe finds nothing on ${path} on a ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto(path)
      await check(page, path)
    })
  }
}

test('axe finds nothing in the states behind a click', async ({ page }) => {
  await page.goto('/?role=da')
  await page.locator('#skills li button', { hasText: 'pandas' }).first().focus()
  await page.locator('#experience button').first().click()
  await check(page, 'skill and camp')
  await page.getByRole('button', { name: 'Switch to list view' }).click()
  await page.locator('#skills button', { hasText: 'FastAPI' }).click()
  await check(page, 'skill list')

  await page.goto('/personal')
  await page.locator('#books button').first().click()
  await page.locator('#treks li button').last().click()
  await check(page, 'book and trek')

  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open the menu' }).click()
  await check(page, 'menu')
})

test('every control can be reached with the Tab key and shows where you are', async ({ page }) => {
  for (const path of ['/', '/personal']) {
    await page.goto(path)
    const most = (await page.locator('a, button').count()) + 40
    for (let i = 0; i < most; i++) {
      await page.keyboard.press('Tab')
      const at = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement
        if (!el || el === document.body) return null
        el.dataset.reached = ''
        const style = getComputedStyle(el)
        return { name: el.textContent, ring: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2 }
      })
      if (!at) break
      expect(at.ring, `${at.name} has no focus ring`).toBe(true)
    }
    const missed = page.locator('a:visible:not([data-reached]), button:visible:not([data-reached])')
    // The links beside the skills map belong to the skill that was reached last. Enter leads to them, which has its own test.
    const names = await missed.evaluateAll((all) => all.filter((el) => !el.closest('#skills [aria-live]')).map((el) => el.textContent))
    expect(names, path).toEqual([])
  }
})

test('the skip link jumps over the header', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to the content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#content')).toBeFocused()
})

test('headings go down one level at a time', async ({ page }) => {
  for (const path of ['/', '/personal', '/projects/urbanflow']) {
    await page.goto(path)
    const levels = await page.locator('h1:visible, h2:visible, h3:visible, h4:visible').evaluateAll((all) => all.map((h) => Number(h.tagName[1])))
    expect(levels[0]).toBe(1)
    expect(levels.filter((l) => l === 1)).toHaveLength(1)
    levels.forEach((level, i) => i > 0 && expect(level - levels[i - 1]!, `${path}, heading ${i + 1}`).toBeLessThanOrEqual(1))
  }
})

test('buttons and links are big enough to tap on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  for (const path of ['/', '/personal', '/projects/aftermath']) {
    await page.goto(path)
    const small = await page.locator('a:visible, button:visible').evaluateAll((all) =>
      all
        .map((el) => ({ text: el.textContent?.trim().slice(0, 30), box: el.getBoundingClientRect(), inline: Boolean(el.closest('p')) }))
        .filter(({ box, inline }) => !inline && (box.width < 24 || box.height < 24))
        .map(({ text, box }) => `${text} ${Math.round(box.width)}x${Math.round(box.height)}`),
    )
    expect(small, path).toEqual([])
  }
})

test('the chosen control stands out in high contrast mode', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  for (const [path, group] of [
    ['/?role=ml', 'fieldset button'],
    ['/', 'nav[aria-label="Professional or personal"] a'],
    ['/personal', 'nav[aria-label="Professional or personal"] a'],
    ['/', '#projects button[aria-pressed]'],
  ]) {
    await page.goto(path)
    const chosen = page.locator(`${group}:is([aria-pressed="true"], [aria-current])`)
    await expect(chosen).toHaveCount(1)
    const lit = () =>
      page.locator(group).evaluateAll((all) => {
        const probe = document.body.appendChild(document.createElement('i'))
        probe.style.cssText = 'forced-color-adjust: none; background: Highlight'
        const highlight = getComputedStyle(probe).backgroundColor
        return all.filter((e) => getComputedStyle(e).backgroundColor === highlight).map((e) => e.textContent)
      })
    // The fill fades in, so this waits for it.
    await expect.poll(lit, { message: `${group} on ${path}` }).toEqual([await chosen.textContent()])
  }
})
