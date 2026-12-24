/**
 * Set NEXT_PUBLIC_SITE_URL to the final address, for example https://amitesh.dev. Shared links, their pictures and
 * search engines need it. Render and Vercel tell their own address, so there it is only needed for a domain of your own.
 */
const address =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
export const knowsAddress = Boolean(address)
export const siteUrl = (address || 'http://localhost:3000').replace(/\/+$/, '')

type Opening = 'live' | 'video' | 'off'

/**
 * What a first visit to the home screen opens with.
 * live:  the mountain builds itself from data, drawn in the browser
 * video: plays public/intro.mp4 instead. Put the file there first
 * off:   goes straight to the home screen
 */
export const opening: Opening = (process.env.NEXT_PUBLIC_INTRO as Opening | undefined) ?? 'live'
