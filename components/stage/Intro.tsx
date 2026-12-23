'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { profile } from '@/content/profile'
import { roles } from '@/content/roles'
import { cx } from '@/lib/cx'
import { opening } from '@/lib/site'
import { firstDots } from '@/three/terrain/dots'
import { buttonLook } from '@/components/ui/Button'

const [first, ...last] = profile.name.split(' ')

/**
 * What lies over the mountain during the intro. It is part of the page from the start and stays hidden unless the
 * script in the head has marked this as a first visit, so the data points and the way out are there in the first frame.
 */
export function Intro() {
  const home = usePathname() === '/'
  const [over, setOver] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!home || !document.documentElement.dataset.intro) return setOver(true)
    let stop: (() => void) | undefined
    const control = new AbortController()
    const { signal } = control
    // Nobody else needs the choreography, so it only loads now.
    import('./premiere')
      .then(({ perform }) => {
        if (!signal.aborted) stop = perform(root.current!, () => setOver(true))
      })
      .catch(() => window.skipIntro?.())
    return () => {
      control.abort()
      stop?.()
    }
  }, [home])

  if (!home || over || opening === 'off') return null
  return (
    <div ref={root} className="intro">
      {opening === 'video' ? (
        <video data-film src="/intro.mp4" muted playsInline preload="auto" aria-hidden className="absolute inset-0 size-full object-cover" />
      ) : (
        <div aria-hidden>
          <svg data-dots className="absolute inset-0 size-full">
            {firstDots().map(({ x, y, size, ember, wait }, i) => (
              <circle key={i} cx={`${(x * 100).toFixed(2)}%`} cy={`${(y * 100).toFixed(2)}%`} r={(size * 0.42).toFixed(1)} fill={ember ? '#ff7a33' : '#ccc9c7'} style={{ animationDelay: `${(wait * 0.6).toFixed(2)}s` }} />
            ))}
          </svg>
          {roles.map((role) => (
            <div key={role.id} data-camp className="absolute left-0 top-0 opacity-0">
              <i className="camp-light absolute size-2.5 -translate-1/2 rounded-full" />
              <span data-label className="absolute w-max font-semibold leading-tight tracking-[-0.005em] text-paper [text-shadow:0_0_7px_#0e0e0f,0_0_14px_#0e0e0f,0_1px_3px_#0e0e0f]">
                {role.title}
              </span>
            </div>
          ))}
          <p data-title className="heading intro-title absolute left-0 top-0 w-max !leading-none text-paper opacity-0">
            <span className="float-left">{first}</span>
            <span className="float-left">&nbsp;{last.join(' ')}</span>
          </p>
        </div>
      )}
      <button type="button" data-skip className={cx(buttonLook.outlineSmall, 'absolute right-[max(1.25rem,4vw)] top-4 nav:top-[clamp(1.25rem,3.4svh,2.125rem)]')}>
        Skip intro
      </button>
    </div>
  )
}
