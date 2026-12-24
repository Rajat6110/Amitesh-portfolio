'use client'

import type { ComponentProps, PointerEvent } from 'react'

/** Tells a thing where the pointer is on it, from -1 to 1 both ways. The CSS turns it from there. */
function look(thing: HTMLElement, { clientX, clientY, pointerType }: PointerEvent) {
  if (pointerType === 'touch') return
  const { left, top, width, height } = thing.getBoundingClientRect()
  thing.style.setProperty('--x', (((clientX - left) / width) * 2 - 1).toFixed(2))
  thing.style.setProperty('--y', (((clientY - top) / height) * 2 - 1).toFixed(2))
}

/** A list of cards that turn to face the pointer. The list item stays flat, so its edge never slips away from under the pointer. */
export function Leaning({ className = '', ...rest }: ComponentProps<'ul'>) {
  function lean(event: PointerEvent) {
    const item = (event.target as Element).closest('li')
    if (item) look(item, event)
  }
  return <ul {...rest} onPointerMove={lean} className={`leaning ${className}`} />
}

/** One thing that turns with the pointer while it is over this box, and back when it leaves. */
export function Turning(props: ComponentProps<'div'>) {
  return (
    <div
      {...props}
      data-turning
      onPointerMove={(event) => look(event.currentTarget, event)}
      onPointerLeave={({ currentTarget: { style } }) => {
        style.setProperty('--x', '0')
        style.setProperty('--y', '0')
      }}
    />
  )
}
