'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { Thread } from '@/components/ui/Thread'
import { camps, experience } from '@/content/experience'
import type { Camp } from '@/content/types'
import { cx } from '@/lib/cx'
import { css, part } from '@/motion/easing'
import { climb } from '@/motion/scroll/climb'
import { dial } from '@/motion/scroll/dial'
import { glideTo } from '@/motion/scroll/glide'
import { useScenes } from '@/motion/scroll/scenes'
import { thread } from '@/motion/scroll/thread'
import { ahead, backHill, backRidge, frontHill, ground, middleHill, middleRidge, walked } from './ridges'

/** Where the tents stand, from the first camp to the latest. */
const spots = camps.map((_, i) => 210 + (i * (1130 - 210)) / (camps.length - 1))
const latest = camps.length - 1

const way = climb({ spots, start: -10, arrive: 0.23 })

export function Experience() {
  return (
    <section id="experience" tabIndex={-1} aria-labelledby="experience-title" className="melt settle relative bg-[#141414] [--melt:#101011] [--settle:#0e0e0f] max-lg:contours max-lg:isolate lg:before:z-[1] lg:before:h-20 lg:after:hidden pin-lg:h-[280svh]">
      <div data-pinned className="relative pin-lg:sticky pin-lg:top-0 pin-lg:h-svh pin-lg:overflow-clip">
        {/* Only the words themselves take the pointer, so the camps beside them can be pressed. */}
        <div className="wrap pt-24 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-[8%] lg:z-10 lg:pt-0 lg:*:pointer-events-auto lg:*:w-fit pin-lg:top-[max(8%,5rem)]">
          <SectionTitle id="experience-title">{experience.title}</SectionTitle>
          <p className="mt-5 max-w-[27rem] text-[#c4c3c2] pin-lg:mt-3">
            {experience.sentence} <span className="max-lg:hidden pin-lg:hidden">{experience.hint}</span>
            <span className="hidden pin-lg:inline">{experience.climbing}</span>
          </p>
        </div>
        <Scene />
      </div>
      <Trail />
    </section>
  )
}

