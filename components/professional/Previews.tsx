'use client'

import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { arriving } from '@/components/ui/Moving'
import { Picture } from '@/components/ui/Shot'
import { Travelling } from '@/components/ui/Travelling'
import type { Card } from '@/lib/cards'
import { clamp, lengths } from '@/motion/easing'
import { Relief } from './Relief'

/** In pixels. */
const size = { width: 320, height: 200 }
const gap = 12

/** The best place for the picture: right above the row, or right below it if it would hide what stands above the list. */
function beside(row: DOMRect, list: DOMRect, x: number) {
  const above = row.top - gap - size.height
  const below = row.bottom + gap
  const fits = below + size.height <= window.innerHeight
  const top = above >= Math.max(list.top, 0) || !fits ? above : below
  return top < 0 ? null : { left: clamp(x - size.width / 2, gap, document.documentElement.clientWidth - size.width - gap), top }
}

/**
 * With a mouse, every row of the list shows what its project looks like. The picture stands on the row and goes along
 * with the pointer, so it never covers the words of the row. It says nothing new, so it is hidden from screen readers.
 * `projects` are the ones that have a row right now.
 */
export function Previews({ projects, opening, children }: { projects: Card[]; opening: string | undefined; children: ReactNode }) {
  const list = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement | null>(null)
  const place = useRef('')
  const [slug, setSlug] = useState<string | null>(null)
  const project = projects.find((card) => card.slug === slug)

  const hide = () => setSlug(null)
  useEffect(() => {
    if (!slug) return
    window.addEventListener('scroll', hide, { passive: true, once: true })
    return () => window.removeEventListener('scroll', hide)
  }, [slug])

  function follow({ target, clientX, pointerType }: PointerEvent) {
    const row = (target as Element).closest<HTMLElement>('[data-slug]')
    const spot = row && pointerType === 'mouse' && window.innerWidth >= 1024 && beside(row.getBoundingClientRect(), list.current!.getBoundingClientRect(), clientX)
    if (!spot) return hide()
    place.current = `translate(${spot.left}px, ${spot.top}px)`
    if (frame.current) frame.current.style.transform = place.current
    setSlug(row.dataset.slug!)
  }

  /** It appears where it belongs. Only from then on it slides. */
  const appear = useCallback((element: HTMLDivElement | null) => {
    frame.current = element
    if (element) element.style.transform = place.current
  }, [])

  return (
    <div ref={list} onPointerMove={follow} onPointerLeave={hide}>
      {children}
      <AnimatePresence>
        {project && (
          <m.div key="preview" ref={appear} data-preview aria-hidden className="preview" style={size} initial={arriving({ opacity: 0 })} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: lengths.feedback }}>
            <AnimatePresence initial={false}>
              <m.div key={project.slug} className="absolute inset-0" initial={arriving({ opacity: 0 })} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                <Travelling part="face" slug={project.slug} going={opening === project.slug}>
                  {project.shot ? <Picture name={project.shot} alt="" sizes={`${size.width}px`} priority className="size-full rounded-none border-0 object-cover object-top" /> : <Relief name={project.name} />}
                </Travelling>
              </m.div>
            </AnimatePresence>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
