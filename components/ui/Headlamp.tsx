'use client'

import { useEffect } from 'react'

/** Everything with contour lines that appear in the light. See "buttons" in app/globals.css. */
const surfaces = '.button, .chip, .lamp'

/** Carries the light: tells whatever the pointer is over where exactly it is. The rest is CSS. */
export function Headlamp() {
  useEffect(() => {
    const control = new AbortController()

    function shine(surface: HTMLElement, x: number, y: number) {
      const { left, top } = surface.getBoundingClientRect()
      surface.style.setProperty('--lx', `${Math.round(x - left)}px`)
      surface.style.setProperty('--ly', `${Math.round(y - top)}px`)
    }

    function follow({ target, clientX, clientY }: PointerEvent) {
      if (!(target instanceof Element)) return
      for (let at = target.closest<HTMLElement>(surfaces); at; at = at.parentElement?.closest<HTMLElement>(surfaces) ?? null) shine(at, clientX, clientY)
      // Some links are larger than the button in them, which lights up as well.
      for (const inside of target.closest('a')?.querySelectorAll<HTMLElement>('.button') ?? []) shine(inside, clientX, clientY)
    }

    // A finger does not hover, so its light appears where it comes down.
    for (const type of ['pointermove', 'pointerdown'] as const) document.addEventListener(type, follow, { passive: true, signal: control.signal })
    return () => control.abort()
  }, [])
  return null
}
