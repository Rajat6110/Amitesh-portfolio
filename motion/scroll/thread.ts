import { dial } from './dial'
import type { Scene } from './scenes'

/**
 * A trail down the side of a list. It grows while the list moves through the middle of the screen, and each stop
 * lights up when the trail gets there. Stops further down carry data-ahead.
 */
export function thread(list: HTMLElement, from: string, to: string): Scene {
  const line = list.querySelector<HTMLElement>('[data-thread]')!
  const stops = [...list.querySelectorAll<HTMLElement>('[data-stop]')]
  const drawn = dial(line, '--drawn')
  return {
    over: list,
    from,
    to,
    draw(p) {
      const { top } = list.getBoundingClientRect()
      const front = top + line.offsetTop + p * line.offsetHeight
      const ahead = stops.map((stop) => {
        const box = stop.getBoundingClientRect()
        return p < 1 && (box.top + box.bottom) / 2 > front
      })
      drawn.set(p)
      stops.forEach((stop, i) => stop.toggleAttribute('data-ahead', ahead[i]))
    },
    clear() {
      drawn.clear()
      for (const stop of stops) stop.removeAttribute('data-ahead')
    },
  }
}
