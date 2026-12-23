import type { MetadataRoute } from 'next'
import { projects } from '@/content/projects'
import { siteUrl } from '@/lib/site'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/personal', ...projects.map(({ slug }) => `/projects/${slug}`)].map((path) => ({ url: siteUrl + path }))
}
