import { defineConfig } from '@playwright/test'

/** Tests run against two real builds: one with the sample books and treks and without the intro, and the one visitors get. */
export const withSamples = 'http://localhost:4173'
export const published = 'http://localhost:4174'

export default defineConfig({
  testDir: 'tests/browser',
  outputDir: '.cache/test-results',
  fullyParallel: true,
  workers: '100%',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'line',
  use: { baseURL: withSamples, viewport: { width: 1440, height: 900 } },
  webServer: {
    command: 'npm run build:tests && node scripts/serve.mjs .cache/site-samples 4173 .cache/site-published 4174',
    url: published,
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
  },
})
