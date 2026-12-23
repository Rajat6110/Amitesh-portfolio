import type { Diagram as Data, DiagramNode } from '@/content/types'
import { cx } from '@/lib/cx'

/** The picture is drawn on a fixed sheet and scales with its box. */
const W = 860
const NODE = 78
const ROW = 162
const PAD = 14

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

/** A straight line in the same row, a soft curve between rows. */
function route(a: Box, b: Box) {
  const right = b.x + b.w / 2 > a.x + a.w / 2
  if (a.at[1] === b.at[1]) {
    const y = a.y + NODE / 2
    return `M${right ? a.x + a.w : a.x} ${y}H${right ? b.x : b.x + b.w}`
  }
  const down = b.y > a.y
  const middle = (n: Box) => n.x + n.w / 2
  const straight = Math.abs(middle(a) - middle(b)) < 50
  const x1 = straight ? middle(a) : clamp(middle(b), a.x + 24, a.x + a.w - 24)
  const x2 = straight ? middle(a) : clamp(x1, b.x + 34, b.x + b.w - 24)
  const y1 = down ? a.y + NODE : a.y
  const y2 = down ? b.y : b.y + NODE
  const bend = (y2 - y1) * 0.45
  return `M${x1} ${y1}C${x1} ${y1 + bend} ${x2} ${y2 - bend} ${x2} ${y2}`
}

/** Below this width the text in the drawing would be too small, so the list takes over. */
const from = {
  md: { list: 'md:sr-only', drawing: 'hidden md:block', caption: 'md:mt-4 md:text-center' },
  xl: { list: 'xl:sr-only', drawing: 'hidden xl:block', caption: 'xl:mt-4 xl:text-center' },
}

export function Diagram({ data, drawnFrom, className }: { data: Data; drawnFrom: keyof typeof from; className?: string }) {
  const show = from[drawnFrom]
  const boxes = place(data)
  const rows = Math.max(...data.nodes.map((n) => n.at[1])) + 1
  const H = PAD * 2 + (rows - 1) * ROW + NODE
  const lit = data.path.slice(1).map((id, i) => route(boxes[data.path[i]], boxes[id]))

  return (
    <figure className={className}>
      <DiagramSteps data={data} className={show.list} />
      <svg viewBox={`0 0 ${W} ${H}`} className={cx('h-auto w-full overflow-visible', show.drawing)} aria-hidden>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {data.side.map(([from, to]) => (
            <path key={from + to} d={route(boxes[from], boxes[to])} stroke="#7b7b80" strokeWidth="2" strokeDasharray="6 7" />
          ))}
          {[
            { width: 16, opacity: 0.1 },
            { width: 9, opacity: 0.2 },
            { width: 3.5, opacity: 1 },
          ].map((line) => (
            <path key={line.width} d={lit.join('')} stroke="var(--accent)" strokeWidth={line.width} opacity={line.opacity} />
          ))}
        </g>
        {data.nodes.map((n) => {
          const box = boxes[n.id]
          const on = data.path.includes(n.id)
          return (
            <g key={n.id} transform={`translate(${box.x} ${box.y})`}>
              <rect width={box.w} height={NODE} rx="6" fill="#1f1d1d" stroke={on ? 'var(--accent)' : '#4a4a4e'} strokeWidth={on ? 2 : 1.5} />
              <text x={INSET} y="34" fill="var(--text)" fontWeight="640" className="text-[18px] max-[96rem]:text-[19.5px]">
                {n.title}
              </text>
              <text x={INSET} y="57" fill="var(--quiet)" className="text-[15px] max-[96rem]:text-[16.75px]">
                {n.note}
              </text>
            </g>
          )
        })}
      </svg>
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
    const step = steps.find((s) => s.id === other || s.side.includes(other ?? '')) ?? steps[steps.length - 1]
    step.side.push(n.id)
    seen.add(n.id)
  }

  return (
    <ol className={cx('relative before:absolute before:bottom-4 before:left-[5px] before:top-3 before:w-[3px] before:bg-accent before:shadow-[0_0_12px_#ff7a33b3]', className)}>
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
        className={cx('absolute top-[0.8rem] size-[13px] rounded-full', aside ? 'left-8 border-2 border-edge bg-ground before:absolute before:right-full before:top-1 before:w-6 before:border-t-2 before:border-dotted before:border-edge' : 'left-0 border-[3px] border-ground bg-accent')}
      />
      <p className="leading-snug">
        <span className={aside ? undefined : 'font-semibold'}>{node.title}</span>
        <span className="type-small ml-2.5 text-quiet">{node.note}</span>
      </p>
    </div>
  )
}
