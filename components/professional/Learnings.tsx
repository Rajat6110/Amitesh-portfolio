import type { CSSProperties } from 'react'
import { ButtonFace } from '@/components/ui/Button'
import { Count } from '@/components/ui/Count'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { layers, learnings } from '@/content/learnings'
import { stack, view } from '@/three/core/layout'
import { Core } from './Core'

const { ratio, layers: places } = stack()
const height = (view.top + view.bottom) / (2 * view.half)

/** Where each row starts, in percent of the picture. Even steps, so the text always has room. */
const rowAt = (i: number) => 7 + i * 19.6

/** From the top of the picture down, so the list reads in the same order as the layers. */
const rows = [...layers].reverse().map((layer) => {
  const place = places.find((p) => p.id === layer.id)
  if (!place) throw new Error(`There is no 3D layer called "${layer.id}"`)
  return { ...layer, ...place }
})
const total = (key: 'notebooks' | 'lines') => layers.reduce((sum, layer) => sum + layer[key], 0)

export function Learnings() {
  return (
    // On a laptop, a link leads to where the whole core is in view.
    <section id="learnings" tabIndex={-1} aria-labelledby="learnings-title" className="relative overflow-clip bg-[#101011] xl:-scroll-mt-39">
      <div className="wrap grid gap-x-[3%] gap-y-12 py-24 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.62fr)] xl:py-32">
        <div data-pinned className="xl:sticky xl:top-28 xl:self-start">
          <SectionTitle id="learnings-title">{learnings.title}</SectionTitle>
          <p className="subheading mt-7 max-w-[33rem] text-[clamp(1.375rem,1.8vw,1.875rem)] !leading-[1.25] text-accent-text">{learnings.claim}</p>
          <p className="type-lede mt-5 max-w-[30rem] text-[#d3d2d1]">{learnings.sentence}</p>
          <dl className="mt-9 flex gap-12">
            {(['notebooks', 'lines'] as const).map((key) => (
              <div key={key} className="flex flex-col-reverse">
                <dt className="text-quiet">{key === 'lines' ? 'lines of code' : key}</dt>
                <dd className="heading text-[2.25rem] tabular-nums">
                  <Count to={total(key)} />
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Pointing at a layer or its row lights that layer. */}
        <Core ratio={ratio} className="core grid gap-y-10 md:grid-cols-[min(50.5%,33rem,var(--whole))_minmax(0,1fr)] lg:max-xl:max-w-[56rem]">
          <div data-core className="relative mx-auto w-full max-w-[min(24rem,var(--whole))] self-start md:max-w-none" style={{ aspectRatio: ratio }}>
            <p className="sr-only">
              A drilled core sample in five layers. From the ground up: Python as building blocks, NumPy and pandas as a table of bars, statistics as a bell curve, machine learning as a valley with a path to its lowest
              point, and 100 days of ML as a summit with nine flags, one for each notebook.
            </p>
            {[...rows].reverse().map((row) => (
              <picture key={row.id} data-layer={row.id} className="absolute inset-x-0 block" style={{ top: `${row.top}%`, aspectRatio: 1 / height }}>
                <source type="image/avif" srcSet={[520, 1040, 1560].map((w) => `/core/${row.id}-${w}.avif ${w}w`).join(', ')} sizes="(min-width: 80rem) 32vw, (min-width: 48rem) 46vw, 90vw" />
                <img src={`/core/${row.id}.webp`} alt="" width={1040} height={Math.round(1040 * height)} loading="lazy" decoding="async" className="size-full" />
              </picture>
            ))}
          </div>

          {/* From a tablet on, everything is placed inside the list. The rows have no box of their own, or the last one would lie on top of the others. */}
          <ol className="@container relative">
            {rows.map((row, i) => (
              <li key={row.id} data-row={row.id} className="border-t border-line md:border-0">
                {/* The line that ties the row to its layer. */}
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-y-0 left-0 core-tie hidden h-full w-11 md:block">
                  <path d={`M0 ${row.middle}L100 ${rowAt(i)}`} vectorEffect="non-scaling-stroke" className="core-line" />
                </svg>
                <span aria-hidden className="core-dot core-tied absolute -left-1 -mt-1 hidden size-2 rounded-full md:block" style={{ top: `${row.middle}%` }} />
                <a href={row.repo} target="_blank" rel="noreferrer" className="group block py-4 md:absolute md:inset-x-0 md:top-(--at) md:-mt-[1.05rem] md:ml-[3.375rem] md:py-0" style={{ '--at': `${rowAt(i)}%` } as CSSProperties}>
                  <span className="subheading type-sub block !leading-[1.4] md:low:!leading-[1.2] transition-colors duration-200 group-hover:text-accent">{row.name}</span>
                  <span className="core-topics mt-0.5 block text-[#d3d2d1] md:low:mt-0">{row.topics}</span>
                  <span className="type-small mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-quiet md:low:mt-0">
                    <span>
                      {/* Where the column is narrow, the button needs the room. */}
                      <span className="md:@max-[24rem]:sr-only">{row.notebooks} notebooks, </span>
                      {row.lines.toLocaleString('en-US')} lines
                    </span>
                    <ButtonFace sign="github" look="glass" size="tiny">
                      Read the code
                    </ButtonFace>
                    <span className="sr-only">, opens GitHub in a new tab</span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </Core>
      </div>
    </section>
  )
}