/** Wide screens: one slope, one tent for each role, and the chosen camp on a card. The trail climbs with the scrolling. */
function Scene() {
  const [open, setOpen] = useState(latest)
  /** The last camp the trail has reached. */
  const [reached, setReached] = useState(latest)
  /** Only an answer to a click is read out. A card that changes while someone scrolls is not. */
  const [asked, setAsked] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const pinned = useRef<HTMLElement | null>(null)

  useScenes((room) => {
    const scene = root.current!
    const stage = scene.closest<HTMLElement>('[data-pinned]')!
    if (!room.lg || getComputedStyle(stage).position !== 'sticky') return []
    const section = (pinned.current = stage.parentElement!)
    const [cover, trail, light] = ['cover', 'trail', 'light'].map((name) => scene.querySelector<HTMLElement>(`[data-climb=${name}]`)!) as [HTMLElement, HTMLElement, HTMLElement]
    const sun = dial(scene, '--sun')
    const next = dial(scene, '--next')
    return [
      {
        over: section,
        from: 'top 60%',
        to: 'bottom bottom',
        draw(p) {
          const { x, camp, ahead, walking } = way.at(p)
          // The trail stands still inside a window that opens to the right. Neither has to be painted again.
          const hidden = 100 - (x / 1600) * 100
          cover.style.transform = `translateX(${-hidden}%)`
          trail.style.transform = `translateX(${hidden}%)`
          light.style.left = `${(x / 1600) * 100}%`
          light.style.top = `${ground(Math.max(0, x)) / 10}%`
          light.style.opacity = walking ? '1' : '0'
          sun.set(0.2 + 0.8 * part(x, spots[0]!, spots[latest]!))
          next.set(ahead)
          setOpen(camp)
          setReached(x < spots[0]! ? -1 : camp)
        },
        clear() {
          pinned.current = null
          for (const layer of [cover, trail]) layer.style.transform = ''
          light.style.opacity = '0'
          sun.clear()
          next.clear()
          setOpen(latest)
          setReached(latest)
        },
      },
    ]
  }, [])

  useEffect(() => {
    if (!asked) return
    const quiet = () => setAsked(false)
    const control = new AbortController()
    for (const type of ['wheel', 'touchmove']) window.addEventListener(type, quiet, { passive: true, signal: control.signal })
    return () => control.abort()
  }, [asked])

  function visit(i: number) {
    setAsked(true)
    const section = pinned.current
    if (!section) return setOpen(i)
    const start = section.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.6
    const length = section.offsetHeight - window.innerHeight * 0.4
    glideTo(start + length * way.stop(i))
  }

  return (
    // On smaller laptops the ground runs deeper, so the card fits below the trail.
    <div ref={root} className="relative hidden w-full bg-ground pb-[clamp(0px,(1600px-100vw)*0.36,13rem)] lg:block pin-lg:h-full pin-lg:pb-0">
      <div className="relative aspect-[16/10] max-h-[75rem] w-full pin-lg:aspect-auto pin-lg:h-[88%] pin-lg:max-h-none pin-low:h-[80%]">
        <Slope arrived={open === latest} />
        <i data-climb="light" aria-hidden className="climb-light absolute -ml-[5px] -mt-[5px] size-2.5 rounded-full opacity-0" />
        <p className={cx('next-camp absolute right-[3.4%] top-[34.5%] strong-label text-[1.1875rem] transition-opacity duration-200', open !== latest && 'opacity-0')}>{experience.next}</p>

        <ol>
          {camps.map((c, i) => {
            const x = spots[i]!
            const on = i === open && i <= reached
            // The last two labels sit above their tents, so the card never covers them.
            const above = i >= latest - 1
            const look = on ? 'open' : i > reached ? 'ahead' : 'reached'
            return (
              <li key={c.id} className="absolute" style={{ left: `${(x / 1600) * 100}%`, top: `${ground(x) / 10}%` }}>
                <button
                  type="button"
                  aria-expanded={i === open}
                  aria-controls="camp"
                  onClick={() => visit(i)}
                  className={cx('group absolute -left-[22px] flex flex-col items-start gap-1.5 text-left', above ? 'bottom-[-8px]' : 'top-[-34px]')}
                >
                  {!above && <Tent look={look} />}
                  <span className={cx('block whitespace-nowrap pl-[5px]', above && (on ? 'sr-only' : '[text-shadow:0_1px_10px_#0e0e0f]'))}>
                    <span className={cx('block strong-label text-[clamp(1.0625rem,1.43vw,1.4375rem)] leading-snug transition-colors duration-200 group-hover:text-accent', on && 'text-accent')}>{c.role}</span>
                    <span className="block text-[clamp(0.875rem,1vw,1rem)] leading-[1.45] text-[#c4c3c2]">{c.place.split(',')[0]}</span>
                    <span className="block text-[clamp(0.875rem,1vw,1rem)] leading-[1.45] text-[#c4c3c2]">{c.dates}</span>
                  </span>
                  {above && <Tent look={look} />}
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      <OpenCamp camp={camps[open]!} live={asked} />
    </div>
  )
}

/** The paper grows or shrinks to the next camp while the words change, so it never jumps. */
function OpenCamp({ camp, live }: { camp: Camp; live: boolean }) {
  const card = useRef<HTMLDivElement>(null)
  const before = useRef(0)

  useLayoutEffect(() => {
    const [paper, words] = [...card.current!.children] as [HTMLElement, HTMLElement]
    const height = card.current!.offsetHeight
    const old = before.current
    before.current = height
    if (!old || !height || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timing = { duration: 240, easing: css('ui') }
    paper.animate({ transform: [`scaleY(${old / height})`, 'none'] }, timing)
    words.animate({ opacity: [0, 1] }, { ...timing, delay: 40, fill: 'backwards' })
  }, [camp])

  return (
    <div
      ref={card}
      id="camp"
      aria-live={live ? 'polite' : 'off'}
      className="absolute bottom-[clamp(1.5rem,5.2%,4.5rem)] right-[max(4%,calc((100%-110rem)/2))] w-[clamp(27rem,32.9%,37rem)] text-[#1c1b1b] pin-lg:bottom-[clamp(1.25rem,4%,3rem)] pin-low:bottom-5 pin-low:w-[clamp(27rem,39%,34rem)]"
    >
      <div aria-hidden className="absolute inset-0 origin-bottom rounded-md bg-paper shadow-[0_30px_60px_-10px_#000000a6] forced-colors:border" />
      <div className="camp-card relative p-[clamp(1.35rem,2vw,2.1rem)]">
        <CampDetails camp={camp} />
      </div>
    </div>
  )
}

/** Phones and tablets: the trail runs down the side and every camp is open. The latest comes first. */
function Trail() {
  const list = useRef<HTMLOListElement>(null)
  useScenes((room) => (room.lg ? [] : [thread(list.current!, 'top 66%', 'bottom 60%')]), [])
  return (
    <div className="wrap pb-24 lg:hidden">
      <ol ref={list} className="relative mt-12">
        <Thread className="bottom-8 left-[21px] top-5" />
        {[...camps].reverse().map((camp, i) => (
          <li key={camp.id} className="relative pb-6 pl-14 last:pb-0 sm:pl-20">
            <span data-stop className="group/stop absolute left-0 top-4">
              <Tent look={i === 0 ? 'open' : 'reached'} />
            </span>
            <div className="rounded-md bg-paper p-5 text-[#1c1b1b] forced-colors:border sm:p-7">
              <CampDetails camp={camp} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

function CampDetails({ camp }: { camp: Camp }) {
  return (
    <>
      <h3 className="subheading text-[clamp(1.375rem,1.875vw,1.875rem)]">{camp.role}</h3>
      <div className="mt-2 flex flex-wrap justify-between gap-x-5 text-[#56524f]">
        <p>{camp.place}</p>
        <p>{camp.dates}</p>
      </div>
      <ul className="mt-4 flex list-disc flex-col gap-1.5 pl-[1.15rem] leading-[1.48] marker:text-[#7a7572]">
        {camp.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      {camp.used && (
        // On the lowest windows the card would reach up to the trail, so it leaves this line to the skills section.
        <p className="type-small mt-4 font-semibold text-[#a5360f] pin-low:[@media(height<43rem)]:hidden">{camp.used.join(', ')}</p>
      )}
    </>
  )
}

const tentColour = { open: 'fill-accent', reached: 'fill-paper', ahead: 'fill-[#77767a]' }

function Tent({ look }: { look: keyof typeof tentColour }) {
  return (
    <svg viewBox="0 0 44 40" width="44" height="40" aria-hidden className="shrink-0">
      <path d="M22 3 41 35.5H3Z" stroke="#141414" strokeWidth="4" strokeLinejoin="round" className={cx('transition-[fill] duration-200 group-data-ahead/stop:fill-[#77767a]', tentColour[look])} />
      <path d="m22 18 7.5 17.5h-15Z" fill="#141414" />
    </svg>
  )
}

/** On very wide or low screens the slope stretches. The tents are placed in percent, so they stay on the trail. */
const sheet = { viewBox: '0 0 1600 1000', preserveAspectRatio: 'none', className: 'absolute inset-0 size-full', 'aria-hidden': true } as const

function Slope({ arrived }: { arrived: boolean }) {
  const here = spots[latest]!
  const rim = { fill: 'none', stroke: 'url(#rim)', strokeWidth: 1.6, strokeLinejoin: 'round', vectorEffect: 'non-scaling-stroke' } as const
  const dotted = { fill: 'none', stroke: '#d9d7d5', strokeWidth: 2.4, strokeDasharray: '0.1 8', strokeLinecap: 'round', vectorEffect: 'non-scaling-stroke' } as const
  return (
    <>
      <svg {...sheet}>
        <defs>
          <linearGradient id="night" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0.3" stopColor="#131212" />
            <stop offset="0.5" stopColor="#201f1f" />
            <stop offset="1" stopColor="#3b3938" />
          </linearGradient>
          {/* The sun is about to come up behind the last ridge. */}
          <radialGradient id="dusk" cx="1560" cy="250" r="900" gradientUnits="userSpaceOnUse" gradientTransform="matrix(1 0 0 0.5 0 125)">
            <stop offset="0" stopColor="#ffb06b" />
            <stop offset="0.1" stopColor="#ff8a45" />
            <stop offset="0.26" stopColor="#d9622a" stopOpacity="0.86" />
            <stop offset="0.5" stopColor="#8a4326" stopOpacity="0.55" />
            <stop offset="0.76" stopColor="#4d312a" stopOpacity="0.28" />
            <stop offset="1" stopColor="#2a2524" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1600" height="1000" fill="url(#night)" />
        <rect width="1600" height="1000" fill="url(#dusk)" className="sun" />
      </svg>
      <svg {...sheet}>
        <defs>
          <linearGradient id="hill-back" x1="0" y1="200" x2="0" y2="800" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#2f2c2c" />
            <stop offset="0.55" stopColor="#403b39" />
            <stop offset="1" stopColor="#403b39" />
          </linearGradient>
          <linearGradient id="hill-middle" x1="0" y1="210" x2="0" y2="860" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#252323" />
            <stop offset="0.6" stopColor="#353130" />
            <stop offset="1" stopColor="#393432" />
          </linearGradient>
          <linearGradient id="hill-front" x1="0" y1="280" x2="0" y2="1000" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#1e1c1c" />
            <stop offset="0.55" stopColor="#151515" />
            <stop offset="1" stopColor="#0e0e0f" />
          </linearGradient>
          {/* Haze in the valleys takes on the colour of the sun. */}
          <radialGradient id="near-sun" cx="1600" cy="330" r="760" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ff7a33" stopOpacity="0.34" />
            <stop offset="1" stopColor="#ff7a33" stopOpacity="0" />
          </radialGradient>
          {/* The edge of a hill in front of the light. */}
          <linearGradient id="rim" x1="380" y1="0" x2="1600" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffb98a" stopOpacity="0" />
            <stop offset="0.55" stopColor="#ffb98a" stopOpacity="0.4" />
            <stop offset="1" stopColor="#ffd9b8" stopOpacity="1" />
          </linearGradient>
        </defs>
        <path d={backHill} fill="url(#hill-back)" />
        <path d={backHill} fill="url(#near-sun)" className="sun" />
        <path data-rim d={backRidge} {...rim} className="sun" />
        <path d={middleHill} fill="url(#hill-middle)" />
        <path data-rim d={middleRidge} {...rim} className="sun" />
        <path d={frontHill} fill="url(#hill-front)" />
        <path d={walked(here)} {...dotted} />
      </svg>
      {/* What comes next is only drawn from the last camp, so it never runs through a label. */}
      <svg {...sheet} data-climb="beyond" className={cx(sheet.className, 'way-beyond transition-opacity duration-200', !arrived && 'opacity-0')}>
        <path d={ahead(here)} {...dotted} />
      </svg>
      <div data-climb="cover" className="absolute inset-0 overflow-hidden">
        <div data-climb="trail" className="absolute inset-0">
          <svg {...sheet}>
            <defs>
              <filter id="soft" x="-5%" y="-20%" width="110%" height="140%">
                <feGaussianBlur stdDeviation="9" />
              </filter>
            </defs>
            <g fill="none" stroke="var(--accent)" strokeLinejoin="round">
              <path d={walked(here)} strokeWidth="15" opacity="0.62" filter="url(#soft)" />
              <path d={walked(here)} strokeWidth="3.6" vectorEffect="non-scaling-stroke" />
            </g>
          </svg>
        </div>
      </div>
    </>
  )
}
