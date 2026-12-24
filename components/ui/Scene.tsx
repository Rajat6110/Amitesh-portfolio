import type { ComponentProps } from 'react'
import { cx } from '@/lib/cx'

/**
 * A still of the mountain, framed for phones, tablets and wide screens.
 * The files come from scripts/stills and scripts/encode.mjs.
 */
const frames = {
  phone: { widths: [430, 750, 1080, 1290], ratio: 0.462, fallback: 750 },
  tablet: { widths: [860, 1290, 1720], ratio: 0.75, fallback: 1290 },
  wide: { widths: [1280, 1920, 2560, 3200, 3840], ratio: 1.6, fallback: 1920 },
}
type Frame = keyof typeof frames

const set = (name: string, frame: Frame) => frames[frame].widths.map((w) => `/scenes/${name}-${frame}-${w}.avif ${w}w`).join(', ')
/** The picture covers its box, so on tall screens it is wider than the screen. */
const sizes = (frame: Frame) => `max(100vw, ${Math.round(frames[frame].ratio * 100)}vh)`

export function Scene({
  name,
  alt,
  tablet = true,
  priority = false,
  className,
}: {
  name: 'night' | 'day' | 'summit'
  alt: string
  tablet?: boolean
  priority?: boolean
  className?: string
}) {
  const portrait: [Frame, string][] = tablet
    ? [
        ['phone', '(max-aspect-ratio: 62/100)'],
        ['tablet', '(max-aspect-ratio: 105/100)'],
      ]
    : [['phone', '(max-aspect-ratio: 85/100)']]

  return (
    <picture>
      {portrait.map(([frame, media]) => (
        <source key={frame} media={media} type="image/avif" srcSet={set(name, frame)} sizes={sizes(frame)} />
      ))}
      <source type="image/avif" srcSet={set(name, 'wide')} sizes={sizes('wide')} />
      {portrait.map(([frame, media]) => (
        <source key={`${frame}-webp`} media={media} type="image/webp" srcSet={`/scenes/${name}-${frame}-${frames[frame].fallback}.webp`} />
      ))}
      <img
        src={`/scenes/${name}-wide-1920.webp`}
        width={1600}
        height={1000}
        alt={alt}
        fetchPriority={priority ? 'high' : undefined}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={cx('object-cover', className)}
      />
    </picture>
  )
}

/**
 * A section's view on the mountain. The live scene takes over once it is ready. The section itself needs data-window.
 * The first picture on a page stays in place while the section moves over it, exactly like the live scene.
 * One further down moves with its section, because a browser would load a fixed picture right away.
 */
export function MountainView({ priority, ...props }: Pick<ComponentProps<typeof Scene>, 'name' | 'alt' | 'tablet' | 'priority'>) {
  return (
    <div data-still={props.name} className="absolute inset-0 -z-10 [clip-path:inset(0)]">
      <Scene {...props} priority={priority} className={priority ? 'fixed inset-x-0 top-0 h-lvh w-full print:absolute print:h-full' : 'size-full'} />
    </div>
  )
}
