'use client'

import { LazyMotion, MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import { afterIntro, whenQuiet } from '@/lib/quiet'

async function features() {
  await new Promise<void>(whenQuiet)
  await afterIntro()
  return (await import('@/motion/moving')).default
}

/**
 * Inside this, an element with `layout` walks to its new place when the order changes, instead of jumping there.
 * Until Motion has loaded, and with reduced motion, it is simply there.
 */
export function Moving({ children }: { children: ReactNode }) {
  return (
    <LazyMotion strict features={features}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  )
}
