import { expect, test, type Page } from '@playwright/test'
import sharp from 'sharp'
import { profile } from '@/content/profile'
import { projects } from '@/content/projects'
import { published } from '../../playwright.config'

/** What search engines and shared links get to see. The published test site knows its own address. */
const pages = ['/', '/personal', ...projects.map(({ slug }) => `/projects/${slug}`)]
const meta = (page: Page, name: string) => page.locator(`head meta[name="${name}"], head meta[property="${name}"]`).first().getAttribute('content')

test('every page has its own title, description and picture for shared links', async ({ page, request }) => {
  const titles = new Set<string>()
  const descriptions = new Set<string>()
  const pictures = new Set<string>()
  for (const path of pages) {
    await page.goto(published + path)
    const title = await page.title()
    expect(title, path).toContain(profile.name)
    expect(title.length, `${path}: ${title}`).toBeLessThanOrEqual(70)
    titles.add(title)

    const description = (await meta(page, 'description'))!
    expect(description.length, `${path}: ${description}`).toBeGreaterThan(50)
    expect(description.length, `${path}: ${description}`).toBeLessThanOrEqual(200)
    descriptions.add(description)

    expect(await meta(page, 'og:title'), path).toBeTruthy()
    expect(await meta(page, 'og:description'), path).toBe(description)
    expect(await meta(page, 'og:url'), path).toBe(new URL(path, published).href.replace(/\/$/, ''))
    expect(await meta(page, 'og:image:alt'), path).toBeTruthy()
    expect(await meta(page, 'twitter:card'), path).toBe('summary_large_image')

    const picture = (await meta(page, 'og:image'))!
    expect(picture, path).toContain(published)
    pictures.add(picture)
  }
  expect(titles.size).toBe(pages.length)
  expect(descriptions.size).toBe(pages.length)
  // Both modes and every project look different when they are shared.
  expect(pictures.size).toBe(pages.length)
  for (const picture of pictures) {
    const response = await request.get(picture)
    expect(response.status(), picture).toBe(200)
    const { width, height, size } = await sharp(await response.body()).metadata()
    expect([width, height], picture).toEqual([1200, 630])
    // Some chat apps leave out larger ones.
    expect(size, picture).toBeLessThan(300_000)
  }
})

test('a page has one address, whatever role was chosen', async ({ page }) => {
  await page.goto(`${published}/?role=fde`)
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', published)
  await page.goto(`${published}/projects/aftermath`)
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', `${published}/projects/aftermath`)
})

test('a site that does not know its address claims none', async ({ page, request }) => {
  await page.goto('/')
  await expect(page.locator('link[rel=canonical]')).toHaveCount(0)
  expect(await (await request.get('/robots.txt')).text()).not.toContain('Sitemap')
})

test('search engines find every page', async ({ request }) => {
  const robots = await (await request.get(`${published}/robots.txt`)).text()
  expect(robots).toContain(`Sitemap: ${published}/sitemap.xml`)
  const map = await (await request.get(`${published}/sitemap.xml`)).text()
  const listed = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, address]) => address)
  expect(listed).toEqual(pages.map((path) => new URL(path, published).href.replace(/\/$/, '')))
  for (const address of listed) expect((await request.get(address!)).status(), address).toBe(200)
})

test('the site has an icon everywhere', async ({ page, request }) => {
  await page.goto('/')
  for (const link of await page.locator('head link[rel=icon], head link[rel=apple-touch-icon]').all()) {
    const href = (await link.getAttribute('href'))!
    expect((await request.get(href)).status(), href).toBe(200)
  }
  await expect(page.locator('head link[rel=apple-touch-icon]')).toHaveCount(1)
  expect((await request.get('/favicon.ico')).status()).toBe(200)
})

test('search engines learn who this is about', async ({ page }) => {
  await page.goto(published)
  const about = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
  expect(about['@type']).toBe('ProfilePage')
  expect(about.mainEntity).toMatchObject({ '@type': 'Person', name: profile.name, sameAs: [profile.github.href, profile.linkedin.href] })
})
