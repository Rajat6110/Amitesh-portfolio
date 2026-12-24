import { part, swing } from '@/motion/easing'
import { course, sketch } from '@/motion/scroll/course'
import { dial } from '@/motion/scroll/dial'
import type { Scene } from '@/motion/scroll/scenes'

/**
 * The drawing lies on the ground like a map. It stands up and builds itself while it comes into view. Then one request
 * travels through the system: a bright point walks the path and lights every box it reaches. In a pinned scene that
 * happens while the scene stays on screen.
 */
export function follow(figure: HTMLElement): Scene[] {
  const sheet = figure.querySelector<SVGSVGElement>('svg.diagram')!
  /** Its place on the page stays the same while it stands up. */
  const place = sheet.parentElement!
  /** It waits until its upper half is on the screen. Words are only perfectly sharp without any transform, so in the end there is none. */
  const stand = (p: number) => (sheet.style.transform = p < 1 ? `perspective(1200px) rotateX(${(56 * (1 - part(p, 0.25, 1, swing))).toFixed(2)}deg)` : '')
  const all = (selector: string) => [...sheet.querySelectorAll<SVGElement>(selector)]

  const pieces = all('[data-order]')
  const drawn = pieces.map((piece) => dial(piece, '--drawn'))
  const appear = sketch(pieces.map((piece) => Number(piece.dataset.order)))

  const legs = all('[data-leg]')
  const ways = legs.map((leg) => leg.querySelector('path')!)
  const lengths = ways.map((way) => way.getTotalLength())
  const travel = course(lengths)
  const walked = legs.map((leg) => dial(leg, '--walked'))
  const boxes = all('.diagram-box[data-stop]').sort((a, b) => Number(a.dataset.stop) - Number(b.dataset.stop))
  const lit = boxes.map((box) => dial(box, '--lit'))
  const busy = boxes.map((box) => dial(box, '--busy'))
  const request = sheet.querySelector<SVGElement>('[data-request]')!

  const pin = figure.closest<HTMLElement>('[data-pinned]')
  const pinned = pin && getComputedStyle(pin).position === 'sticky' ? pin.parentElement! : null
  const done = pinned && dial(pinned, '--done')

  return [
    {
      over: pinned ?? place,
      from: pinned ? 'top 78%' : 'top 88%',
      to: pinned ? 'top 16%' : 'top 52%',
      draw(p) {
        stand(p)
        appear(p).forEach((v, i) => drawn[i]!.set(v))
      },
      clear() {
        stand(1)
        drawn.forEach((d) => d.clear())
      },
    },
    {
      over: pinned ?? place,
      from: pinned ? 'top 16%' : 'top 54%',
      to: pinned ? 'bottom 107%' : 'bottom 58%',
      draw(p) {
        const { legs, stops, now, between } = travel(p)
        legs.forEach((v, i) => walked[i]!.set(v))
        stops.forEach((v, i) => lit[i]!.set(v))
        now.forEach((v, i) => busy[i]!.set(v))
        done?.set(stops[stops.length - 1]!)
        if (between) {
          const { leg, along } = between
          const { x, y } = ways[leg]!.getPointAtLength(lengths[leg]! * along)
          request.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`)
          // It comes out of one box and goes into the next.
          request.setAttribute('opacity', `${Math.min(part(along, 0, 0.08), 1 - part(along, 0.94, 1))}`)
        } else request.setAttribute('opacity', '0')
      },
      clear() {
        for (const d of [...walked, ...lit, ...busy, ...(done ? [done] : [])]) d.clear()
        request.setAttribute('opacity', '0')
      },
    },
  ]
}
