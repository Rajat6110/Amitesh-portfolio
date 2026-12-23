/**
 * Sample books, treks and articles show the design until real ones are added.
 * They appear while you work on the site, and never in the published one.
 * To see them in a build: NEXT_PUBLIC_SHOW_SAMPLES=true npm run build
 */
export const showSamples = process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_SHOW_SAMPLES === 'true'

export function visible<T extends { sample?: true }>(entries: T[], show = showSamples): T[] {
  return show ? entries : entries.filter((entry) => !entry.sample)
}

export const onlySamples = (entries: { sample?: true }[]) => entries.length > 0 && entries.every((e) => e.sample)
