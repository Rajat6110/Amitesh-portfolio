import { contourPaths } from '@/lib/contours'
import { descend, loss, start, type Point } from '@/lib/landscape'

const W = 640
const H = 520
const toSheet = ([u, v]: Point): Point => [((u + 1.5) / 3) * W, ((v + 1.3) / 2.6) * H]

export function Descent() {
  const levels = Array.from({ length: 24 }, (_, i) => -0.86 + i * 0.075)
  const height = (x: number, y: number) => loss((x / W) * 3 - 1.5, (y / H) * 2.6 - 1.3)
  const lines = contourPaths(height, { width: W, height: H, cell: 8, levels, margin: 24 })
  const path = descend(start).map(toSheet)
  const steps = path.length - 1
  const end = path[steps]!

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full rounded-md border border-line bg-[#121213]" role="img" aria-label={`Contour map of a loss landscape. An orange path of ${steps} steps runs from the high ground at the top left to the lowest point.`}>
        <g fill="none" stroke="#fff">
          {lines.map((line, i) => (
            <path key={line.level} d={line.d} strokeOpacity={i % 5 === 0 ? 0.3 : 0.13} strokeWidth={i % 5 === 0 ? 1.4 : 1} />
          ))}
        </g>
        <g fill="none" stroke="var(--accent)" strokeLinejoin="round" strokeLinecap="round">
          {[
            [12, 0.12],
            [6, 0.22],
            [2.5, 1],
          ].map(([width, opacity]) => (
            <polyline key={width} points={path.map((p) => p.map(Math.round).join(',')).join(' ')} strokeWidth={width} opacity={opacity} />
          ))}
        </g>
        {path.map(([x, y], i) => (
          <circle key={i} cx={Math.round(x)} cy={Math.round(y)} r={i === steps ? 8 : 4.5} fill={i === steps ? 'var(--accent)' : '#ffc79c'} stroke="#121213" strokeWidth="2" />
        ))}
        <g fill="var(--text)" className="text-[19px] max-sm:text-[28px]">
          <text x="94" y="62">
            Start
          </text>
          <text x={Math.round(end[0])} y={Math.round(end[1])} dy="1.75em" textAnchor="middle" stroke="#121213" strokeWidth="6" paintOrder="stroke">
            Lowest point
          </text>
        </g>
      </svg>
      <figcaption className="type-small mt-3 text-quiet">Real gradient descent, worked out when this page was built. It found the low ground in {steps} steps, and it never saw the map.</figcaption>
    </figure>
  )
}
