import type Lenis from 'lenis'
import { afterIntro, whenQuiet } from '@/lib/quiet'
import { ease } from '../easing'
import { wheelSense } from './wheel'

/** Only there for visitors with a mouse, and never for those who prefer less motion. */
let lenis: Lenis | null = null
const walk = { duration: 1.1, easing: ease.scene }

/** When a link was followed. Browsers report that with the same event as the Back button. */
let followed = -Infinity
const settling = 100

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Moves the page to a place, at a pace the eye can follow. */
export function glideTo(top: number) {
  if (lenis) lenis.scrollTo(top, walk)
  else window.scrollTo({ top, behavior: calm() ? 'instant' : 'smooth' })
}

/** Whatever the visitor does next always wins over a glide that is still under way. */
const letGo = () => {
  if (lenis?.isScrolling === 'smooth') lenis.reset()
}

/**
 * Smooth scrolling. The steps of a mouse wheel melt into one movement, and links glide to their section. Trackpads,
 * touch, keys and the scroll bar stay with the browser, which is smooth there by itself.
 */
export function startGliding() {
  const control = new AbortController()
  const { signal } = control
  document.addEventListener('click', follow, { signal })
  window.addEventListener('keydown', letGo, { signal, capture: true })
  window.addEventListener('popstate', () => performance.now() - followed > settling && letGo(), { signal, capture: true })

  const mouse = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
  const change = async () => {
    lenis?.destroy()
    lenis = null
    if (!mouse.matches) return
    await afterIntro()
    // Without it the page scrolls the way the browser does it.
    const loaded = await import('lenis').catch(() => null)
    if (!loaded || signal.aborted || lenis || !mouse.matches) return
    const isWheel = wheelSense()
    lenis = new loaded.default({
      autoRaf: true,
      lerp: 0.125,
      virtualScroll({ event }) {
        if (event.type === 'wheel' && isWheel(event as WheelEvent & { wheelDeltaY: number })) return true
        letGo()
        return false
      },
    })
  }
  mouse.addEventListener('change', change, { signal })
  const cancel = whenQuiet(change)
  return () => {
    control.abort()
    cancel()
    lenis?.destroy()
    lenis = null
  }
}

/** The browser still follows the link itself: it changes the address and takes the focus along. Only the way there is softer. */
function follow(event: MouseEvent) {
  const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href]')
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  const here = link.origin === window.location.origin && link.pathname === window.location.pathname
  const target = here && link.hash ? document.getElementById(decodeURIComponent(link.hash.slice(1))) : null
  // Someone on the keyboard wants to go on reading there, not watch the way.
  if (!target || event.defaultPrevented || event.detail === 0 || calm()) return letGo()
  followed = performance.now()
  if (lenis) return lenis.scrollTo(target, walk)
  const { style } = document.documentElement
  style.scrollBehavior = 'smooth'
  setTimeout(() => style.removeProperty('scroll-behavior'), settling)
}
