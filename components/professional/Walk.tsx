'use client'

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/Button'
import { cx } from '@/lib/cx'
import { descend, downhill, isStuck, paper, start, toMap, toPaper, type Point } from '@/lib/landscape'
import { useWaiting } from '@/lib/waiting'
import { clamp, ease, mix, part } from '@/motion/easing'

interface Walk {
  /** On the drawing, not on the map. */
  path: Point[]
  stuck: boolean
  /** Started by the visitor. */
  mine: boolean
}
function walkFrom(from: Point, mine: boolean): Walk {
  const path = descend(from)
  return { path: path.map(toPaper), stuck: isStuck(path), mine }
}
const first = walkFrom(start, false)

/** Where "Try another start" goes, one after the other. */
const others: Point[] = [
  [-1.3, 1.12],
  [1.36, -1.12],
  [0.05, 1.18],
  [-1.32, 0.42],
  [1.4, 0.95],
]

const count = (steps: number) => `${steps} ${steps === 1 ? 'step' : 'steps'}`
const intro = `Real gradient descent, live on this page. It never sees the map, only the slope under its feet, and it took ${count(first.path.length - 1)} to get down. Choose any spot to start from there.`
const stuckIn = (steps: number) => `Stuck after ${count(steps)}. This is the smaller valley, and every way out leads uphill. Real training gets caught like this too, so it pays to try more than one start.`

/** The lit trail, drawn three times from wide and faint to thin and bright. */
const glow = [[12, 0.12], [6, 0.22], [2.5, 1]] as const
const line = (path: Point[]) => path.map((p) => p.map((v) => Math.round(v * 10) / 10).join()).join(' ')

/** Where the words at the end can stand, seen from the last point: the box they need, and how the text is set there. */
const spots = [
  { box: [-65, 12, 65, 42], text: { dy: '1.75em', textAnchor: 'middle' } },
  { box: [-65, -42, 65, -12], text: { dy: '-0.95em', textAnchor: 'middle' } },
  { box: [15, -15, 145, 15], text: { dx: 18, dy: '0.35em', textAnchor: 'start' } },
  { box: [-145, -15, -15, 15], text: { dx: -18, dy: '0.35em', textAnchor: 'end' } },
] as const

/** They stand wherever the least of the walk is in the way. */
function emptiest(path: Point[]) {
  const [x, y] = path[path.length - 1]!
  /** How much of the walk runs through a box, in the units of the drawing. */
  const crowd = ([left, top, right, bottom]: readonly number[]) =>
    path.slice(1).reduce((sum, b, i) => {
      const a = path[i]!
      const inside = Array.from({ length: 20 }, (_, k) => [mix(a[0], b[0], k / 20) - x, mix(a[1], b[1], k / 20) - y]).filter(([px, py]) => px! > left! && px! < right! && py! > top! && py! < bottom!)
      return sum + (inside.length / 20) * Math.hypot(b[0] - a[0], b[1] - a[1])
    }, 0)
  return spots.reduce((best, spot) => (crowd(spot.box) < crowd(best.box) ? spot : best)).text
}

/** The place on the drawing under the pointer. */
function under({ currentTarget, clientX, clientY }: MouseEvent<SVGSVGElement>): Point {
  const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(currentTarget.getScreenCTM()!.inverse())
  return [clamp(x, 0, paper.width), clamp(y, 0, paper.height)]
}

/**
 * Real gradient descent on a map of contour lines. It takes one step, looks at the slope there, and takes the next one.
 * It carries a light, because that is all it ever sees. The first walk begins when the map is first seen. After that,
 * visitors choose where to start.
 */
