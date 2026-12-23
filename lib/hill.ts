import type { Point } from './landscape'

const rings = 7
const steps = 36

/** Numbers between 0 and 1 that depend on nothing but the words. */
function* numbers(words: string) {
  let seed = 2166136261
  for (const letter of words) seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619)
  while (true) {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 1
    yield (seed >>> 8) / 2 ** 24
  }
}

/** One contour line of a small hill, from the top (0) down. The hill fills the lower part of a cover of 100 by 150. */
export function ring(words: string, k: number): Point[] {
  const some = numbers(words)
  const next = () => some.next().value as number
  const waves = [1, 2, 3, 5].map((n) => ({ n, size: (0.1 + next() * 0.16) / n ** 0.6, turn: next() * Math.PI * 2 }))
  const top: Point = [58 + next() * 24, 92 + next() * 18]
  const lean: Point = [(next() - 0.5) * 14, (next() - 0.5) * 10]
  const share = (k + 0.7) / (rings - 0.3)
  return Array.from({ length: steps }, (_, i) => {
    const angle = (i / steps) * Math.PI * 2
    const reach = 74 * share * waves.reduce((r, { n, size, turn }) => r + size * Math.sin(n * angle + turn), 1)
    return [top[0] + lean[0] * share + Math.cos(angle) * reach, top[1] + lean[1] * share + Math.sin(angle) * reach * 0.86]
  })
}

/** Every book has its own hill, drawn as contour lines. The same title always gets the same one. */
export const hill = (words: string) =>
  Array.from({ length: rings }, (_, k) => {
    const line = ring(words, k)
    const between = (i: number) => {
      const [a, b] = [line[i % steps]!, line[(i + 1) % steps]!]
      return `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`
    }
    return `M${between(0)}${line.map((_, i) => `Q${line[(i + 1) % steps]!.map((v) => v.toFixed(1)).join(' ')} ${between(i + 1)}`).join('')}Z`
  })
