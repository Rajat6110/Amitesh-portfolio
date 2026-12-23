import { describe, expect, test } from 'vitest'
import { books } from '@/content/books'
import { hill, ring } from '@/lib/hill'

describe('the contour lines on a book cover', () => {
  test('belong to the title', () => {
    expect(hill('Annapurna')).toEqual(hill('Annapurna'))
    expect(hill('Annapurna')).not.toEqual(hill('Into Thin Air'))
  })
  test('never cross, like on a real map', () => {
    for (const { title } of books) {
      for (let k = 1; k < 7; k++) {
        const [inner, outer] = [ring(title, k - 1), ring(title, k)]
        // Every point of the smaller line lies inside the larger one.
        for (const [x, y] of inner) {
          let inside = false
          for (let i = 0, j = outer.length - 1; i < outer.length; j = i++) {
            const [ax, ay] = outer[i]!
            const [bx, by] = outer[j]!
            if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
          }
          expect(inside, `${title}, line ${k}`).toBe(true)
        }
      }
    }
  })
})
