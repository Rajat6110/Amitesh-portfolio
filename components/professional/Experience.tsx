'use client'

import { useState } from 'react'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { camps, experience } from '@/content/experience'
import type { Camp } from '@/content/types'
import { cx } from '@/lib/cx'
import { ahead, backHill, frontHill, ground, middleHill, walked } from './ridges'

/** Where the tents stand, from the first camp to the latest. */
const spots = camps.map((_, i) => 210 + (i * (1130 - 210)) / (camps.length - 1))
const latest = camps.length - 1

export function Experience() {
  return (
    <section id="experience" tabIndex={-1} aria-labelledby="experience-title" className="relative bg-[#141414] max-lg:contours">
      <div className="wrap pt-24 lg:absolute lg:inset-x-0 lg:top-[8%] lg:z-10 lg:pt-0">
        <SectionTitle id="experience-title">{experience.title}</SectionTitle>
        <p className="mt-5 max-w-[27rem] text-[#c4c3c2]">
          {experience.sentence} <span className="max-lg:hidden">{experience.hint}</span>
        </p>
      </div>
      <Scene />
      <Trail />
    </section>
  )
}

/** Wide screens: one slope, one tent for each role, and the chosen camp on a card. */
function Scene() {
  const [open, setOpen] = useState(latest)
  const camp = camps[open]!

  return (
    // On smaller laptops the ground runs deeper, so the card fits below the trail.
    <div className="relative hidden w-full bg-ground pb-[clamp(0px,(1600px-100vw)*0.36,13rem)] lg:block">
      <div className="relative aspect-[16/10] max-h-[75rem] w-full">
        <Slope />
        <p className="absolute right-[3.4%] top-[23.4%] strong-label text-[1.1875rem]">{experience.next}</p>

        <ol>
          {camps.map((c, i) => {
            const x = spots[i]!
            const on = i === open
            // The last two labels sit above their tents, so the card never covers them.
            const above = i >= latest - 1
            return (
              <li key={c.id} className="absolute" style={{ left: `${(x / 1600) * 100}%`, top: `${ground(x) / 10}%` }}>
                <button
                  type="button"
                  aria-expanded={on}
                  aria-controls="camp"
                  onClick={() => setOpen(i)}
                  className={cx(
                    'group absolute -left-[22px] flex flex-col items-start gap-1.5 text-left',
                    above ? 'bottom-[-8px]' : 'top-[-34px]',
                  )}
                >
                  {!above && <Tent lit={on} />}
                  <span className={cx('block whitespace-nowrap pl-[5px]', above && (on ? 'sr-only' : '[text-shadow:0_1px_10px_#0e0e0f]'))}>
                    <span className={cx('block strong-label text-[clamp(1.0625rem,1.43vw,1.4375rem)] leading-snug transition-colors duration-200 group-hover:text-accent', on && 'text-accent')}>{c.role}</span>
                    <span className="block text-[clamp(0.875rem,1vw,1rem)] leading-[1.45] text-[#c4c3c2]">{c.place.split(',')[0]}</span>
                    <span className="block text-[clamp(0.875rem,1vw,1rem)] leading-[1.45] text-[#c4c3c2]">{c.dates}</span>
                  </span>
                  {above && <Tent lit={on} />}
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      <div id="camp" aria-live="polite" className="absolute bottom-[clamp(1.5rem,5.2%,4.5rem)] right-[max(4%,calc((100%-110rem)/2))] w-[clamp(27rem,32.9%,37rem)] rounded-md bg-paper forced-colors:border p-[clamp(1.35rem,2vw,2.1rem)] text-[#1c1b1b] shadow-[0_30px_60px_-10px_#000000a6]">
        <CampDetails camp={camp} />
      </div>
    </div>
  )
}

/** Phones and tablets: the trail runs down the side and every camp is open. The latest comes first. */
function Trail() {
  return (
    <div className="wrap pb-24 lg:hidden">
      <ol className="relative mt-12 before:absolute before:bottom-8 before:left-[21px] before:top-4 before:w-[3px] before:bg-accent before:shadow-[0_0_14px_#ff7a33a6]">
        {[...camps].reverse().map((camp, i) => (
          <li key={camp.id} className="relative pb-6 pl-14 last:pb-0 sm:pl-20">
            <span className="absolute left-0 top-4">
              <Tent lit={i === 0} />
            </span>
            <div className="rounded-md bg-paper forced-colors:border p-5 text-[#1c1b1b] sm:p-7">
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
        <p className="type-small mt-4 font-semibold text-[#a5360f]">{camp.used.join(', ')}</p>
      )}
    </>
  )
}

function Tent({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 44 40" width="44" height="40" aria-hidden className="shrink-0">
      <path d="M22 3 41 35.5H3Z" fill={lit ? 'var(--accent)' : '#f2f1f0'} stroke="#141414" strokeWidth="4" strokeLinejoin="round" />
      <path d="m22 18 7.5 17.5h-15Z" fill="#141414" />
    </svg>
  )
}

function Slope() {
  const here = spots[latest]!
  return (
    // On very wide screens the slope stretches. The tents are placed in percent, so they stay on the trail.
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id="dusk" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0.3" stopColor="#131212" />
          <stop offset="0.5" stopColor="#201f1f" />
          <stop offset="0.76" stopColor="#363535" />
          <stop offset="0.79" stopColor="#443a36" />
          <stop offset="1" stopColor="#ff7a33" />
        </linearGradient>
        <linearGradient id="hill-back" x1="0" y1="200" x2="0" y2="800" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#403d3d" />
          <stop offset="1" stopColor="#343232" />
        </linearGradient>
        <linearGradient id="hill-middle" x1="0" y1="210" x2="0" y2="860" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3f3c3c" />
          <stop offset="1" stopColor="#393838" />
        </linearGradient>
        <linearGradient id="hill-front" x1="0" y1="280" x2="0" y2="1000" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2f2e2e" />
          <stop offset="0.55" stopColor="#1c1c1c" />
          <stop offset="1" stopColor="#0e0e0f" />
        </linearGradient>
        <linearGradient id="near-sun" x1="900" y1="0" x2="1600" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff7a33" stopOpacity="0" />
          <stop offset="1" stopColor="#ff7a33" stopOpacity="0.2" />
        </linearGradient>
        <filter id="soft" x="-5%" y="-20%" width="110%" height="140%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <rect width="1600" height="1000" fill="url(#dusk)" />
      <path d={backHill} fill="url(#hill-back)" />
      <path d={backHill} fill="url(#near-sun)" />
      <path d={middleHill} fill="url(#hill-middle)" />
      <path d={frontHill} fill="url(#hill-front)" />
      <path d={ahead(here + 14)} fill="none" stroke="#d9d7d5" strokeWidth="2.4" strokeDasharray="0.1 8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <g fill="none" stroke="var(--accent)" strokeLinejoin="round">
        <path d={walked(here)} strokeWidth="15" opacity="0.62" filter="url(#soft)" />
        <path d={walked(here)} strokeWidth="3.6" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  )
}
