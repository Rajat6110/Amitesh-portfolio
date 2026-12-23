/** Set NEXT_PUBLIC_SITE_URL to the final address, so shared links and pictures point to the right place. */
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

type Opening = 'live' | 'video' | 'off'

/**
 * What a first visit to the home screen opens with.
 * live:  the mountain builds itself from data, drawn in the browser
 * video: plays public/intro.mp4 instead. Put the file there first
 * off:   goes straight to the home screen
 */
export const opening: Opening = (process.env.NEXT_PUBLIC_INTRO as Opening | undefined) ?? 'live'
