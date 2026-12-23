import type { NextConfig } from 'next'

const config: NextConfig = {
  // Every page is a plain file, so the site can be hosted anywhere.
  output: 'export',
  images: { unoptimized: true },
  reactStrictMode: true,
  devIndicators: false,
  // Next.js would otherwise write its own instruction files for AI tools into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
}

export default config
