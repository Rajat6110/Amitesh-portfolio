'use client'

import { useState, type CSSProperties, type ReactNode } from 'react'
import type { Trek } from '@/content/types'
import { cx } from '@/lib/cx'

/** The size of /patterns/trek-map.svg. */
const map = { width: 1500, height: 1400 }
const on = ([x, y]: Trek['at']): [number, number] => [(x / 100) * map.width, (y / 100) * map.height]
const metres = (altitude: number) => `${altitude.toLocaleString('en-US')} m`

export function Treks({ treks, children }: { treks: Trek[]; children: ReactNode }) {
  const [chosen, setChosen] = useState(0)
  const trek = treks[chosen]!
  const [x, y] = on(trek.at)

  return (
    <section id="treks" data-rest="1440" data-cream tabIndex={-1} aria-labelledby="treks-title" className="grid bg-cream lg:min-h-svh lg:grid-cols-[58.75%_1fr]">
      <div className="@container-size relative h-[34rem] overflow-hidden lg:h-auto lg:min-h-[50rem]">
        <div
          className="trek-map absolute left-1/2 top-[60%] transition-transform duration-200 ease-ui lg:top-[36%]"
          style={{ width: map.width, height: map.height, '--x': `${-x}px`, '--y': `${-y}px` } as CSSProperties}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/patterns/trek-map.svg" alt="" width={map.width} height={map.height} loading="lazy" className="size-full" />
          <svg viewBox={`0 0 ${map.width} ${map.height}`} className="absolute inset-0 size-full" fill="none" aria-hidden>
            <path d={route(treks.map((t) => on(t.at)))} stroke="#2a1512" strokeWidth="4" strokeDasharray="12 8" />
          </svg>
          {treks.map((t, i) => {
            const [left, top] = on(t.at)
            const active = i === chosen
            return (
              <button key={t.name} type="button" aria-pressed={active} onClick={() => setChosen(i)} className="group absolute flex -translate-x-[22px] -translate-y-[29px] items-center gap-1 text-left" style={{ left, top }}>
                <svg viewBox="0 0 44 44" className="size-11 shrink-0" aria-hidden>
                  <path d="M22 9.5 36.5 35h-29Z" fill={active ? '#d8401f' : t.planned ? '#fff4e6' : '#2a1512'} stroke={t.planned && !active ? '#2a1512' : '#ffffff'} strokeWidth="3.5" strokeLinejoin="miter" />
                </svg>
                <span className={cx('whitespace-nowrap text-[1.0625rem] leading-[1.35] [text-shadow:0_0_5px_#fff4e6,0_0_5px_#fff4e6]', active || t.planned ? 'sr-only' : 'max-lg:sr-only')}>
                  <span className="block font-semibold group-hover:underline">{t.name}</span>
                  <span className="italic-alt block">{t.planned || !t.altitude ? 'Planned' : metres(t.altitude)}</span>
                </span>
              </button>
            )
          })}
        </div>
        <Photo trek={trek} />
      </div>

      <div className="px-[var(--gutter)] pb-20 pt-14 [--gutter:clamp(1.25rem,4vw,4rem)] nav:pt-[7.4rem] lg:pl-14">
        <h2 id="treks-title" className="heading text-[clamp(2.25rem,3.75vw,4.25rem)]">
          Trek log
        </h2>
        <ul className="mt-6">
          {treks.map((t, i) => (
            <li key={t.name} className="border-t border-line">
              <button
                type="button"
                aria-pressed={i === chosen}
                onClick={() => setChosen(i)}
                className={cx(
                  'flex min-h-[3.55rem] w-full items-center justify-between gap-4 text-left text-[1.1875rem] transition-colors duration-200 hover:text-accent-text',
                  t.planned && 'font-semibold text-accent-text',
                )}
              >
                <span className={cx('font-semibold', i === chosen && 'underline decoration-accent decoration-2 underline-offset-[6px]')}>{t.name}</span>
                <span className="italic-alt shrink-0">{t.planned || !t.altitude ? 'Planned' : metres(t.altitude)}</span>
              </button>
            </li>
          ))}
        </ul>
        {children}
      </div>
    </section>
  )
}

/** A smooth walk through every pin. */
function route(points: [number, number][]): string {
  const r = Math.round
  return points
    .map(([x, y], i) => {
      if (i === 0) return `M${r(x)} ${r(y)}`
      const [px, py] = points[i - 1]!
      const swing = (i % 2 ? -1 : 1) * 0.36 * Math.hypot(x - px, y - py)
      return `C${r(px + swing * 0.3)} ${r(py + (y - py) * 0.42)} ${r(x + swing)} ${r(y - (y - py) * 0.42)} ${r(x)} ${r(y)}`
    })
    .join('')
}

function Photo({ trek }: { trek: Trek }) {
  const picture = trek.photo ?? (trek.sample && !trek.planned ? { src: '/scenes/day-wide-1280.avif', alt: '' } : null)
  return (
    <figure aria-live="polite" className="absolute right-[4.6%] top-6 w-[min(19.4rem,72%)] rotate-2 bg-white p-3 pb-4 shadow-[0_18px_40px_-10px_#2a151280] lg:top-[10.8%]">
      {picture && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={picture.src} alt={picture.alt} width={568} height={440} loading="lazy" className="aspect-[1.29] w-full object-cover object-[78%_60%] max-lg:aspect-[2]" />
      )}
      <figcaption className={picture ? 'mt-3' : 'p-2'}>
        <span className="block text-[1.1875rem] font-semibold leading-snug">
          {trek.name}
          {trek.altitude ? `, ${metres(trek.altitude)}` : ''}
        </span>
        {trek.when && <span className="type-small block text-quiet">{trek.when}</span>}
        <span className="mt-0.5 block text-quiet">{trek.memory}</span>
      </figcaption>
    </figure>
  )
}
