import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { Metadata } from 'next'
import { profile } from '@/content/profile'
import { knowsAddress } from './site'

/** The picture for a shared link. scripts/share.mjs makes them. A new project uses the one of the home screen until then. */
function picture(name: string) {
  const file = `/share/${name}.jpg`
  return existsSync(join(process.cwd(), 'public', file)) ? file : '/share/professional.jpg'
}

type About = {
  path: string
  title: string
  description: string
  share: { picture: string; alt: string }
}

/** Titles, descriptions and shared links of one page. */
export function pageMeta({ path, title, description, share }: About): Metadata {
  return {
    title: { absolute: title },
    description,
    // Without a known address, naming one would send search engines to the wrong place.
    alternates: knowsAddress ? { canonical: path } : undefined,
    openGraph: {
      type: 'website',
      siteName: profile.name,
      title,
      description,
      url: path,
      images: [{ url: picture(share.picture), width: 1200, height: 630, alt: share.alt }],
    },
    twitter: { card: 'summary_large_image' },
  }
}
