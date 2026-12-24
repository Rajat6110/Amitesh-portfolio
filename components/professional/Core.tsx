'use client'

import { useRef, type CSSProperties, type ReactNode } from 'react'
import { pullApart } from '@/motion/scroll/core'
import { dial } from '@/motion/scroll/dial'
import { useScenes } from '@/motion/scroll/scenes'
import { closed } from '@/three/core/layout'

/** The core sample and its rows. Scrolling pulls the layers apart, and each row is tied to its layer once that is in place. */
export function Core({ className, ratio, children }: { className?: string; /** The shape of the picture: its width for a height of 1. */ ratio: number; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)

  useScenes(() => {
    const picture = root.current!.querySelector<HTMLElement>('[data-core]')!
    // From the top of the picture down.
    const layers = [...picture.querySelectorAll<HTMLElement>('[data-layer]')].reverse()
    const ties = [...root.current!.querySelectorAll<HTMLElement>('[data-row]')].map((row) => dial(row, '--tied'))
    return [
      {
        over: picture,
        from: 'top bottom',
        to: 'bottom top',
        draw(p) {
          const { offsetHeight: height, offsetWidth: width } = picture
          const tops = layers.map((layer) => layer.offsetTop)
          const parts = pullApart({
            middles: layers.map((layer, i) => tops[i]! + layer.offsetHeight / 2),
            gaps: tops.map((top, i) => (i ? top - tops[i - 1]! - closed[i - 1]! * width : 0)),
            height,
            scrolled: p * (window.innerHeight + height),
            screen: window.innerHeight,
          })
          parts.forEach(({ lift, placed }, i) => {
            layers[i]!.style.transform = lift ? `translateY(${-lift.toFixed(1)}px)` : ''
            ties[i]!.set(placed)
          })
        },
        clear() {
          for (const layer of layers) layer.style.transform = ''
          for (const tie of ties) tie.clear()
        },
      },
    ]
  }, [])

  return (
    <div ref={root} className={className} style={{ '--ratio': ratio } as CSSProperties}>
      {children}
    </div>
  )
}
