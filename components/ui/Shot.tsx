import sizes from '@/content/shots.json'
import type { Shot as Data } from '@/content/types'
import { cx } from '@/lib/cx'

function sizeOf(name: string) {
  const size = (sizes as Record<string, { width: number; height: number }>)[name]
  if (!size) throw new Error(`No picture called "${name}" in /public/work`)
  return size
}

/** Taller than wide, like a phone or a small panel. */
export const isNarrow = ({ name }: Data) => sizeOf(name).width / sizeOf(name).height < 0.8

/** The file itself, in the sizes that exist. */
export function Picture({ name, alt, sizes, priority = false, className }: { name: string; alt: string; sizes: string; priority?: boolean; className?: string }) {
  const size = sizeOf(name)
  const full = Math.min(size.width, 2000)
  const widths = [...new Set([Math.min(900, full), full])]
  return (
    <picture>
      <source type="image/avif" srcSet={widths.map((w) => `/work/${name}-${w}.avif ${w}w`).join(', ')} sizes={sizes} />
      <img
        src={`/work/${name}.webp`}
        alt={alt}
        width={size.width}
        height={size.height}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        className={cx('h-auto w-full rounded-md border border-line', className)}
      />
    </picture>
  )
}

/** A screenshot of the real product. `npm run screenshot -- picture.png` makes the files and records their size. */
export function Shot({ shot, half = false }: { shot: Data; half?: boolean }) {
  const narrow = isNarrow(shot)
  return (
    <figure className={cx(narrow && 'mx-auto w-full max-w-[24rem]')}>
      <Picture name={shot.name} alt={shot.alt} sizes={narrow ? '24rem' : half ? '(min-width: 64rem) 46vw, 92vw' : '92vw'} />
      <figcaption className="type-small mt-3 text-quiet">{shot.caption}</figcaption>
    </figure>
  )
}
