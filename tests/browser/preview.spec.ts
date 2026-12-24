import { devices, expect, test, type Page } from '@playwright/test'
import { projects } from '@/content/projects'

const row = (page: Page, slug: string) => page.locator(`#projects li a[href="/projects/${slug}"]`)
const preview = (page: Page) => page.locator('[data-preview]')
const name = (slug: string) => projects.find((project) => project.slug === slug)!.name

/** Waits until the picture has arrived where it is going. */
const still = async (page: Page) => {
  await expect(preview(page)).toBeVisible()
  await page.waitForTimeout(500)
}

test.describe('with a mouse', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/?scene=still')
    await page.locator('#all-projects').evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 120, behavior: 'instant' }))
  })

  test('a row shows what its project looks like, and never covers its own words', async ({ page }) => {
    await expect(preview(page)).toHaveCount(0)
    for (const project of projects.filter(({ slug }) => ['aftermath', 'kestrel-claims', 'travelmind', 'stub'].includes(slug))) {
      const line = row(page, project.slug)
      await line.scrollIntoViewIfNeeded()
      await line.hover({ position: { x: 300, y: 30 } })
      await still(page)
      const shot = project.shots?.[0]?.name
      if (shot) await expect(preview(page).locator(`img[src="/work/${shot}.webp"]`)).toBeVisible()
      else await expect(preview(page).locator('[data-relief]')).toBeVisible()
      const [card, words] = [(await preview(page).boundingBox())!, (await line.boundingBox())!]
      expect(card.y + card.height <= words.y || card.y >= words.y + words.height, `${project.name}: ${JSON.stringify([card, words])}`).toBe(true)
      expect(card.x).toBeGreaterThanOrEqual(0)
      expect(card.x + card.width).toBeLessThanOrEqual(1440)
      expect(card.y).toBeGreaterThan(0)
      expect(card.y + card.height).toBeLessThanOrEqual(900)
    }
    // It is only a picture: whatever is below it can still be pressed.
    expect(await preview(page).evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none')
    await expect(preview(page)).toHaveAttribute('aria-hidden', 'true')
  })

  test('it follows the pointer along the row and goes when the pointer leaves', async ({ page }) => {
    const line = row(page, 'urbanflow')
    await line.hover({ position: { x: 300, y: 30 } })
    await still(page)
    const before = (await preview(page).boundingBox())!.x
    await line.hover({ position: { x: 700, y: 30 } })
    await still(page)
    expect((await preview(page).boundingBox())!.x - before).toBeCloseTo(400, -1)
    await page.mouse.move(700, 100)
    await expect(preview(page)).toHaveCount(0)
  })

  test('the filters above the list stay in sight', async ({ page }) => {
    const rows = page.locator('#projects li a')
    const filters = (await page.getByRole('group', { name: 'Show', exact: true }).boundingBox())!
    for (let i = 0; i < 4; i++) {
      await rows.nth(i).hover({ position: { x: 200, y: 30 } })
      await still(page)
      expect((await preview(page).boundingBox())!.y, `row ${i + 1}`).toBeGreaterThan(filters.y + filters.height)
    }
  })

  test('it goes when its row goes', async ({ page }) => {
    await row(page, 'kestrel-claims').hover()
    await still(page)
    // With the keyboard, so the pointer stays where it is.
    await page.getByRole('group', { name: 'Show', exact: true }).getByRole('button', { name: 'Agents' }).focus()
    await page.keyboard.press('Enter')
    await expect(row(page, 'kestrel-claims')).toHaveCount(0)
    await expect(preview(page)).toHaveCount(0)
  })

  test('it does not stay behind when the page scrolls', async ({ page }) => {
    await row(page, 'urbanflow').hover()
    await still(page)
    await page.mouse.wheel(0, 1600)
    await expect(preview(page)).toHaveCount(0)
  })
})

test('there is none on a phone', async ({ browser }) => {
  const context = await browser.newContext({ ...devices['Pixel 7'] })
  const page = await context.newPage()
  await page.goto('/?scene=still')
  // The finger stays down for a moment, and the link is not followed.
  await page.evaluate(() => document.addEventListener('click', (event) => event.preventDefault(), true))
  await row(page, 'urbanflow').tap()
  await page.waitForTimeout(400)
  await expect(preview(page)).toHaveCount(0)
  await context.close()
})

test.describe('the title travels into the case study', () => {
  /** What moves by itself while the page changes, with how long it takes. */
  const watch = (page: Page) =>
    page.addInitScript(() => {
      const start = document.startViewTransition?.bind(document)
      if (!start) return
      document.startViewTransition = ((...how: Parameters<typeof start>) => {
        const change = start(...how)
        void change.ready.then(() => {
          const moves = document.getAnimations().flatMap(({ effect }) => (effect instanceof KeyframeEffect && /^::view-transition-group\((title|face)-/.test(effect.pseudoElement ?? '') ? [[effect.pseudoElement!, Number(effect.getTiming().duration)] as const] : []))
          ;(window as unknown as { moves: unknown[] }).moves = [...((window as unknown as { moves?: unknown[] }).moves ?? []), ...moves]
        })
        return change
      }) as typeof document.startViewTransition
    })
  const moves = (page: Page) => page.evaluate(() => (window as unknown as { moves?: [string, number][] }).moves ?? [])

  for (const [from, open] of [
    [
      'the list',
      async (page: Page) => {
        await row(page, 'kestrel-claims').hover()
        await still(page)
        await row(page, 'kestrel-claims').click()
      },
    ],
    ['a featured project', (page: Page) => page.locator('#projects article').first().getByRole('link', { name: /^Open case study/ }).click()],
  ] as const)
    test(`from ${from}`, async ({ page }) => {
      await watch(page)
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto('/?scene=still')
      const slug = from === 'the list' ? 'kestrel-claims' : (await page.locator('#projects article a').first().getAttribute('href'))!.split('/').pop()!
      await open(page)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(name(slug))
      // Only what is being opened goes along: its name, and its picture if the mouse has brought it up.
      const parts = [`::view-transition-group(title-${slug})`, ...(from === 'the list' ? [`::view-transition-group(face-${slug})`] : [])]
      await expect.poll(async () => (await moves(page)).map(([part]) => part).sort().reverse()).toEqual(parts)
      // The new page can be used right away.
      await page.getByRole('link', { name: 'All projects' }).click()
      await expect(page).toHaveURL(/#projects$/)
    })

  test('and on from there to the next one', async ({ page }) => {
    await watch(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`/projects/${projects[0]!.slug}`)
    await page.getByRole('navigation', { name: 'Next project' }).getByRole('link').click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(projects[1]!.name)
    const slug = projects[1]!.slug
    await expect.poll(async () => (await moves(page)).map(([part]) => part).sort().reverse()).toEqual([`::view-transition-group(title-${slug})`, `::view-transition-group(face-${slug})`])
    // The next page starts at its top.
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  })

  test('not with less motion', async ({ page }) => {
    await watch(page)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/?scene=still')
    await row(page, 'kestrel-claims').click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name('kestrel-claims'))
    for (const [part, length] of await moves(page)) expect(length, part).toBeLessThan(1)
  })
})
