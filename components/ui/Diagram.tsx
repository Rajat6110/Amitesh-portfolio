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

/** Boxes are sized by their text. The font is known, so an average width per letter is enough. */
const widthOf = (n: DiagramNode) => Math.round(Math.max(n.title.length * 9.5, n.note.length * 7.45, 104) + 40)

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

export function Diagram({ data, className }: { data: Data; className?: string }) {
  const boxes = place(data)
  const rows = Math.max(...data.nodes.map((n) => n.at[1])) + 1
  const H = PAD * 2 + (rows - 1) * ROW + NODE
  const lit = data.path.slice(1).map((id, i) => route(boxes[data.path[i]], boxes[id]))

  return (
    <figure className={className}>
      <DiagramSteps data={data} className="lg:sr-only" />
      <svg viewBox={`0 0 ${W} ${H}`} className="hidden h-auto w-full overflow-visible lg:block" aria-hidden>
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
              <text x={box.w / 2} y="34" textAnchor="middle" fill="var(--text)" fontSize="18" fontWeight="600">
                {n.title}
              </text>
              <text x={box.w / 2} y="57" textAnchor="middle" fill="var(--quiet)" fontSize="15">
                {n.note}
              </text>
            </g>
          )
        })}
      </svg>
      <figcaption className="mt-5 text-quiet lg:mt-4 lg:text-center">{data.caption}</figcaption>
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
    <ol className={cx('relative', className)}>
      {steps.map((step, i) => (
        <li key={step.id} className={cx('relative pb-3', i < steps.length - 1 && 'before:absolute before:bottom-0 before:left-6 before:top-4 before:w-[3px] before:bg-accent')}>
          <div className="relative rounded-md border-2 border-accent bg-[#1f1d1d] px-4 py-2.5">
            <p className="font-semibold leading-snug">{node(step.id).title}</p>
            <p className="type-small text-quiet">{node(step.id).note}</p>
          </div>
          {step.side.map((id) => (
            <div key={id} className="relative ml-12 mt-3 rounded-md border border-dashed border-edge bg-[#171718] px-4 py-2 before:absolute before:-left-6 before:top-1/2 before:w-6 before:border-t before:border-dashed before:border-edge">
              <p className="leading-snug">{node(id).title}</p>
              <p className="type-small text-quiet">{node(id).note}</p>
            </div>
          ))}
        </li>
      ))}
    </ol>
  )
}
