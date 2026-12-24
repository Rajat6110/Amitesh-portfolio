'use client'

import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { arriving, Moving } from '@/components/ui/Moving'
import type { Trek } from '@/content/types'
import { cx } from '@/lib/cx'
import { freeSide, toPath, walk } from '@/lib/route'
import { useWaiting } from '@/lib/waiting'
import { curves } from '@/motion/easing'
import { glideTo } from '@/motion/scroll/glide'

/** The size of /patterns/trek-map.svg. */
const map = { width: 1500, height: 1400 }
const on = ([x, y]: Trek['at']): [number, number] => [(x / 100) * map.width, (y / 100) * map.height]
const metres = (altitude: number) => `${altitude.toLocaleString('en-US')} m`

export function Treks({ treks, children }: { treks: Trek[]; children: ReactNode }) {
  const [chosen, setChosen] = useState(0)
  const trek = treks[chosen]!
  // A planned trek has a pin, but nobody has walked there yet.
  const walked = walk(treks.filter((t) => !t.planned).map((t) => on(t.at)))
  const panel = useRef<HTMLDivElement>(null)
  const print = useRef<HTMLDivElement>(null)
  const waiting = useWaiting(panel)

  function show(i: number) {
    setChosen(i)
    // On a phone the photo can be further up. The page moves just far enough to show it, clear of the header.
    const { top } = print.current!.getBoundingClientRect()
    if (top < 84) glideTo(window.scrollY + top - 84)
  }

  return (
    <section id="treks" data-rest="1440" data-cream tabIndex={-1} aria-labelledby="treks-title" className="grid bg-cream lg:min-h-[min(100svh,75rem)] lg:grid-cols-[58.75%_1fr] min-[90rem]:-scroll-mt-20 min-[90rem]:grid-cols-[minmax(0,1fr)_max(41.25%,41rem)]">
      <div className="relative md:h-[80vw] md:overflow-hidden lg:h-auto lg:min-h-[56rem]">
        <div ref={panel} data-waiting={waiting || undefined} className="@container-size relative h-[22.5rem] overflow-hidden sm:h-[26rem] md:absolute md:inset-0 md:h-auto">
          <div
            className="trek-map absolute left-1/2"
            style={{ aspectRatio: map.width / map.height, '--x': `${-trek.at[0]}%`, '--y': `${-trek.at[1]}%` } as CSSProperties}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/patterns/trek-map.svg" alt="" width={map.width} height={map.height} loading="lazy" className="size-full" />
            <svg viewBox={`0 0 ${map.width} ${map.height}`} className="absolute inset-0 size-full" fill="none" aria-hidden>
              {/* The dashes stay where they are. The mask lets them appear one after the other. */}
              <mask id="walked" maskUnits="userSpaceOnUse" x="0" y="0" width={map.width} height={map.height}>
                <path d={toPath(walked)} pathLength={1} className="trek-walk" stroke="#fff" strokeWidth="16" />
              </mask>
              <path d={toPath(walked)} mask="url(#walked)" stroke="#2a1512" strokeWidth="4" strokeDasharray="12 8" vectorEffect="non-scaling-stroke" />
            </svg>
            {treks.map((t, i) => {
              const active = i === chosen
              const side = freeSide(walked, on(t.at))
              const away = (t.at[0] - trek.at[0]) / 100
              return (
                <button
                  key={t.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setChosen(i)}
                  // Focus brings a pin out from under the photo.
                  onFocus={() => setChosen(i)}
                  className="group absolute -translate-x-1/2 -translate-y-[29px] text-left"
                  style={{ left: `${t.at[0]}%`, top: `${t.at[1]}%` }}
                >
                  <svg viewBox="0 0 44 44" className="size-11 shrink-0 overflow-visible" fill="none" aria-hidden>
                    {active && <circle cx="22" cy="26" r="18" className="trek-ping" stroke="#d8401f" />}
                    <path className="transition-[fill] duration-200" d="M22 9.5 36.5 35h-29Z" fill={active ? '#d8401f' : t.planned ? '#fff4e6' : '#2a1512'} stroke={t.planned && !active ? '#2a1512' : '#ffffff'} strokeWidth="3.5" strokeLinejoin="miter" />
                  </svg>
                  <span
                    data-side={side}
                    className={cx('pin-name whitespace-nowrap text-[1.0625rem] leading-[1.35] [text-shadow:0_0_5px_#fff4e6,0_0_5px_#fff4e6]', active || t.planned ? 'sr-only' : 'max-lg:sr-only')}
                    style={{ '--away': away } as CSSProperties}
                  >
                    <span className="block font-semibold group-hover:underline">{t.name}</span>
                    <span className="italic-alt block">{t.planned || !t.altitude ? 'Planned' : metres(t.altitude)}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
        <Moving>
          <div ref={print} aria-live="polite" className="relative -mt-12 ml-auto mr-[4.6%] w-[min(19.4rem,72%)] md:absolute md:right-0 md:top-6 md:mt-0 lg:top-[10.8%]">
            <AnimatePresence initial={false} mode="popLayout">
              <Print key={trek.name} trek={trek} angle={angles[chosen % angles.length]!} />
            </AnimatePresence>
          </div>
        </Moving>
      </div>

      <div className="px-[var(--gutter)] pb-20 pt-14 [--gutter:clamp(1.25rem,4vw,4rem)] nav:pt-[7.4rem] lg:pl-14">
        <h2 id="treks-title" className="heading dawn text-[clamp(2.25rem,3.75vw,4.25rem)]">
          Trek log
        </h2>
        <ul className="mt-6">
          {treks.map((t, i) => (
            <li key={t.name} className="border-t border-line">
              <button
                type="button"
                aria-pressed={i === chosen}
                onClick={() => show(i)}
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

/** How the prints lie on the map, in degrees. */
const angles = [2, -1.5, 3, -2.5]

/** A photo that is dropped onto the map. The one before it goes as soon as it is covered. */
function Print({ trek, angle, ref }: { trek: Trek; angle: number; ref?: Ref<HTMLElement> }) {
  const picture = trek.photo ?? (trek.sample && !trek.planned ? { src: '/scenes/day-wide-1280.avif', alt: '' } : null)
  return (
    <m.figure
      ref={ref}
      initial={arriving({ opacity: 0, x: -16, y: -40, rotate: angle + 6, scale: 1.08 })}
      animate={{ opacity: 1, x: 0, y: 0, rotate: angle, scale: 1 }}
      exit={{ opacity: 0, transition: { delay: 0.5, duration: 0.2 } }}
      transition={{ duration: 0.7, ease: curves.scene, opacity: { duration: 0.2 } }}
      className="w-full bg-white p-3 pb-4 shadow-[0_18px_40px_-10px_#2a151280] forced-colors:border"
    >
      {picture && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={picture.src} alt={picture.alt} width={568} height={440} loading="lazy" className="aspect-[1.29] w-full object-cover object-[78%_60%] max-xl:aspect-[2]" />
      )}
      <figcaption className={picture ? 'mt-3' : 'p-2'}>
        <span className="block text-[1.1875rem] font-semibold leading-snug">
          {trek.name}
          {trek.altitude ? `, ${metres(trek.altitude)}` : ''}
        </span>
        {trek.when && <span className="type-small block text-quiet">{trek.when}</span>}
        <span className="mt-0.5 block text-quiet">{trek.memory}</span>
      </figcaption>
    </m.figure>
  )
}
