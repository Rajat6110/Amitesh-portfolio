'use client'

import { useLayoutEffect, useRef, type ComponentProps } from 'react'
import { css } from '@/motion/easing'

/** Words that can change. The new ones appear from left to right, as if a light passed over them. */
export function Lit({ on, ...rest }: ComponentProps<'p'> & { on: string | null }) {
  const words = useRef<HTMLParagraphElement>(null)
  const last = useRef(on)

  useLayoutEffect(() => {
    if (last.current === on) return
    last.current = on
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const mask = { maskImage: 'linear-gradient(90deg, #000 40%, transparent 60%)', maskSize: '300% 100%' }
    words.current!.animate([{ ...mask, maskPosition: '100% 0' }, { ...mask, maskPosition: '0 0' }], { duration: 700, easing: css('turn') })
  }, [on])

  return <p ref={words} {...rest} />
}
