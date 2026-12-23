'use client'

import { useEffect, type DependencyList } from 'react'
import { flushSync } from 'react-dom'
import { whenQuiet } from '@/lib/quiet'

/** A drawing that follows the scroll position. */
export interface Scene {
  /** The scene runs while this element moves through the screen. */
  over: Element
  /** Where it begins and ends: a place on the element, then the place on the screen it has to reach. "top 80%", "bottom bottom". */
  from: string
  to: string
  /** Draws one moment, from 0 to 1. */
  draw: (p: number) => void
  /** Back to the finished picture. */
  clear: () => void
}

/** Which of the breakpoints in app/globals.css fit on this screen. */
export type Room = { md: boolean; lg: boolean; xl: boolean }

/** `tall` is not a breakpoint, but pinned scenes need it, so the scenes are set up again when it changes. */
const sizes = { md: '(width >= 48rem)', lg: '(width >= 64rem)', xl: '(width >= 80rem)', tall: '(height >= 37.5rem)' }

/** How long a scene takes to catch up with the page, in seconds. It takes the steps out of a mouse wheel. */
const catchUp = 0.4

type Tools = Awaited<ReturnType<typeof load>>
let loading: Promise<Tools> | undefined
const running = new Set<{ refresh: () => void; update: () => void }>()

async function load() {
  await new Promise<void>(whenQuiet)
  await introOver()
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
  gsap.registerPlugin(ScrollTrigger)

  // When ScrollTrigger measures everything by itself, it jumps to the top and back. That would stop a scroll that is
  // under way, so each scene is measured where it is. A filter, a role or a late font can change the height of the page.
  ScrollTrigger.config({ autoRefreshEvents: 'none' })
  let wait = 0
  const measure = () => {
    clearTimeout(wait)
    wait = window.setTimeout(() => {
      for (const scene of running) {
        scene.refresh()
        scene.update()
      }
    }, 100)
  }
  new ResizeObserver(measure).observe(document.body)
  window.addEventListener('resize', measure)

  document.documentElement.dataset.scenes = 'ready'
  return { gsap, ScrollTrigger }
}

/** The intro needs every frame it can get. */
function introOver() {
  const html = document.documentElement
  return new Promise<void>((resolve) => {
    if (!html.dataset.intro) return resolve()
    const watch = new MutationObserver(() => {
      if (html.dataset.intro) return
      watch.disconnect()
      resolve()
    })
    watch.observe(html, { attributeFilter: ['data-intro'] })
  })
}

function play({ gsap, ScrollTrigger }: Tools, scenes: Scene[]) {
  const stops = scenes.map(({ over, from, to, draw, clear }) => {
    // The page shows the end of the scene until now.
    const shown = { p: 1 }
    const show = () => draw(shown.p)
    const follow = gsap.quickTo(shown, 'p', { duration: catchUp, ease: 'power2', onUpdate: show })
    const trigger = ScrollTrigger.create({ trigger: over, start: from, end: to, onUpdate: ({ progress }) => follow(progress) })
    // A scene that is already on screen goes back softly. The others get ready unseen.
    if (ScrollTrigger.isInViewport(over)) follow(trigger.progress)
    else {
      shown.p = trigger.progress
      follow(trigger.progress, trigger.progress)
      show()
    }
    running.add(trigger)
    return () => {
      running.delete(trigger)
      trigger.kill()
      follow.tween.kill()
      clear()
    }
  })
  return () => stops.forEach((stop) => stop())
}

/**
 * Ties scenes to the scroll position for as long as the component is there. The page itself holds the last frame of
 * every scene, so nothing is missing without scripts, before they have loaded, or with reduced motion. In that case
 * none of this is even loaded. `deps` are the things that change which elements there are.
 */
export function useScenes(build: (room: Room) => Scene[], deps: DependencyList) {
  useEffect(() => {
    const control = new AbortController()
    const moving = window.matchMedia('(prefers-reduced-motion: no-preference)')
    const room = Object.entries(sizes).map(([name, query]) => [name, window.matchMedia(query)] as const)
    let undo = () => {}
    let turn = 0
    let printing = false

    function start() {
      const mine = ++turn
      undo()
      undo = () => {}
      if (!moving.matches || printing) return
      loading ??= load()
      loading
        .then((tools) => {
          if (mine === turn) undo = play(tools, build(Object.fromEntries(room.map(([name, { matches }]) => [name, matches])) as Room))
        })
        .catch(() => {})
    }

    for (const query of [moving, ...room.map(([, query]) => query)]) query.addEventListener('change', start, { signal: control.signal })
    // Paper gets the finished picture. The browser lays it out right after this event, so React must not wait.
    const print = ({ type }: Event) => {
      printing = type === 'beforeprint'
      flushSync(start)
    }
    for (const type of ['beforeprint', 'afterprint']) window.addEventListener(type, print, { signal: control.signal })
    start()
    return () => {
      turn++
      control.abort()
      undo()
    }
  }, deps)
}
