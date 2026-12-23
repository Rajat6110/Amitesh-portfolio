import type { MetadataRoute } from 'next'
import { knowsAddress, siteUrl } from '@/lib/site'

export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: knowsAddress ? `${siteUrl}/sitemap.xml` : undefined }
}
