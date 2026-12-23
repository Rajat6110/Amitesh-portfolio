'use client'

import { LazyMotion, MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import { afterIntro, whenQuiet } from '@/lib/quiet'

let here = false

/** How something looks before it moves in. As long as Motion is not here, it has to be in place at once. */
export const arriving = <T,>(look: T) => (here ? look : false)

async function features() {
  await new Promise<void>(whenQuiet)
  await afterIntro()
  try {
    const { default: moving } = await import('@/motion/moving')
    here = true
    return moving
  } catch {
    // Without it everything still works, only without the movement.
    return new Promise<never>(() => {})
  }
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
