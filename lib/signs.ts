/** The small sign on a button. It says what a press does, so nobody lands in a new tab or a download by surprise. */
export type Sign = 'trail' | 'back' | 'out' | 'download' | 'github' | 'linkedin' | 'play' | 'mail' | 'phone' | 'copy' | 'done' | 'map' | 'list' | 'skip' | 'again'

/** Sites with a sign of their own, and everything below them. */
const sites: [host: string, sign: Sign][] = [
  ['github.com', 'github'],
  ['linkedin.com', 'linkedin'],
  ['loom.com', 'play'],
  ['youtube.com', 'play'],
  ['youtu.be', 'play'],
]

/** The address decides, so the sign is always right. */
export function signFor(href: string, download = false): Sign {
  if (download) return 'download'
  if (href.startsWith('mailto:')) return 'mail'
  if (href.startsWith('tel:')) return 'phone'
  if (href.endsWith('.pdf')) return 'out'
  if (href === '/' || href.startsWith('/#')) return 'back'
  // Everything else on this site is one step further along the trail.
  if (!href.startsWith('http')) return 'trail'
  const { hostname } = new URL(href)
  return sites.find(([host]) => hostname === host || hostname.endsWith(`.${host}`))?.[1] ?? 'out'
}
