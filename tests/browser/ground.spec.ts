import { expect, test, type Page } from '@playwright/test'
import sharp from 'sharp'
import { ground } from '@/components/professional/ridges'
import { camps } from '@/content/experience'

const settle = (page: Page) => page.evaluate(async () => { for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame) })

test.describe('the skill map', () => {
  /** How much of every line can be seen, from the lowest ground to the highest peak. */
  const lines = (page: Page) => page.locator('#map-lines path').evaluateAll((all) => all.map((line) => Number(getComputedStyle(line).strokeOpacity)))

  test('the ground rises from the peaks when it is seen for the first time', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/?scene=still')
    await expect.poll(async () => Math.max(...(await lines(page)))).toBe(0)
    // The names are there from the start. Only the ground comes in.
    await expect(page.locator('#skills li button').first()).toHaveCSS('opacity', '1')

    // Every line stops after a quarter of a second, so there is time to look.
    await page.evaluate(() => {
      document.addEventListener('transitionrun', ({ target }) => {
        if (target instanceof Element && target.closest('#map-lines'))
          for (const move of target.getAnimations()) {
            move.pause()
            move.currentTime = 650
          }
      })
    })
    await page.locator('#skills li button').first().evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight / 3, behavior: 'instant' }))
    await expect.poll(async () => Math.max(...(await lines(page)))).toBe(1)
    const now = await lines(page)
    expect(now[0]).toBe(0)
    expect(now).toEqual([...now].sort((a, b) => a - b))

    await page.evaluate(() => document.getAnimations().forEach((move) => move.timeline === document.timeline && move.finish()))
    await expect.poll(async () => Math.min(...(await lines(page)))).toBe(1)
  })

  test('no line needs a layer of its own while the ground rises', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/?scene=still')
    const devtools = await page.context().newCDPSession(page)
    const counts: number[] = []
    devtools.on('LayerTree.layerTreeDidChange', ({ layers = [] }) => counts.push(layers.filter((layer) => layer.drawsContent && layer.width > 300 && layer.height > 200).length))
    await devtools.send('LayerTree.enable')
    await page.locator('#skills li button').first().evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight / 3, behavior: 'instant' }))
    await expect.poll(async () => Math.min(...(await lines(page)))).toBe(1)
    expect(counts.length).toBeGreaterThan(0)
    expect(Math.max(...counts)).toBeLessThan(15)
  })

  test('the map is complete with less motion and on paper', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/?scene=still')
    await settle(page)
    expect(Math.min(...(await lines(page)))).toBe(1)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.reload()
    await expect.poll(async () => Math.max(...(await lines(page)))).toBe(0)
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
    await page.emulateMedia({ media: 'print' })
    expect(Math.min(...(await lines(page)))).toBe(1)
  })
})

test.describe('the climb', () => {
  const light = ([r, g, b]: number[]) => {
    const [x, y, z] = [r!, g!, b!].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * x! + 0.7152 * y! + 0.0722 * z!
  }

  for (const [width, height] of [[1440, 900], [1280, 633], [1920, 1080]] as const)
    test(`the names beside the trail can be read at every camp, ${width} by ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/?scene=still')
      await page.addStyleTag({ content: '[data-pinned] ol button span, .next-camp { color: transparent !important; transition: none !important }' })
      const buttons = page.locator('#experience button')
      for (let i = 0; i < camps.length; i++) {
        await buttons.nth(i).click()
        await page.waitForTimeout(1300)
        const picture = await page.screenshot()
        const next = i === camps.length - 1 ? await page.locator('.next-camp').all() : []
        for (const label of [...(await buttons.locator('> span').all()), ...next]) {
          const box = (await label.boundingBox())!
          if (box.width < 5) continue
          const { data, info } = await sharp(picture)
            .extract({ left: Math.round(box.x), top: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) })
            .removeAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true })
          const lights = Array.from({ length: info.width * info.height }, (_, k) => light([...data.subarray(k * 3, k * 3 + 3)])).sort((a, b) => a - b)
          // The dots of the trail are small and bright. Everything else counts.
          const ground = lights[Math.floor(lights.length * 0.97)]!
          const words = light([0xc4, 0xc3, 0xc2])
          expect((words + 0.05) / (ground + 0.05), `${await label.textContent()} at camp ${i + 1}`).toBeGreaterThan(4.5)
        }
      }
    })

  test('the words about the next camp keep clear of the trail', async ({ page }) => {
    await page.goto('/?scene=still')
    for (const [width, height] of [[1280, 633], [1366, 657], [1440, 900], [1920, 1080], [2560, 1300]] as const) {
      await page.setViewportSize({ width, height })
      await settle(page)
      // The hills are drawn on a sheet of 1600 by 1000, which is stretched over the whole scene.
      const [sheet, words] = await page.evaluate(() =>
        [document.querySelector('#experience svg:has([data-rim])')!, [...document.querySelectorAll('.next-camp')].find((e) => e.getBoundingClientRect().width > 0)!].map((e) => {
          const { x, y, width, height } = e.getBoundingClientRect()
          return { x, y, width, height }
        }),
      )
      for (let x = words!.x; x <= words!.x + words!.width; x += 4) {
        const trail = sheet!.y + (ground(((x - sheet!.x) / sheet!.width) * 1600) / 1000) * sheet!.height
        expect(Math.min(Math.abs(trail - words!.y), Math.abs(trail - words!.y - words!.height)), `at ${x}, ${width} by ${height}`).toBeGreaterThan(6)
        expect(trail < words!.y || trail > words!.y + words!.height, `crossed at ${x}, ${width} by ${height}`).toBe(true)
      }
    }
  })

  test('the ridges catch the light of the sun, more of it the closer they are', async ({ page }) => {
    await page.goto('/?scene=still')
    const rims = page.locator('#experience [data-rim]:visible')
    await expect(rims).toHaveCount(2)
    // The light belongs to the sun: it comes with it while somebody climbs.
    await page.locator('#experience').evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + scrollY + innerHeight * 0.1, behavior: 'instant' }))
    const now = () => rims.evaluateAll((all) => all.map((rim) => Number(getComputedStyle(rim).opacity)))
    await expect.poll(async () => (await now())[0]).toBeLessThan(0.5)
    await page.locator('#experience').evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().bottom + scrollY - innerHeight, behavior: 'instant' }))
    await expect.poll(async () => (await now())[0]).toBe(1)
  })
})
