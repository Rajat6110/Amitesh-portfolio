import { SectionTitle } from '@/components/ui/SectionTitle'
import { layers, learnings } from '@/content/learnings'
import { stack, view } from '@/three/core/layout'

const { ratio, layers: places } = stack()
const height = (view.top + view.bottom) / (2 * view.half)

/** From the top of the picture down, so the list reads in the same order as the layers. */
const rows = [...layers].reverse().map((layer) => {
  const place = places.find((p) => p.id === layer.id)
  if (!place) throw new Error(`There is no 3D layer called "${layer.id}"`)
  return { ...layer, ...place }
})
const total = (key: 'notebooks' | 'lines') => layers.reduce((sum, layer) => sum + layer[key], 0).toLocaleString('en-US')

export function Learnings() {
  return (
    <section id="learnings" tabIndex={-1} aria-labelledby="learnings-title" className="relative overflow-hidden border-t border-line/60 bg-[#101011]">
      <div className="wrap grid gap-x-[3%] gap-y-12 py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.62fr)] lg:py-32">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionTitle id="learnings-title">{learnings.title}</SectionTitle>
          <p className="heading mt-7 max-w-[25rem] text-[clamp(1.375rem,1.8vw,1.875rem)] !leading-[1.25] !tracking-[-0.015em] text-accent-text">{learnings.claim}</p>
          <p className="type-lede mt-5 max-w-[30rem] text-[#d3d2d1]">{learnings.sentence}</p>
          <dl className="mt-9 flex gap-12">
            {(['notebooks', 'lines'] as const).map((key) => (
              <div key={key} className="flex flex-col-reverse">
                <dt className="text-quiet">{key === 'lines' ? 'lines of code' : key}</dt>
                <dd className="heading text-[2.25rem] tabular-nums">{total(key)}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Pointing at a layer or its row lights that layer. */}
        <div className="core grid gap-y-10 md:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)]">
          <div className="relative mx-auto w-full max-w-[24rem] self-start md:max-w-[33rem]" style={{ aspectRatio: ratio }}>
            <p className="sr-only">
              A drilled core sample in five layers. From the ground up: Python as building blocks, NumPy and pandas as a table of bars, statistics as a bell curve, machine learning as a valley with a path to its lowest
              point, and 100 days of ML as a summit with nine flags, one for each notebook.
            </p>
            {[...rows].reverse().map((row) => (
              <picture key={row.id} data-layer={row.id} className="absolute inset-x-0 block" style={{ top: `${row.top}%`, aspectRatio: 1 / height }}>
                <source type="image/avif" srcSet={[520, 1040, 1560].map((w) => `/core/${row.id}-${w}.avif ${w}w`).join(', ')} sizes="(min-width: 64rem) 32vw, (min-width: 48rem) 46vw, 90vw" />
                <img src={`/core/${row.id}.webp`} alt="" width={1040} height={Math.round(1040 * height)} loading="lazy" decoding="async" className="size-full" />
              </picture>
            ))}
          </div>

          <ol className="relative max-md:flex max-md:flex-col">
            {rows.map((row) => (
              <li key={row.id} data-row={row.id} className="border-t border-line md:absolute md:inset-x-0 md:-mt-[1.1rem] md:border-0" style={{ top: `${row.middle}%` }}>
                <a href={row.repo} target="_blank" rel="noreferrer" className="group relative block py-4 md:py-0 md:pl-[4.5rem]">
                  {/* The line that ties the row to its layer. */}
                  <span aria-hidden className="absolute left-0 top-[1.05rem] hidden h-px w-14 bg-edge transition-colors duration-200 group-hover:bg-accent group-focus-visible:bg-accent md:block" />
                  <span aria-hidden className="absolute -left-1 top-[calc(1.05rem-3.5px)] hidden size-2 rounded-full bg-edge transition-colors duration-200 group-hover:bg-accent group-focus-visible:bg-accent md:block" />
                  <span className="heading type-sub block !leading-[1.5] transition-colors duration-200 group-hover:text-accent">{row.name}</span>
                  <span className="mt-0.5 block text-[#d3d2d1]">{row.topics}</span>
                  <span className="type-small mt-1 block text-quiet">
                    {row.notebooks} notebooks, {row.lines.toLocaleString('en-US')} lines.{' '}
                    <span className="text-accent-text underline-offset-4 group-hover:underline">Read the code</span>
                    <span className="sr-only">, opens GitHub in a new tab</span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
