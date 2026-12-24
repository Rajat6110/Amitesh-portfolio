'use client'

import { useRef, type CSSProperties } from 'react'
import type { Diagram as Data, DiagramNode } from '@/content/types'
import { cx } from '@/lib/cx'
import { useScenes } from '@/motion/scroll/scenes'
import { thread } from '@/motion/scroll/thread'
import { follow } from './diagram-scene'
import { around, opposite, type Point } from './outline'
import { Thread } from './Thread'

/** The picture is drawn on a fixed sheet and scales with its box. */
const W = 860
const NODE = 78
const ROW = 162
const PAD = 14
const CORNER = 6

interface Box extends DiagramNode {
  x: number
  y: number
  w: number
}

/** Letter widths of Archivo, in hundredths of the text size. Boxes are sized with them while the site is built. */
const letters: [string, number][] = [
  [' ', 20],
  ['ijlI.,’/', 28],
  ['frt-:', 34],
  ['cksvxyz', 54],
  ['EFPSTVZ', 66],
  ['ABCDHKNRUXY', 73],
  ['GOQw', 79],
  ['MWm%', 89],
]
const textWidth = (text: string, size: number) => [...text].reduce((sum, c) => sum + (letters.find(([group]) => group.includes(c))?.[1] ?? 58), 0) * (size / 100)

const INSET = 17
/** Measured with the larger text that small laptops get. */
const widthOf = (n: DiagramNode) => Math.round(Math.max(textWidth(n.title, 19.5), textWidth(n.note, 16.75), 112) + 2 * INSET + 4)

function place(data: Data): Record<string, Box> {
  const boxes = data.nodes.map((n) => {
    const w = widthOf(n)
    const centre = Math.min(W - PAD - w / 2, Math.max(PAD + w / 2, (n.at[0] / 100) * W))
    return [n.id, { ...n, w, x: centre - w / 2, y: PAD + n.at[1] * ROW }] as const
  })
  return Object.fromEntries(boxes)
}

const clamp = (v: number, low: number, high: number) => Math.min(Math.max(low, high), Math.max(Math.min(low, high), v))

interface Leg {
  d: string
  /** Where it leaves the first box and where it reaches the second. */
  from: Point
  to: Point
}

/** A straight line in the same row, a soft curve between rows. */
function route(a: Box, b: Box): Leg {
  const right = b.x + b.w / 2 > a.x + a.w / 2
  if (a.at[1] === b.at[1]) {
    const y = a.y + NODE / 2
    const [from, to]: Point[] = [[right ? a.x + a.w : a.x, y], [right ? b.x : b.x + b.w, y]]
    return { d: `M${from!.join(' ')}H${to![0]}`, from: from!, to: to! }
  }
  const down = b.y > a.y
  const middle = (n: Box) => n.x + n.w / 2
  const straight = Math.abs(middle(a) - middle(b)) < 50
  const x1 = straight ? middle(a) : clamp(middle(b), a.x + 24, a.x + a.w - 24)
  const x2 = straight ? middle(a) : clamp(x1, b.x + 34, b.x + b.w - 24)
  const y1 = down ? a.y + NODE : a.y
  const y2 = down ? b.y : b.y + NODE
  const bend = (y2 - y1) * 0.45
  return { d: `M${x1} ${y1}C${x1} ${y1 + bend} ${x2} ${y2 - bend} ${x2} ${y2}`, from: [x1, y1], to: [x2, y2] }
}

/** The outline of a box on the path, in two halves that part where the request comes in and meet where it goes out. */
function halves(box: Box, before?: Leg, after?: Leg) {
  const inside = ([x, y]: Point): Point => [x - box.x, y - box.y]
  const enter = before && inside(before.to)
  const leave = after && inside(after.from)
  return around(box.w, NODE, CORNER, enter ?? opposite(box.w, NODE, leave!), leave ?? opposite(box.w, NODE, enter!))
}

/** The lit line, drawn three times from wide and faint to thin and bright. */
const glow = [[16, 0.1], [9, 0.2], [3.5, 1]] as const

/** Below this width the text in the drawing would be too small, so the list takes over. */
const from = {
  md: { list: 'md:sr-only', drawing: 'hidden md:block', caption: 'md:mt-4 md:text-center' },
  xl: { list: 'xl:sr-only', drawing: 'hidden xl:block', caption: 'xl:mt-4 xl:text-center' },
}

