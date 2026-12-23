import { expect, test, type Page } from '@playwright/test'

const at = (page: Page) => page.evaluate(() => Math.round(scrollY))

/** The scroll position in each frame of the next `time` milliseconds. */
const watch = (page: Page, time: number) =>
  page.evaluate(
    (time) =>
      new Promise<number[]>((done) => {
        const seen: number[] = []
        const start = performance.now()
        const look = () => {
          seen.push(Math.round(scrollY))
          if (performance.now() - start < time) requestAnimationFrame(look)
          else done(seen)
        }
        requestAnimationFrame(look)
      }),
    time,
  )

async function open(page: Page, path = '/?scene=still') {
  await page.goto(path)
  await expect(page.locator('html')).toHaveClass(/lenis/)
  await page.evaluate(() => document.fonts.ready)
}

test('a mouse wheel moves the page softly and ends where it should', async ({ page }) => {
  await open(page)
  await page.mouse.move(700, 500)
  const frames = watch(page, 900)
  await page.mouse.wheel(0, 600)
  const seen = [...new Set(await frames)]
  expect(seen.length).toBeGreaterThan(8)
  expect(seen).toEqual([...seen].sort((a, b) => a - b))
  await expect.poll(() => at(page)).toBe(600)
})

test('a key takes over from the wheel at once', async ({ page }) => {
  await open(page)
  await page.mouse.move(700, 500)
  await page.mouse.wheel(0, 3000)
  await page.waitForTimeout(150)
  await page.keyboard.press('Home')
  await expect.poll(() => at(page)).toBe(0)
  await page.waitForTimeout(400)
  expect(await at(page)).toBe(0)
})

test('changing the page ends the glide, forwards and back', async ({ page }) => {
  await open(page)
  await page.mouse.move(700, 500)
  await page.mouse.wheel(0, 2400)
  await page.waitForTimeout(120)
  await page.locator('body > header').getByRole('link', { name: 'Personal', exact: true }).click()
  await expect(page).toHaveURL(/\/personal$/)
  await page.waitForTimeout(700)
  expect(await at(page)).toBe(0)
  await page.mouse.wheel(0, 1200)
  await page.waitForTimeout(100)
  await page.goBack()
  await expect(page).toHaveURL(/scene=still$/)
  await page.waitForTimeout(300)
  const [first, ...rest] = await watch(page, 500)
  expect(rest.every((y) => y === first)).toBe(true)
})

test('a link to a section glides there and takes the focus along', async ({ page }) => {
  await open(page)
  const frames = watch(page, 700)
  await page.getByRole('link', { name: 'View projects' }).click()
  const seen = [...new Set(await frames)]
  expect(seen.length).toBeGreaterThan(8)
  await expect(page).toHaveURL(/#projects$/)
  await expect.poll(() => page.locator('#projects').evaluate((e) => Math.round(e.getBoundingClientRect().top))).toBe(80)
  await expect(page.locator('#projects')).toBeFocused()
})

test('the back button takes over from a link that is still on its way', async ({ page }) => {
  await open(page)
  await page.getByRole('link', { name: 'View projects' }).click()
  await page.waitForTimeout(350)
  const between = await at(page)
  expect(between).toBeGreaterThan(0)
  await page.goBack()
  await expect.poll(() => at(page)).toBe(0)
  await page.waitForTimeout(900)
  expect(await at(page)).toBe(0)
})

test('from the keyboard a link to a section goes there at once', async ({ page }) => {
  await open(page)
  await page.getByRole('link', { name: 'View projects' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#projects')).toBeFocused()
  expect(await page.locator('#projects').evaluate((e) => Math.round(e.getBoundingClientRect().top))).toBe(80)
})

test('with less motion the page scrolls the way the browser does it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?scene=still', { waitUntil: 'networkidle' })
  await expect(page.locator('html')).not.toHaveClass(/lenis/)
  await page.getByRole('link', { name: 'View projects' }).click()
  expect(await page.locator('#projects').evaluate((e) => Math.round(e.getBoundingClientRect().top))).toBe(80)
})

test.describe('in Personal', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  for (const name of ['Books', 'Treks']) {
    test(`the link to ${name} leads to the very top of the section, where the full header has room`, async ({ page }) => {
      await open(page, '/personal?scene=still')
      await page.locator('body > header nav').getByRole('link', { name, exact: true }).click()
      await expect.poll(() => page.locator(`#${name.toLowerCase()}`).evaluate((e) => Math.abs(Math.round(e.getBoundingClientRect().top)))).toBe(0)
      await expect(page.locator('body > header')).toHaveAttribute('data-look', 'top')
    })
  }

  for (const height of [900, 1300]) {
    test(`the menu marks the section a link led to, in a window ${height} pixels high`, async ({ page }) => {
      await page.setViewportSize({ width: 2560, height })
      await open(page, '/personal?scene=still')
      const menu = page.locator('body > header nav')
      for (const name of ['Treks', 'Other hobbies', 'Books', 'Writing']) {
        // From the keyboard, so the pointer does not rest on the menu.
        await menu.getByRole('link', { name, exact: true }).press('Enter')
        await expect(menu.locator('[aria-current=true]')).toHaveText(name)
      }
    })
  }

  for (const width of [390, 768, 1200, 1440, 1920]) {
    test(`at ${width} pixels no title slides under the words of the header`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/personal?scene=still')
      await page.evaluate(() => document.fonts.ready)
      const touching = await page.evaluate(async () => {
        const found: string[] = []
        const header = document.querySelector<HTMLElement>('body > header')!
        const box = (node: Node) => {
          const range = document.createRange()
          range.selectNodeContents(node)
          return range.getBoundingClientRect()
        }
        for (const title of document.querySelectorAll<HTMLElement>('main h2')) {
          const start = title.closest('section')!.getBoundingClientRect().top + scrollY
          for (let y = Math.max(0, start - 60); y <= start + 90; y += 6) {
            window.scrollTo({ top: y, behavior: 'instant' })
            for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
            // On its solid bar the header covers whatever passes below it. Otherwise its words stand directly on the page.
            if (header.dataset.look !== 'top') continue
            const { left, right, top, bottom } = box(title)
            const air = (bottom - top - parseFloat(getComputedStyle(title).fontSize) * 0.72) / 2
            for (const part of header.querySelectorAll('[data-wordmark], nav a, [data-side]')) {
              const b = box(part)
              if (b.width && b.left < right && b.right > left && b.top < bottom - air && b.bottom > top + air) found.push(`${title.textContent} under ${part.textContent} at ${Math.round(y - start)}`)
            }
          }
        }
        return found
      })
      expect(touching).toEqual([])
    })
  }
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true })
  test('scrolling is left to the phone, and links glide', async ({ page }) => {
    await page.goto('/?scene=still', { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    await expect(page.locator('html')).not.toHaveClass(/lenis/)
    const frames = watch(page, 700)
    await page.getByRole('link', { name: 'View projects' }).tap()
    expect(new Set(await frames).size).toBeGreaterThan(8)
    await expect.poll(() => page.locator('#projects').evaluate((e) => Math.round(e.getBoundingClientRect().top))).toBe(80)
    await expect(page.locator('#projects')).toBeFocused()
  })
})
