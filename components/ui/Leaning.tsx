'use client'

import type { ComponentProps, PointerEvent } from 'react'

/** A list of cards that turn to face the pointer. The list item stays flat, so its edge never slips away from under the pointer. */
export function Leaning({ className = '', ...rest }: ComponentProps<'ul'>) {
  function lean(event: PointerEvent) {
    const item = (event.target as Element).closest('li')
    if (!item || event.pointerType === 'touch') return
    const { left, top, width, height } = item.getBoundingClientRect()
    item.style.setProperty('--x', (((event.clientX - left) / width) * 2 - 1).toFixed(2))
    item.style.setProperty('--y', (((event.clientY - top) / height) * 2 - 1).toFixed(2))
  }
  return <ul {...rest} onPointerMove={lean} className={`leaning ${className}`} />
}
