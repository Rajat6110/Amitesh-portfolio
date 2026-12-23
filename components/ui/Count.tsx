'use client'

import { useLayoutEffect, useRef } from 'react'
import { useWaiting } from '@/lib/waiting'
import { ease, lengths, part } from '@/motion/easing'

const words = (n: number) => n.toLocaleString('en-US')

/** A real number that counts up when it is first seen. Screen readers and paper always get the finished one. */
export function Count({ to }: { to: number }) {
  const live = useRef<HTMLSpanElement>(null)
  const waiting = useWaiting(live, 0.9)
  const fresh = useRef(false)

  useLayoutEffect(() => {
    const text = live.current!
    if (waiting) {
      fresh.current = true
      text.textContent = '0'
      return
    }
    if (!fresh.current) return
    const start = performance.now()
    const step = (now: number) => {
      const t = part((now - start) / 1000, 0, lengths.scene, ease.ui)
      text.textContent = words(Math.round(to * t))
      if (t < 1) frame = requestAnimationFrame(step)
    }
    let frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [waiting, to])

  return (
    <span className="inline-grid">
      <span ref={live} data-count aria-hidden className="col-start-1 row-start-1 print:hidden">
        {words(to)}
      </span>
      {/* Keeps the room, so nothing next to it moves while it counts. */}
      <span aria-hidden className="invisible col-start-1 row-start-1 print:visible">
        {words(to)}
      </span>
      <span className="sr-only">{words(to)}</span>
    </span>
  )
}