export function Walk({ strong, fine }: { strong: string; fine: string }) {
  const figure = useRef<HTMLElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const [walk, setWalk] = useState(first)
  const [older, setOlder] = useState<Point[][]>([])
  const [walking, setWalking] = useState(false)
  const [next, setNext] = useState(0)
  const waiting = useWaiting(svg, 0.6)
  /** Whether the walk still has to be taken. Without scripts, the finished one is there from the start. */
  const ahead = useRef(false)
  /** Shows the end of the walk that is under way. */
  const finish = useRef(() => {})

  /** While the pointer is on the map, it carries the light. */
  const hovering = useRef(false)

  const { path, stuck, mine } = walk
  const steps = path.length - 1
  const end = path[steps]!

  useLayoutEffect(() => {
    const parts = {
      trail: svg.current!.querySelectorAll('[data-trail]'),
      dots: svg.current!.querySelectorAll<SVGElement>('[data-step]'),
      walker: svg.current!.querySelector<SVGElement>('[data-walker]')!,
    }
    /** Shows the walk after this many steps. */
    function draw(at: number) {
      const i = Math.min(steps, Math.floor(at))
      const [a, b] = [path[i]!, path[Math.min(steps, i + 1)]!]
      const here: Point = [mix(a[0], b[0], at - i), mix(a[1], b[1], at - i)]
      const so = line([...path.slice(0, i + 1), here])
      for (const part of parts.trail) part.setAttribute('points', so)
      parts.dots.forEach((dot, k) => (dot.style.opacity = k <= i ? '1' : '0'))
      parts.walker.setAttribute('transform', `translate(${here.join(' ')})`)
      if (!hovering.current) light(here)
      const count = figure.current!.querySelector('[data-so-far]')
      if (count) count.textContent = String(i)
    }

    if (waiting) {
      ahead.current = true
      return draw(0)
    }
    if (!ahead.current) return
    ahead.current = false
    setWalking(true)
    draw(0)

    /** Long walks go a little faster, so nobody has to wait for the end. */
    const pace = clamp(2600 / steps, 60, 150)
    let began = 0
    finish.current = () => {
      cancelAnimationFrame(frame)
      finish.current = () => {}
      draw(steps)
      setWalking(false)
    }
    let frame = requestAnimationFrame(function go(now) {
      began ||= now
      const t = (now - began) / pace
      if (t >= steps) return finish.current()
      // Every step ends with a short stop, to look at the slope there.
      draw(Math.floor(t) + part(t % 1, 0, 0.72, ease.ui))
      frame = requestAnimationFrame(go)
    })
    return () => cancelAnimationFrame(frame)
  }, [waiting, path, steps])

  // Paper gets the finished walk. By now, useWaiting has started one that nobody has seen yet.
  useEffect(() => {
    const print = () => flushSync(() => finish.current())
    window.addEventListener('beforeprint', print)
    return () => window.removeEventListener('beforeprint', print)
  }, [])

  function light([x, y]: Point) {
    svg.current!.querySelector('[data-light]')!.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`)
  }

  function begin(from: Point) {
    ahead.current = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setOlder((all) => [...all, path].slice(-3))
    setWalk(walkFrom(from, true))
  }

  /** The arrow at the pointer shows the only thing the walk ever knows: which way is down, and how steep it is. */
  function feel(event: PointerEvent<SVGSVGElement>) {
    if (event.pointerType === 'touch') return
    const here = under(event)
    hovering.current = true
    light(here)
    const { way, steep } = downhill(...toMap(here))
    const [x, y] = toPaper(way)
    const angle = Math.atan2(y - paper.height / 2, x - paper.width / 2) * (180 / Math.PI)
    const tip = Math.round(20 + 26 * clamp(steep / 1.6))
    const arrow = event.currentTarget.querySelector('[data-down]')!
    arrow.setAttribute('transform', `translate(${here.join(' ')}) rotate(${angle.toFixed(1)})`)
    arrow.querySelector('path')!.setAttribute('d', `M9 0H${tip}M${tip - 7} -6.5 ${tip} 0l-7 6.5`)
  }

  const rests = !waiting && !walking

  return (
    <figure ref={figure} data-descent>
      <svg
        ref={svg}
        viewBox={`0 0 ${paper.width} ${paper.height}`}
        role="img"
        aria-label={`Contour map with two valleys. An orange walk of ${count(steps)} leads ${mine ? 'from the chosen start' : 'from the high ground at the top left'} to ${stuck ? 'the smaller valley, where it gets stuck' : 'the lowest point'}.`}
        onClick={(event) => begin(toMap(under(event)))}
        onPointerMove={feel}
        onPointerLeave={() => {
          hovering.current = false
          light(end)
        }}
        className="walk h-auto w-full cursor-crosshair touch-manipulation rounded-md border border-line bg-[#121213]"
      >
        <defs>
          <path id="walk-strong" d={strong} />
          <path id="walk-fine" d={fine} />
          <radialGradient id="walk-glow">
            <stop offset="0.1" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id="walk-light" maskUnits="userSpaceOnUse" x="0" y="0" width={paper.width} height={paper.height}>
            <circle data-light r="150" fill="url(#walk-glow)" transform={`translate(${end.map(Math.round).join(' ')})`} />
          </mask>
        </defs>
        <g fill="none" stroke="#fff">
          <use href="#walk-fine" strokeOpacity="0.12" />
          <use href="#walk-strong" strokeOpacity="0.28" strokeWidth="1.4" />
        </g>
        {/* The same lines in the light of the walker, or of the pointer. */}
        <g fill="none" stroke="#ffb98f" mask="url(#walk-light)">
          <rect width={paper.width} height={paper.height} stroke="none" fill="#ff7a33" fillOpacity="0.1" />
          <use href="#walk-fine" strokeOpacity="0.55" />
          <use href="#walk-strong" strokeOpacity="0.95" strokeWidth="1.6" />
        </g>
        <g fill="none" stroke="var(--edge)" strokeWidth="2" strokeLinecap="round" strokeDasharray="0.1 6">
          {older.map((path, i) => (
            <polyline key={older.length - i} points={line(path)} />
          ))}
        </g>
        <g fill="none" stroke="var(--accent)" strokeLinejoin="round" strokeLinecap="round">
          {glow.map(([width, opacity]) => (
            <polyline key={width} data-trail points={line(path)} strokeWidth={width} opacity={opacity} />
          ))}
        </g>
        {path.map(([x, y], i) => (
          <circle key={i} data-step cx={x} cy={y} r={i === steps ? 8 : 4.5} fill={i === steps ? 'var(--accent)' : '#ffc79c'} stroke="#121213" strokeWidth="2" />
        ))}
        <g data-walker className={rests ? 'opacity-0' : undefined}>
          <circle r="17" fill="var(--accent)" opacity="0.22" />
          <circle r="10" fill="var(--accent)" opacity="0.5" />
          <circle r="5.5" fill="#fff3e6" />
        </g>
        <g fill="var(--text)" className="text-[19px] max-sm:text-[28px]" stroke="#121213" strokeWidth="6" paintOrder="stroke" strokeLinejoin="round">
          {!mine && (
            <text x="94" y="62">
              Start
            </text>
          )}
          <text x={end[0]} y={end[1]} {...emptiest(path)} className={cx('transition-opacity duration-300', !rests && 'opacity-0')}>
            {stuck ? 'Stuck here' : 'Lowest point'}
          </text>
        </g>
        <g data-down fill="none" stroke="#fff3e6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path />
        </g>
      </svg>
      <div className="mt-3.5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3.5 sm:flex-nowrap">
        <figcaption className="type-small grid text-quiet *:col-start-1 *:row-start-1">
          <span role="status">
            {!mine ? (
              intro
            ) : walking ? (
              <span aria-hidden>
                <span data-so-far>0</span> steps so far
              </span>
            ) : stuck ? (
              stuckIn(steps)
            ) : (
              `From there it took ${count(steps)} to the lowest point.`
            )}
          </span>
          {/* These two keep the room for the longest answer, so the button stays under the finger. */}
          <span aria-hidden className="invisible">
            {intro}
          </span>
          <span aria-hidden className="invisible">
            {stuckIn(24)}
          </span>
        </figcaption>
        <Button
          look="glass"
          size="small"
          sign="again"
          className="shrink-0"
          onClick={() => {
            begin(others[next]!)
            setNext((next + 1) % others.length)
          }}
        >
          Try another start
        </Button>
      </div>
    </figure>
  )
}
