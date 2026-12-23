'use client'

import { useEffect, useRef } from 'react'

/** Calls back at most once per frame while the page scrolls or changes size, and once at the start. */
export function useScroll(callback: (y: number) => void) {
  const latest = useRef(callback)
  useEffect(() => {
    latest.current = callback
  })
  useEffect(() => {
    let frame = 0
    const run = () => {
      frame = 0
      latest.current(window.scrollY)
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(run)
    }
    queue()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [])
}

/** The section that fills most of the screen. At the very end of the page it is the last one, however short. */
export function currentSection(ids: string[]): string | null {
  const over = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
  // In a very tall window the next section can be in full view as well, but people read at the top.
  const line = over ? Infinity : Math.min(window.innerHeight * 0.42, 400)
  let current: string | null = null
  for (const id of ids) {
    const element = document.getElementById(id)
    if (element && element.getBoundingClientRect().top <= line) current = id
  }
  return current
}
