'use client'

import { useRef } from 'react'
import { useScroll } from '@/lib/scroll'

/** Shows how far up the page you are. The browser's own scroll bar does the same job for assistive tools. */
export function AltitudeLine() {
  const line = useRef<HTMLDivElement>(null)

  useScroll((y) => {
    const height = document.documentElement.scrollHeight - window.innerHeight
    const progress = height > 0 ? Math.min(1, Math.max(0, y / height)) : 0
    line.current?.style.setProperty('--climbed', String(progress))
    line.current?.toggleAttribute('data-moving', y > window.innerHeight * 0.35)
  })

  return (
    <div
      ref={line}
      aria-hidden
      data-arrive="5"
      className="group pointer-events-none fixed right-[clamp(0.9rem,1.94vw,1.94rem)] top-[30svh] z-40 hidden h-[39.5svh] w-px bg-paper/30 nav:block print:hidden"
    >
      <span className="absolute -top-2.5 right-[15px] text-[0.8125rem] leading-5 text-paper transition-opacity duration-200 group-data-moving:opacity-0">Summit</span>
      <span className="absolute -bottom-2.5 right-[15px] text-[0.8125rem] leading-5 text-paper transition-opacity duration-200 group-data-moving:opacity-0">Start</span>
      <span className="absolute inset-x-0 bottom-0 origin-bottom bg-accent" style={{ height: 'calc(var(--climbed, 0) * 100%)' }} />
      <span
        className="absolute left-1/2 size-[11px] -translate-x-1/2 translate-y-1/2 rounded-full bg-accent"
        style={{ bottom: 'calc(var(--climbed, 0) * 100%)' }}
      />
    </div>
  )
}
