import { contourPaths } from '@/lib/contours'
import { loss, paper, toMap } from '@/lib/landscape'
import { Walk } from './Walk'

/** The map is drawn while the site is built. Only the walks on it are worked out in the browser. */
export function Descent() {
  const levels = Array.from({ length: 24 }, (_, i) => -0.86 + i * 0.075)
  const lines = contourPaths((x, y) => loss(...toMap([x, y])), { ...paper, cell: 8, levels, margin: 24 })
  // Every fifth line is stronger, as on a real map.
  return <Walk strong={lines.filter((_, i) => i % 5 === 0).map(({ d }) => d).join('')} fine={lines.filter((_, i) => i % 5 !== 0).map(({ d }) => d).join('')} />
}
