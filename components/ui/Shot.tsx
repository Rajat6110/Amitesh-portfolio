import sizes from '@/content/shots.json'
import type { Shot as Data } from '@/content/types'
import { cx } from '@/lib/cx'

/** A screenshot of the real product. `npm run screenshot -- picture.png` makes the files and records their size. */
export function Shot({ shot, half = false, priority = false }: { shot: Data; half?: boolean; priority?: boolean }) {
  const size = (sizes as Record<string, { width: number; height: number }>)[shot.name]
  if (!size) throw new Error(`No picture called "${shot.name}" in /public/work`)
  const full = Math.min(size.width, 2000)
  const widths = [...new Set([Math.min(900, full), full])]
  const narrow = size.width / size.height < 0.8

  return (
    <figure className={cx(narrow && 'mx-auto w-full max-w-[24rem]')}>
      <picture>
        <source type="image/avif" srcSet={widths.map((w) => `/work/${shot.name}-${w}.avif ${w}w`).join(', ')} sizes={narrow ? '24rem' : half ? '(min-width: 64rem) 46vw, 92vw' : '92vw'} />
        <img
          src={`/work/${shot.name}.webp`}
          alt={shot.alt}
          width={size.width}
          height={size.height}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className="h-auto w-full rounded-md border border-line"
        />
      </picture>
      <figcaption className="type-small mt-3 text-quiet">{shot.caption}</figcaption>
    </figure>
  )
}
