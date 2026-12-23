/** A number from 0 to 1 that the styles read, written only when it has changed enough to see. */
export function dial(element: HTMLElement | SVGElement, name: `--${string}`) {
  let last = ''
  return {
    set(value: number) {
      const next = String(Math.round(value * 1000) / 1000)
      if (next !== last) element.style.setProperty(name, (last = next))
    },
    clear() {
      last = ''
      element.style.removeProperty(name)
    },
  }
}
