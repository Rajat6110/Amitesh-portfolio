import type { NextConfig } from 'next'
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants'

const config = (phase: string): NextConfig => ({
  // Every page is a plain file, so the site can be hosted anywhere.
  output: 'export',
  // The tests build to a folder of their own and leave `out` alone.
  distDir: process.env.SITE_FOLDER,
  images: { unoptimized: true },
  reactStrictMode: true,
  devIndicators: false,
  // Keeps `next dev` from writing its own instruction files for AI tools into the project. Builds still warn about security updates.
  agentRules: false,
  experimental: { agentUpgrade: phase === PHASE_DEVELOPMENT_SERVER ? false : 'security' },
})

export default config
