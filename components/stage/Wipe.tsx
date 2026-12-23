'use client'

import { usePathname } from 'next/navigation'
import { Component, createRef } from 'react'
import { modeOf, type Mode } from '@/components/site/nav'
import { css, ease, lengths } from '@/motion/easing'
import { followScroll, photograph } from './photograph'
import { stage } from './stage'
import { wantsCalm } from './support'

/** The line of the approved picture leans this many pixels to the left for every pixel down. */
const lean = 0.187

/**
 * The switch between Professional and Personal. The old page stays on screen as a copy while a line of light
 * wipes it away, and the sun rises or sets on the mountain behind the new one. It hangs on the page change itself,
 * so links, the keyboard and the back button all get it, and the new page can be used right away.
 */
export function Wipe() {
  return <Changing mode={modeOf(usePathname())} />
}

class Changing extends Component<{ mode: Mode }> {
  host = createRef<HTMLDivElement>()
  control = new AbortController()
  /** The line that is on its way, if there is one. */
  running: Animation | null = null

  componentDidMount() {
    this.control = new AbortController()
    followScroll(this.control.signal)
  }

  componentWillUnmount() {
    this.control.abort()
  }

  /** React calls this right before it takes the old page off the screen. */
  getSnapshotBeforeUpdate(before: { mode: Mode }) {
    if (before.mode === this.props.mode || !('inert' in HTMLElement.prototype)) return null
    return photograph(stage.copy())
  }

  componentDidUpdate(_: unknown, __: unknown, old: HTMLElement | null) {
    if (old) this.play(old, this.props.mode === 'personal')
  }

  play(old: HTMLElement, sunrise: boolean) {
    const ghost = document.createElement('div')
    ghost.dataset.ghost = ''
    ghost.inert = true
    ghost.ariaHidden = 'true'

    const before = this.running
    // Someone who changes their mind sees the same line turn around, from the place where it is.
    const from = before && before.effect ? lengths.switch * 1000 - Number(before.currentTime ?? 0) : 0
    before?.cancel()

    const calm = wantsCalm()
    const moves = calm ? [this.fade(ghost, old)] : this.sweep(ghost, old, sunrise)
    this.host.current!.replaceChildren(ghost)
    if (!calm) answer(ghost, this.props.mode)
    const [line] = moves
    const running = line!()
    this.running = running
    for (const move of moves.slice(1)) move().currentTime = from
    if (from) {
      running.currentTime = from
      stage.rest()
    } else stage.play(sunrise ? 'sunrise' : 'nightfall')

    const end = () => {
      if (this.running !== running) return
      this.running = null
      ghost.remove()
    }
    running.finished.then(end, () => {})
  }

  fade(ghost: HTMLElement, old: HTMLElement) {
    ghost.append(old)
    return () => ghost.animate({ opacity: [1, 0] }, { duration: lengths.feedback * 1000, easing: 'linear', fill: 'forwards' })
  }

  /**
   * A window with a leaning edge slides away sideways, while the page inside it stands still. Both only move by
   * whole pixels of the screen, so the old page stays perfectly sharp until the line has passed.
   */
  sweep(ghost: HTMLElement, old: HTMLElement, sunrise: boolean) {
    const height = window.innerHeight
    const slope = whole(lean * height)
    const reach = document.documentElement.clientWidth + slope
    const thick = whole(Math.min(7, Math.max(3, reach * 0.003)))
    // The old page is left of the line when the sun rises, and right of it on the way back.
    const [top, bottom] = sunrise ? [reach, reach - slope] : [slope, 0]
    const side = sunrise ? 0 : reach

    const pane = document.createElement('div')
    const still = document.createElement('div')
    const line = document.createElement('div')
    pane.style.cssText = `position:absolute;top:0;left:${sunrise ? 0 : -slope}px;width:${reach}px;height:${height}px;will-change:transform;clip-path:polygon(${side}px 0, ${top}px 0, ${bottom}px 100%, ${side}px 100%)`
    still.style.cssText = `position:absolute;top:0;left:${sunrise ? 0 : slope}px;will-change:transform`
    const [near, far] = sunrise ? [-thick, 0] : [0, thick]
    line.style.cssText = `position:absolute;inset:0;background:#fff;clip-path:polygon(${top + near}px 0, ${top + far}px 0, ${bottom + far}px 100%, ${bottom + near}px 100%)`
    still.append(old)
    pane.append(still, line)
    ghost.append(pane)

    const way = sunrise ? -reach : reach
    return [() => pane.animate(slide(way), lengths.switch * 1000), () => still.animate(slide(-way), lengths.switch * 1000)]
  }

  render() {
    return <div ref={this.host} />
  }
}

/** The nearest length that ends exactly between two pixels of the screen. */
const whole = (length: number) => Math.round(length * window.devicePixelRatio) / window.devicePixelRatio

/** 120 steps a second, each a whole number of screen pixels. */
function slide(way: number): Keyframe[] {
  const count = lengths.switch * 120
  return Array.from({ length: count + 1 }, (_, i) => ({
    transform: `translateX(${Math.sign(way) * whole(Math.abs(way) * ease.turn(i / count))}px)`,
    easing: 'step-end',
  }))
}

/** The switch answers at once: in the old copy, its thumb slides to the chosen side before the line gets there. */
function answer(ghost: HTMLElement, mode: Mode) {
  const from = ghost.querySelector<HTMLElement>('[data-side][aria-current]')
  const to = ghost.querySelector<HTMLElement>(`[data-side=${mode}]`)
  if (!from || !to || from === to) return
  const timing = { duration: lengths.feedback * 1000, easing: css('ui'), fill: 'forwards' } as const
  const place = ({ offsetLeft, offsetWidth }: HTMLElement) => ({ left: `${offsetLeft}px`, width: `${offsetWidth}px` })
  const thumb = document.createElement('span')
  const [lit, plain] = [getComputedStyle(from), getComputedStyle(to)].map((style) => ({ color: style.color, fill: style.backgroundColor }))
  thumb.style.cssText = `position:absolute;top:${from.offsetTop}px;height:${from.offsetHeight}px;border-radius:99px;background:${lit!.fill}`
  from.parentElement!.prepend(thumb)
  from.style.background = 'none'
  thumb.animate([place(from), place(to)], timing)
  from.animate({ color: [lit!.color, plain!.color] }, timing)
  to.animate({ color: [plain!.color, lit!.color] }, timing)
}
