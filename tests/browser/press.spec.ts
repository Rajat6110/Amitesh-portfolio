import { expect, test } from '@playwright/test'
import { layers } from '@/content/learnings'
import { published } from '../../playwright.config'

const screens = [
  ['laptop', 1440, 900],
  ['small laptop', 1280, 633],
  ['tablet', 820, 1180],
  ['phone', 390, 844],
] as const

for (const [name, width, height] of screens) {
  test(`every "Read the code" opens its repository on a ${name}`, async ({ page, context }) => {
    // GitHub itself is not needed, only the address that opens.
    await context.route('https://github.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>GitHub</title>' }))
    await page.setViewportSize({ width, height })
    await page.goto('/')
    for (const layer of layers) {
      const words = page.locator(`[data-row="${layer.id}"]`).getByText('Read the code')
      await words.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }))
      const { x, y, width, height } = (await words.boundingBox())!
      const opened = context.waitForEvent('page', { timeout: 3000 })
      // A real press at that place, whatever lies on top.
      await page.mouse.click(x + width / 2, y + height / 2)
      const tab = await opened.catch(() => null)
      expect(tab?.url(), layer.name).toBe(layer.repo)
      await tab!.close()
    }
  })

  test(`nothing lies on top of a link or button on a ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    for (const path of ['/', `${published}/?intro=off`, '/personal', `${published}/personal`, '/projects/talent-market-scout', '/no-such-page']) {
      await page.goto(path)
      const covered = await page.locator('a:visible, button:visible').evaluateAll(async (all) => {
        const wrong: string[] = []
        for (const element of all) {
          element.scrollIntoView({ block: 'center', behavior: 'instant' })
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
          if (!element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue
          // Where its words are, or its middle if it has none. Words that only a screen reader gets do not count.
          const words: DOMRect[] = []
          const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
          while (texts.nextNode()) {
            const text = texts.currentNode
            let hidden = !text.textContent!.trim() || !text.parentElement!.checkVisibility({ visibilityProperty: true, opacityProperty: true })
            for (let at = text.parentElement!; at !== element && !hidden; at = at.parentElement!) hidden = getComputedStyle(at).position === 'absolute' && at.offsetWidth <= 1
            if (hidden) continue
            const range = document.createRange()
            range.selectNodeContents(text)
            words.push(...range.getClientRects())
          }
          for (const { left, top, width, height } of words.length ? words : [element.getBoundingClientRect()]) {
            const [x, y] = [left + width / 2, top + height / 2]
            if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue
            const hit = document.elementFromPoint(x, y)
            if (hit && element.contains(hit)) continue
            wrong.push(`"${element.textContent!.trim().slice(0, 40)}" is under <${hit?.tagName.toLowerCase()} class="${hit?.getAttribute('class')?.slice(0, 50)}">`)
            break
          }
        }
        return wrong
      })
      expect(covered, path).toEqual([])
    }
  })
}
