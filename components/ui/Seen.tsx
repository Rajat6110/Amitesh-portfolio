'use client'

import { useRef, type ComponentProps } from 'react'
import { useWaiting } from '@/lib/waiting'

/** Carries `data-waiting` until this much of it has been in view for the first time. CSS does the rest. */
export function Seen({ share, ...rest }: ComponentProps<'div'> & { share?: number }) {
  const box = useRef<HTMLDivElement>(null)
  const waiting = useWaiting(box, share)
  return <div ref={box} data-waiting={waiting || undefined} {...rest} />
}