export function Diagram({ data, drawnFrom, className }: { data: Data; drawnFrom: keyof typeof from; className?: string }) {
  const figure = useRef<HTMLElement>(null)
  const show = from[drawnFrom]
  const boxes = place(data)
  const rows = Math.max(...data.nodes.map((n) => n.at[1])) + 1
  const H = PAD * 2 + (rows - 1) * ROW + NODE
  const legs = data.path.slice(1).map((id, i) => route(boxes[data.path[i]!]!, boxes[id]!))

  // The order in which the grey drawing appears: along the path first, then what hangs off it.
  const order = [...data.path, ...data.nodes.map((n) => n.id).filter((id) => !data.path.includes(id))]

  useScenes(
    (room) => {
      const root = figure.current!
      return room[drawnFrom] ? follow(root) : [thread(root.querySelector('ol')!, 'top 74%', 'bottom 58%')]
    },
    [data, drawnFrom],
  )

  return (
    <figure ref={figure} className={className}>
      <DiagramSteps data={data} className={show.list} />
      <div className={show.drawing}>
        <svg viewBox={`0 0 ${W} ${H}`} className="diagram h-auto w-full origin-bottom overflow-visible" aria-hidden>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {data.side.map(([from, to]) => (
              <path key={from + to} d={route(boxes[from]!, boxes[to]!).d} data-order={Math.max(order.indexOf(from), order.indexOf(to)) - 0.5} className="diagram-side" />
            ))}
            {legs.map(({ d }, i) => (
              <path key={d} d={d} pathLength={100} data-order={i + 0.5} className="diagram-way" />
            ))}
            {legs.map(({ d }) => (
              <g key={d} data-leg>
                {glow.map(([width, opacity]) => (
                  <path key={width} d={d} pathLength={100} strokeWidth={width} strokeOpacity={opacity} />
                ))}
              </g>
            ))}
          </g>
          {data.nodes.map((n) => {
            const box = boxes[n.id]!
            const stop = data.path.indexOf(n.id)
            return (
              <g key={n.id} transform={`translate(${box.x} ${box.y})`} data-order={order.indexOf(n.id)} data-stop={stop < 0 ? undefined : stop} className="diagram-box">
                <rect width={box.w} height={NODE} rx={CORNER} />
                {stop >= 0 && (
                  <g fill="none">
                    <rect width={box.w} height={NODE} rx={CORNER} className="diagram-glow" />
                    {halves(box, legs[stop - 1], legs[stop]).map((d, half) => (
                      <path key={half} d={d} pathLength={100} className="diagram-edge" style={{ '--way': half ? -1 : 1 } as CSSProperties} />
                    ))}
                  </g>
                )}
                <text x={INSET} y="34" fill="var(--text)" fontWeight="640" className="text-[18px] max-[96rem]:text-[19.5px]">
                  {n.title}
                </text>
                <text x={INSET} y="57" fill="var(--quiet)" className="text-[15px] max-[96rem]:text-[16.75px]">
                  {n.note}
                </text>
              </g>
            )
          })}
          <g data-request opacity="0">
            <circle r="19" fill="var(--accent)" opacity="0.2" />
            <circle r="10.5" fill="var(--accent)" opacity="0.5" />
            <circle r="5.5" fill="#fff3e6" />
          </g>
        </svg>
      </div>
      <figcaption className={cx('mt-5 text-quiet', show.caption)}>{data.caption}</figcaption>
    </figure>
  )
}

/** The same picture as a list. Phones see it, and screen readers read it everywhere. */
function DiagramSteps({ data, className }: { data: Data; className?: string }) {
  const node = (id: string) => data.nodes.find((n) => n.id === id)!
  const seen = new Set(data.path)
  const branches = (id: string) =>
    data.side
      .filter(([from, to]) => from === id && !data.path.includes(to))
      .map(([, to]) => to)
      .filter((to) => !seen.has(to) && seen.add(to))

  const steps = data.path.map((id) => ({ id, side: branches(id) }))
  // Boxes that lead into the path, or hang off another side box, go with the step they touch.
  for (const n of data.nodes) {
    if (seen.has(n.id)) continue
    const touching = data.side.find((pair) => pair.includes(n.id) && pair.some((id) => id !== n.id && seen.has(id)))
    const other = touching?.find((id) => id !== n.id)
    const step = steps.find((s) => s.id === other || s.side.includes(other ?? '')) ?? steps[steps.length - 1]!
    step.side.push(n.id)
    seen.add(n.id)
  }

  return (
    <ol className={cx('relative', className)}>
      <Thread className="bottom-4 left-[5px] top-3" />
      {steps.map((step) => (
        <li key={step.id}>
          <Step node={node(step.id)} />
          {step.side.map((id) => (
            <Step key={id} node={node(id)} aside />
          ))}
        </li>
      ))}
    </ol>
  )
}

/** One stop on the trail. A stop beside the path is set in, with an open dot. */
function Step({ node, aside = false }: { node: DiagramNode; aside?: boolean }) {
  return (
    <div className={cx('relative py-[0.4rem]', aside ? 'pl-14' : 'pl-8')}>
      <span
        aria-hidden
        data-stop={aside ? undefined : ''}
        className={cx(
          'absolute top-[0.8rem] size-[13px] rounded-full',
          aside
            ? 'left-8 border-2 border-edge bg-ground before:absolute before:right-full before:top-1 before:w-6 before:border-t-2 before:border-dotted before:border-edge'
            : 'left-0 border-[3px] border-ground bg-accent transition-colors duration-200 data-ahead:bg-edge',
        )}
      />
      <p className="leading-snug">
        <span className={aside ? undefined : 'font-semibold'}>{node.title}</span>
        <span className="type-small ml-2.5 text-quiet">{node.note}</span>
      </p>
    </div>
  )
}
