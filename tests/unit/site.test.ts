import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

type Settings = Partial<Record<'NEXT_PUBLIC_SITE_URL' | 'VERCEL_PROJECT_PRODUCTION_URL' | 'RENDER_EXTERNAL_URL', string>>

/** Reads the address the way a build does on a host with these settings. */
async function addressWith(settings: Settings) {
  for (const [name, value] of Object.entries(settings)) vi.stubEnv(name, value)
  const { siteUrl, knowsAddress } = await import('@/lib/site')
  return { siteUrl, knowsAddress }
}

describe('the address of the site', () => {
  beforeEach(() => {
    vi.resetModules()
    for (const name of ['NEXT_PUBLIC_SITE_URL', 'VERCEL_PROJECT_PRODUCTION_URL', 'RENDER_EXTERNAL_URL']) vi.stubEnv(name, undefined)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  test('comes from Render when the site is built there', async () => {
    expect(await addressWith({ RENDER_EXTERNAL_URL: 'https://example.onrender.com' })).toEqual({ siteUrl: 'https://example.onrender.com', knowsAddress: true })
  })

  test('comes from Vercel when the site is built there', async () => {
    expect(await addressWith({ VERCEL_PROJECT_PRODUCTION_URL: 'example.vercel.app' })).toEqual({ siteUrl: 'https://example.vercel.app', knowsAddress: true })
  })

  test('is a domain of your own as soon as one is set, on any host', async () => {
    const own = { NEXT_PUBLIC_SITE_URL: 'https://amitesh.dev/' }
    expect(await addressWith({ ...own, RENDER_EXTERNAL_URL: 'https://example.onrender.com', VERCEL_PROJECT_PRODUCTION_URL: 'example.vercel.app' })).toEqual({ siteUrl: 'https://amitesh.dev', knowsAddress: true })
  })

  test('is unknown on your own computer', async () => {
    expect((await addressWith({})).knowsAddress).toBe(false)
  })
})
