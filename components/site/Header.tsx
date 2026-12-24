'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { profile } from '@/content/profile'
import { ButtonLink } from '@/components/ui/Button'
import { cx } from '@/lib/cx'
import { currentSection, useScroll } from '@/lib/scroll'
import { css } from '@/motion/easing'
import { ModeSwitch } from './ModeSwitch'
import { modeOf, professionalNav, type NavLink } from './nav'
import { SectionLink } from './SectionLink'

/**
 * top:  at the start of a page, directly on the picture
 * slim: scrolling down, only the switch stays
 * bar:  scrolling up or tabbing into it, everything is back on a solid bar
 */
type Look = 'top' | 'slim' | 'bar'

export function Header({ personalNav }: { personalNav: NavLink[] }) {
  const path = usePathname()
  const mode = modeOf(path)
  const personal = mode === 'personal'
  const links = personal ? personalNav : professionalNav
  const [look, setLook] = useState<Look>('top')
  const [section, setSection] = useState<string | null>(null)
  const [onCream, setOnCream] = useState(false)
  const last = useRef(0)
  const menu = useRef<HTMLDialogElement>(null)
  /** Where the line under the current section was last. */
  const line = useRef<DOMRect | null>(null)

  useScroll((y) => {
    const moved = y - last.current
    const resting = personal && atSectionTop()
    if (y < 24 || resting) setLook('top')
    else if (Math.abs(moved) > 6) setLook(moved > 0 ? 'slim' : 'bar')
    else if (look === 'top') setLook('slim')
    if (Math.abs(moved) > 6 || y < 24) last.current = y
    setOnCream(personal && isOnCream())
    setSection(path === '/' || personal ? currentSection(links.map((l) => l.id)) : null)
  })

  // At the top of a page nothing is marked, so the next line starts anew.
  useLayoutEffect(() => {
    if (!section) line.current = null
  }, [section])

  const hidden = look === 'slim'

  return (
    <header
      data-mode={mode}
      data-look={look}
      onFocusCapture={() => look === 'slim' && setLook('bar')}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 text-text print:hidden"
    >
      <a
        href="#content"
        className="pointer-events-auto absolute left-4 top-3 z-10 -translate-y-24 rounded-full bg-paper px-5 py-3 font-semibold text-ink focus:translate-y-0"
      >
        Skip to the content
      </a>
      <div
        aria-hidden
        className={cx(
          'absolute inset-0 border-b transition-[opacity,translate] duration-200 ease-ui',
          personal ? 'border-line bg-cream' : 'border-line bg-ground',
          look === 'bar' ? 'opacity-100' : 'opacity-0',
          hidden && 'max-nav:-translate-y-full',
        )}
      />
      <div
        className={cx(
          'wrap relative flex items-center justify-between gap-4 transition-[padding,translate] duration-200 ease-ui max-[23.4rem]:gap-2 max-[23.4rem]:[--gutter:1rem]',
          look === 'top' ? 'py-4 nav:py-[clamp(1.25rem,3.3svh,2.0625rem)]' : 'py-3 nav:py-[13px]',
          hidden && 'max-nav:-translate-y-full',
        )}
      >
        <Link
          href="/"
          data-wordmark
          className={cx(
            'pointer-events-auto flex h-11 items-center text-[1.0625rem] font-[640] [font-stretch:125%] transition-[opacity,visibility] duration-200 max-[23.4rem]:text-base sm:text-[1.125rem]',
            hidden && 'nav:invisible nav:opacity-0',
          )}
        >
          Amitesh<span className="max-sm:sr-only">&nbsp;Soni</span>
        </Link>

        <div className={cx('flex items-center gap-2 max-[23.4rem]:gap-1', personal ? 'nav:gap-6' : 'nav:gap-9')}>
          <nav
            aria-label="Sections"
            data-arrive="4"
            className={cx(
              'hidden items-center text-base transition-[opacity,visibility] duration-200 nav:flex',
              personal ? 'gap-6 font-semibold' : 'gap-[clamp(1.1rem,2.1vw,2.25rem)]',
              hidden && 'invisible opacity-0',
              !hidden && 'pointer-events-auto',
            )}
          >
            {links.filter((link) => !link.menuOnly).map((link) => {
              const current = section === link.id
              return (
                <SectionLink
                  key={link.id}
                  page={link.page}
                  id={link.id}
                  here={path}
                  aria-current={current ? 'true' : undefined}
                  className={cx('relative py-2', !current && 'after:absolute after:inset-x-0 after:bottom-0.5 after:h-0.5 after:scale-x-0 after:bg-current after:transition-transform after:duration-200 after:ease-ui hover:after:scale-x-100')}
                >
                  {link.label}
                  {current && <Marker last={line} className={personal ? 'bg-current' : 'bg-accent'} />}
                </SectionLink>
              )
            })}
            {!personal && (
              <a href={profile.resume} target="_blank" className="py-2 font-semibold text-accent-text hover:underline hover:underline-offset-4">
                Resume
              </a>
            )}
          </nav>
          <ModeSwitch mode={mode} tinted={onCream || look === 'bar'} className="pointer-events-auto" />
          <button
            type="button"
            aria-haspopup="dialog"
            aria-label="Open the menu"
            data-arrive="5"
            onClick={() => menu.current?.showModal()}
            className="pointer-events-auto -mr-2.5 grid size-11 place-items-center rounded-full nav:hidden"
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M4 8.5h16M4 15.5h16" />
            </svg>
          </button>
        </div>
      </div>

      <dialog
        ref={menu}
        data-lenis-prevent
        aria-label="Menu"
        onClick={(event) => (event.target as HTMLElement).closest('a') && menu.current?.close()}
        className={cx('menu m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-ground text-text backdrop:bg-transparent', !personal && 'contours')}
      >
        <div className="wrap flex min-h-full flex-col pb-8 pt-4">
          <div className="flex justify-end">
            <button
              type="button"
              autoFocus
              aria-label="Close the menu"
              onClick={() => menu.current?.close()}
              className="-mr-2.5 grid size-11 place-items-center rounded-full"
            >
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <nav aria-label="Menu">
            <ul className="mt-4 flex flex-col">
              {links.map((link) => (
                <li key={link.id} className="border-b border-line">
                  <SectionLink page={link.page} id={link.id} here={path} className="heading flex min-h-14 items-center text-[1.625rem]">
                    {link.label}
                  </SectionLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-auto flex flex-wrap gap-2.5 pt-8">
            <ButtonLink href={profile.resume} target="_blank" size="small">
              Resume
            </ButtonLink>
            <ButtonLink href={`mailto:${profile.email}`} look="glass" size="small">
              Email
            </ButtonLink>
            <ButtonLink href={profile.github.href} look="glass" size="small">
              GitHub
            </ButtonLink>
            <ButtonLink href={profile.linkedin.href} look="glass" size="small">
              LinkedIn
            </ButtonLink>
          </div>
        </div>
      </dialog>
    </header>
  )
}

/** The line under the current section. It slides over from the section before. */
function Marker({ last, className }: { last: RefObject<DOMRect | null>; className: string }) {
  const line = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const element = line.current!
    const before = last.current
    const now = element.getBoundingClientRect()
    if (now.width && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const from = before?.width ? `translateX(${before.left - now.left}px) scaleX(${before.width / now.width})` : 'scaleX(0)'
      element.animate({ transform: [from, 'none'] }, { duration: before?.width ? 450 : 250, easing: css(before?.width ? 'scene' : 'ui') })
    }
    // It is measured again when it leaves, because the window can have a new size by then.
    return () => {
      last.current = element.getBoundingClientRect()
    }
  }, [last])
  return <i ref={line} data-marker aria-hidden className={cx('absolute inset-x-0 bottom-0.5 h-0.5 origin-left', className)} />
}

/** Some sections leave room for the full header at their top, from the width in `data-rest` up. There, links lead to the very top. */
function atSectionTop() {
  return [...document.querySelectorAll<HTMLElement>('[data-rest]')].some((element) => {
    const { top } = element.getBoundingClientRect()
    return top > -48 && top < 48 && window.innerWidth >= Number(element.dataset.rest)
  })
}

/** Whether the switch is above a cream section, where a cream pill would disappear. */
function isOnCream() {
  return [...document.querySelectorAll('[data-cream]')].some((element) => {
    const { top, bottom } = element.getBoundingClientRect()
    return top < 40 && bottom > 40
  })
}
