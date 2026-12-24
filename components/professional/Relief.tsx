'use client'

import type { CSSProperties } from 'react'
import { cx } from '@/lib/cx'
import { hill, ring } from '@/lib/hill'
import type { Point } from '@/lib/landscape'

const floors = 7
/** Where the trail enters a floor. It starts in front on the left and winds to the right, two points of the outline for every floor. */
const gate = (k: number) => 16 - (floors - 1 - k) * 2

const mean = (line: Point[]): Point => [line.reduce((sum, [x]) => sum + x, 0) / line.length, line.reduce((sum, [, y]) => sum + y, 0) / line.length]
const at = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`

/**
 * A model of a hill that exists nowhere else: its contour lines as sheets on top of each other, with a trail to the top.
 * The same words always make the same hill. The pose and the movement are in "case studies" in app/globals.css.
 */
export function Relief({ name, className }: { name: string; className?: string }) {
  const outlines = hill(name)
  const rings = outlines.map((_, k) => ring(name, k))
  const [xs, ys] = [rings[floors - 1]!.map(([x]) => x), rings[floors - 1]!.map(([, y]) => y)]
  const [left, top] = [Math.floor(Math.min(...xs)) - 1, Math.floor(Math.min(...ys)) - 1]
  const [width, height] = [Math.ceil(Math.max(...xs)) + 1 - left, Math.ceil(Math.max(...ys)) + 1 - top]
  const summit = mean(rings[0]!)

  return (
    <span data-relief aria-hidden className={cx('relief', className)}>
      <span data-model className="relief-model" style={{ aspectRatio: `${width} / ${height}` }}>
        {/* The lowest floor comes first, so every other one lies on it. */}
        {rings
          .map((line, k) => {
            const leg = `M${at(line[gate(k)]!)}L${at(k ? rings[k - 1]![gate(k - 1)]! : summit)}`
            return (
              <svg key={k} viewBox={`${left} ${top} ${width} ${height}`} style={{ '--floor': floors - 1 - k } as CSSProperties}>
                <path d={outlines[k]} className="relief-floor" />
                {k > 0 && <path d={outlines[k - 1]} className="relief-shade" />}
                <path data-leg d={leg} pathLength={1} className="relief-trail" />
                {k === 0 && (
                  <g className="relief-top">
                    <circle cx={summit[0].toFixed(1)} cy={summit[1].toFixed(1)} r="5" fill="#ff7a33" fillOpacity="0.35" />
                    <circle cx={summit[0].toFixed(1)} cy={summit[1].toFixed(1)} r="1.9" fill="#fff3e6" />
                  </g>
                )}
              </svg>
            )
          })
          .reverse()}
        {/* Between two floors the trail goes straight up. */}
        {rings.slice(0, -1).map((line, k) => {
          const [x, y] = line[gate(k)]!
          return <i key={k} data-step className="relief-step" style={{ '--floor': floors - 2 - k, left: `${(((x - left) / width) * 100).toFixed(1)}%`, top: `${(((y - top) / height) * 100).toFixed(1)}%` } as CSSProperties} />
        })}
      </span>
    </span>
  )
}
