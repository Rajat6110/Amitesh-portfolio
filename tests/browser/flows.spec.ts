import { expect, test } from '@playwright/test'
import { profile } from '@/content/profile'
import { projects } from '@/content/projects'
import { roles } from '@/content/roles'
import { published } from '../../playwright.config'

test('no page prints an error', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('requestfailed', (request) => request.failure()?.errorText !== 'net::ERR_ABORTED' && problems.push(request.url()))
  for (const path of ['/', '/?role=ml', '/personal', ...projects.map((p) => `/projects/${p.slug}`)]) await page.goto(path, { waitUntil: 'networkidle' })
  expect(problems).toEqual([])
})

test('a role changes the summary, the projects and the address', async ({ page }) => {
  await page.goto('/')
  const first = page.locator('#projects article h3').first()
  await expect(first).toHaveText('Talent Market Scout')

  const fde = roles.find((r) => r.id === 'fde')!
  await page.getByRole('button', { name: fde.title, exact: true }).click()
  await expect(page).toHaveURL(/\?role=fde$/)
  await expect(page.getByText(fde.summary)).toBeVisible()
  await expect(first).toHaveText('Kestrel Claim Triage')
  await expect(page.locator('#projects li a').first()).toContainText('Kestrel Claim Triage')

  await page.reload()
  await expect(first).toHaveText('Kestrel Claim Triage')

  await page.getByRole('button', { name: fde.title, exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(first).toHaveText('Talent Market Scout')
})

test('an unknown role in the address is ignored', async ({ page }) => {
  await page.goto('/?role=astronaut')
  await expect(page.getByText(profile.sentence)).toBeVisible()
})

test('the project list can be filtered and opens the case study', async ({ page }) => {
  await page.goto('/')
  const rows = page.locator('#projects li a')
  await expect(rows).toHaveCount(projects.length)
  await page.getByRole('button', { name: 'Live now' }).click()
  await expect(rows).toHaveCount(projects.filter((p) => p.links.live).length)
  await page.getByRole('button', { name: 'Machine learning', exact: true }).first().click()
  await expect(rows).toHaveCount(projects.filter((p) => p.category === 'Machine learning').length)
  await rows.first().click()
  await expect(page).toHaveURL(/\/projects\//)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('the switch works with a click, the keyboard and the back button', async ({ page }) => {
  await page.goto('/?role=ds')
  const nav = page.getByRole('navigation', { name: 'Professional or personal' })
  await nav.getByRole('link', { name: 'Personal' }).click()
  await expect(page).toHaveURL(/\/personal$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('day off')
  await expect(nav.getByRole('link', { name: 'Personal' })).toHaveAttribute('aria-current', 'page')
  await page.goBack()
  await expect(page).toHaveURL(/\/\?role=ds$/)
  await expect(page.getByRole('button', { name: 'Data Scientist' })).toHaveAttribute('aria-pressed', 'true')
  await nav.getByRole('link', { name: 'Personal' }).focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/personal$/)
})

test('the header gets out of the way and comes back', async ({ page }) => {
  await page.goto('/')
  const link = page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Skills' })
  await expect(link).toBeVisible()
  await page.mouse.wheel(0, 900)
  await expect(link).toBeHidden()
  await expect(page.getByRole('navigation', { name: 'Professional or personal' })).toBeVisible()
  await page.mouse.wheel(0, -300)
  await expect(link).toBeVisible()
})

test('the phone menu opens, closes with Escape and jumps to a section', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  const open = page.getByRole('button', { name: 'Open the menu' })
  await open.click()
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(open).toBeFocused()
  await open.click()
  await menu.getByRole('link', { name: 'Experience' }).click()
  await expect(menu).toBeHidden()
  await expect(page.locator('#experience')).toBeInViewport()
})

test('the skills map and list lead to the projects', async ({ page }) => {
  await page.goto('/')
  const skill = page.locator('#skills').getByRole('button', { name: 'XGBoost' })
  await skill.focus()
  const answer = page.locator('#skills').getByRole('link', { name: 'UrbanFlow' })
  await expect(answer).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('#skills a').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(skill).toBeFocused()
  await page.getByRole('button', { name: 'Switch to list view' }).click()
  await expect(page.getByRole('button', { name: 'Switch to map view' })).toBeVisible()
  await expect(skill).toHaveAttribute('aria-expanded', 'true')
  await answer.click()
  await expect(page).toHaveURL(/\/projects\/urbanflow$/)
})

test('books show their idea and treks move the map', async ({ page }) => {
  await page.goto('/personal')
  const book = page.locator('#books button').nth(3)
  await book.click()
  await expect(book).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#books [aria-live]').first()).toContainText('The Pragmatic Programmer')
  const pin = page.locator('.trek-map')
  const before = await pin.evaluate((el) => getComputedStyle(el).transform)
  await page.locator('#treks li button').nth(1).click()
  await expect(page.locator('#treks figure:not([inert])')).toContainText('Second trek')
  await expect.poll(() => pin.evaluate((el) => getComputedStyle(el).transform)).not.toBe(before)
})

test('the email address can be copied', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await page.getByRole('button', { name: 'Copy email' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(profile.email)
})

test('no link inside the site is dead', async ({ page, request }) => {
  const seen = new Set<string>()
  for (const base of ['http://localhost:4173', published]) {
    for (const path of ['/', '/personal', ...projects.map((p) => `/projects/${p.slug}`), '/no-such-page']) {
      await page.goto(base + path)
      const links = await page.locator('a').evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href))
      for (const link of links) {
        expect(link, path).not.toBe('')
        if (!link.startsWith(base) || seen.has(link)) continue
        seen.add(link)
        const { pathname, hash } = new URL(link)
        if (hash && pathname === path) {
          await expect(page.locator(hash), `${link} on ${path}`).toHaveCount(1)
          continue
        }
        const response = await request.get(base + pathname)
        expect(response.status(), link).toBe(200)
        if (hash) expect(await response.text(), `${link} on ${path}`).toContain(`id="${hash.slice(1)}"`)
      }
    }
  }
  expect(seen.size).toBeGreaterThan(40)
})

test('an unknown address gets the 404 page', async ({ page }) => {
  const response = await page.goto('/projects/no-such-project')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You’ve gone off trail')
})

test('visitors never see sample content', async ({ page }) => {
  await page.goto(`${published}/personal`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  for (const id of ['books', 'writing', 'treks']) await expect(page.locator(`#${id}`)).toHaveCount(0)
  await expect(page.getByText(/First trek|Your one idea|Your hobby/)).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Sections' }).getByRole('link')).toHaveText(['Side projects'])
})
