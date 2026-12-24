import type { CSSProperties, ReactNode } from 'react'
import { contourPaths } from '@/lib/contours'
import { hill } from '@/lib/hill'

/* The things on the desk. They only decorate: everything they say is also written below them. See "side projects" in app/globals.css. */

const sheet = { width: 640, height: 420 }
const panels = 4

/** Height of the land on the map: a few round hills, each with its middle, its width and its height. */
const hills = [
  [148, 96, 92, 1],
  [452, 84, 120, 1.2],
  [330, 372, 130, 0.95],
  [604, 336, 96, 1.05],
  [22, 330, 90, 0.7],
] as const
const land = (x: number, y: number) => hills.reduce((sum, [cx, cy, r, h]) => sum + h * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / r ** 2), 0)

const route = 'M58 262C104 214 140 226 186 236S262 262 288 222 330 150 372 168 428 236 482 226 536 178 566 152'
/** Where the walk has been, with the share of the way walked by then, and where it wants to go next. */
const been = [[58, 262, 0], [186, 236, 0.24], [288, 222, 0.44], [482, 226, 0.8]] as const
const next = [[566, 152], [596, 66]] as const

/** A paper map in four folds, with the places somebody has been and the ones that come next. */
export function Atlas() {
  const levels = Array.from({ length: 11 }, (_, i) => 0.16 + i * 0.1)
  const lines = contourPaths(land, { ...sheet, cell: 10, levels, margin: 30 })
  return (
    <div className="atlas" data-object="map">
      <span className="atlas-shadow" />
      <svg className="absolute size-0" aria-hidden>
        <symbol id="atlas" viewBox={`0 0 ${sheet.width} ${sheet.height}`}>
          <rect {...sheet} fill="#f4eddd" />
          <path d="M250-10C262 60 236 104 250 150S236 262 214 300 178 372 184 430" fill="none" stroke="#a9bdb4" strokeWidth="9" />
          <g fill="none" stroke="#66705a">
            {lines.map(({ level, d }, i) => (
              <path key={level} d={d} strokeOpacity={i % 4 === 0 ? 0.75 : 0.38} strokeWidth={i % 4 === 0 ? 1.5 : 1.1} />
            ))}
          </g>
          <mask id="atlas-walked" maskUnits="userSpaceOnUse" x="0" y="0" {...sheet}>
            <path className="atlas-route" d={route} pathLength={1} fill="none" stroke="#fff" strokeWidth="14" />
          </mask>
          <path d={route} mask="url(#atlas-walked)" fill="none" stroke="#b56e3a" strokeWidth="4.5" strokeLinecap="round" strokeDasharray="0.1 11" />
          {been.map(([x, y, at]) => (
            <circle key={x} className="atlas-pin" style={{ '--at': at } as CSSProperties} cx={x} cy={y} r="10" fill="#b56e3a" stroke="#f1eee6" strokeWidth="4" />
          ))}
          {next.map(([x, y]) => (
            <circle key={x} className="atlas-pin" style={{ '--at': 0.92 } as CSSProperties} cx={x} cy={y} r="9" fill="#f1eee6" stroke="#b56e3a" strokeWidth="3.5" />
          ))}
          <g fontSize="19" fontWeight="600" fill="#252522">
            <circle cx="24" cy="392" r="7" fill="#b56e3a" />
            <text x="38" y="398.5">Been</text>
            <circle cx="100" cy="392" r="6" fill="none" stroke="#b56e3a" strokeWidth="3" />
            <text x="113" y="398.5">Next</text>
          </g>
        </symbol>
      </svg>
      {Array.from({ length: panels }, (_, i) => (
        <span key={i} className="atlas-panel" data-lit={i % 2 === 0 || undefined} style={{ '--i': i, '--odd': i % 2 } as CSSProperties}>
          <svg viewBox={`${(i * sheet.width) / panels} 0 ${sheet.width / panels} ${sheet.height}`} preserveAspectRatio="none">
            <use href="#atlas" {...sheet} />
          </svg>
        </span>
      ))}
    </div>
  )
}

/** Lines of writing on a page: how far each of them runs. The gap is a new paragraph. */
const writing = [0.92, 1, 0.86, 0.97, 1, 0.58, 0, 0.95, 0.9, 1, 0.72]

function Writing({ marked = false }: { marked?: boolean }) {
  return (
    <svg viewBox="0 0 100 140" className="absolute inset-0 size-full" fill="none" strokeLinecap="round">
      {marked && <path d="M14 51.4H87M14 61.2H87M14 71H57" stroke="#7a2e2e" strokeOpacity="0.24" strokeWidth="7.5" strokeLinecap="butt" pathLength={1} className="tome-mark" />}
      {writing.map((share, i) => share > 0 && <path key={i} d={`M15 ${22 + i * 9.8}h${70 * share}`} stroke="#24231f" strokeOpacity="0.42" strokeWidth="2.1" />)}
    </svg>
  )
}

/** A book that opens. Its first page turns, and a sentence worth keeping gets marked. */
export function Tome({ title, line }: { title: ReactNode; line: string }) {
  return (
    <div className="tome" data-object="book">
      <span className="tome-shadow" />
      <span className="tome-back" />
      <span className="tome-spine" />
      <span className="tome-side" />
      <span className="tome-foot" />
      <span className="tome-page">
        <Writing marked />
      </span>
      <span className="tome-leaf">
        <span className="tome-page tome-title">
          <span className="subheading">{title}</span>
          <span className="italic-alt">{line}</span>
        </span>
        <span className="tome-page tome-under">
          <Writing />
        </span>
      </span>
      <span className="tome-cover">
        <span className="tome-front">
          <svg viewBox="0 0 100 150" preserveAspectRatio="xMaxYMax slice" fill="none" stroke="#f5f1e8" strokeOpacity="0.4" className="absolute inset-0 size-full">
            {hill(line).map((d) => (
              <path key={d} d={d} vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
        </span>
        <span className="tome-inside" />
      </span>
    </div>
  )
}

/** For a side project without a thing of its own. */
export function Relief({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMax slice" fill="none" stroke="currentColor" strokeOpacity="0.5" className="absolute inset-0 size-full">
      {hill(name).map((d) => (
        <path key={d} d={d} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  )
}
