import { expect, test, type Page } from '@playwright/test'
import { projects } from '@/content/projects'
import { roles } from '@/content/roles'

const ds = roles.find((r) => r.id === 'ds')!
const nameOf = (slug: string) => projects.find((p) => p.slug === slug)!.name

/** Where every row of the project list is on the screen. */
const rows = (page: Page) =>
  page.locator('#projects li:has(> a)').evaluateAll((all) => Object.fromEntries(all.map((row) => [row.querySelector('a')!.getAttribute('href')!, Math.round(row.getBoundingClientRect().top)])))

async function openList(page: Page, path = '/?scene=still') {
  // The part that moves the rows is loaded after everything else.
  await page.goto(path, { waitUntil: 'networkidle' })
  await page.evaluate(() => {
    document.querySelector('#projects ul:has(> li > a)')!.scrollIntoView({ block: 'start', behavior: 'instant' })
    window.scrollBy({ top: -160, behavior: 'instant' })
  })
  await page.waitForTimeout(400)
}

test('a role names its first projects right there, and leads to them', async ({ page }) => {
  await page.goto('/')
  const home = page.locator('section').first()
  await expect(home.getByText('Choose one to see the work for it first')).toBeVisible()
  await home.getByRole('button', { name: ds.title }).click()
  const links = home.getByRole('link').filter({ hasText: new RegExp(ds.featured.map(nameOf).join('|')) })
  await expect(links).toHaveText(ds.featured.map(nameOf))
  await expect(home.getByText('Choose one to see the work for it first')).toBeHidden()
  await links.nth(1).click()
  await expect(page).toHaveURL(new RegExp(`/projects/${ds.featured[1]}$`))
})

for (const width of [1440, 820, 390]) {
  test(`the list is put in order for a role where it stands, and the rows walk to their new places, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await openList(page)
    const control = page.locator('#projects').getByLabel('Sort for')
    const place = () => control.evaluate((e) => Math.round(e.getBoundingClientRect().top))
    const [before, top] = [await rows(page), await place()]

    await control.selectOption({ label: ds.title })
    const during = await rows(page)
    await expect(page).toHaveURL(/role=ds/)
    expect(Math.abs((await place()) - top)).toBeLessThanOrEqual(1)
    await page.waitForTimeout(1300)
    const after = await rows(page)
    expect(Math.abs((await place()) - top)).toBeLessThanOrEqual(1)

    // The rows are in their new order, and most of them were still close to where they came from right after the choice.
    expect(Object.keys(after).slice(0, 3)).toEqual(ds.featured.map((slug) => `/projects/${slug}`))
    const moved = Object.keys(after).filter((row) => Math.abs(after[row]! - before[row]!) > 60)
    expect(moved.length).toBeGreaterThan(5)
    for (const row of moved) expect(Math.abs(during[row]! - before[row]!), row).toBeLessThan(Math.abs(after[row]! - before[row]!) * 0.6)
    // The home screen knows about it too.
    await expect(page.getByRole('button', { name: ds.title, exact: true })).toHaveAttribute('aria-pressed', 'true')
  })
}

test('a filter closes the gaps, and what is gone cannot be reached any more', async ({ page }) => {
  await openList(page)
  await page.getByRole('button', { name: 'Analytics', exact: true }).click()
  const wanted = projects.filter((p) => p.category === 'Analytics')
  await expect(page.locator('#projects li:has(> a):not([inert])')).toHaveCount(wanted.length)
  await expect(page.locator('#projects li:has(> a)')).toHaveCount(wanted.length)
  const list = await page.locator('#projects ul:has(> li > a)').evaluate((e) => Math.round(e.getBoundingClientRect().top))
  await expect.poll(async () => Math.min(...Object.values(await rows(page)))).toBe(list)
})

test('skills can be put in order for a role as well', async ({ page }) => {
  await page.goto('/?scene=still', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Switch to list view' }).click()
  const control = page.locator('#skills').getByLabel('Show for')
  const place = () => control.evaluate((e) => Math.round(e.getBoundingClientRect().top))
  await control.scrollIntoViewIfNeeded()
  const top = await place()
  await control.selectOption({ label: ds.title })
  expect(Math.abs((await place()) - top)).toBeLessThanOrEqual(1)
  await expect(page.locator('#skills h3').first()).toHaveText('Data and analytics')
  await control.selectOption({ label: 'any role' })
  await expect(page.locator('#skills h3').first()).toHaveText('LLMs and agents')
  await expect(page).not.toHaveURL(/role=/)
})

test('with less motion the rows are in place at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openList(page)
  await page.locator('#projects').getByLabel('Sort for').selectOption({ label: ds.title })
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  const first = await rows(page)
  await page.waitForTimeout(500)
  expect(await rows(page)).toEqual(first)
})
