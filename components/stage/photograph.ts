/** Where the visitor last saw the page. On Back, some browsers scroll to the next page's place before the page changes. */
let seen = 0
export function followScroll(signal: AbortSignal) {
  const note = () => void (seen = window.scrollY)
  note()
  for (const type of ['scroll', 'click', 'keydown']) window.addEventListener(type, note, { capture: true, passive: true, signal })
}

/**
 * A still copy of everything on screen: the mountain, the parts of the page in view, and the header.
 * Nobody can click it or tab into it, and screen readers do not see it.
 */
export function photograph(mountain: HTMLCanvasElement | null): HTMLElement | null {
  const page = document.querySelector<HTMLElement>('body > div[data-mode]')
  if (!page) return null
  const moved = window.scrollY - seen
  const { clientWidth: width } = document.documentElement
  const height = window.innerHeight

  const sheet = document.createElement('div')
  sheet.style.cssText = `position:absolute;top:0;left:0;width:${width}px;height:${height}px;overflow:hidden;contain:strict`
  if (mountain) {
    mountain.style.cssText = `position:absolute;top:0;left:0;width:${width}px;height:100lvh`
    sheet.append(mountain)
  }

  // The empty copy of the page carries its colours. Only the parts in view go into it, each at its own place.
  const copy = page.cloneNode(false) as HTMLElement
  copy.style.cssText = 'position:absolute;inset:0'
  for (const part of page.querySelectorAll<HTMLElement>(':scope > :not(main), :scope > main > *')) {
    const { top, bottom, left, width } = part.getBoundingClientRect()
    if (getComputedStyle(part).position === 'fixed') copy.append(duplicate(part))
    else if (bottom + moved > 0 && top + moved < height) {
      const place = document.createElement('div')
      place.style.cssText = `position:absolute;top:${top + moved}px;left:${left}px;width:${width}px`
      place.append(duplicate(part))
      copy.append(place)
    }
  }
  sheet.append(copy)
  const header = document.querySelector('body > header')
  if (header) sheet.append(duplicate(header))
  return sheet
}

function duplicate(part: Element) {
  const copy = part.cloneNode(true) as Element

  // A pinned scene stays where the visitor saw it, instead of pinning itself again inside the copy.
  const pins = copy.querySelectorAll<HTMLElement>('[data-pinned]')
  part.querySelectorAll<HTMLElement>('[data-pinned]').forEach((pin, i) => {
    if (getComputedStyle(pin).position !== 'sticky') return
    const box = pin.parentElement!
    const { paddingTop, borderTopWidth } = getComputedStyle(box)
    const start = box.getBoundingClientRect().top + parseFloat(paddingTop) + parseFloat(borderTopWidth)
    pins[i]!.style.cssText += `;position:relative;top:${pin.getBoundingClientRect().top - start}px`
  })

  // Pictures that are already here are shown at once, without choosing a file again.
  const images = copy.querySelectorAll('img')
  part.querySelectorAll('img').forEach((image, i) => {
    if (!image.currentSrc) return
    const twin = images[i]!
    twin.parentElement?.querySelectorAll('source').forEach((source) => source.remove())
    for (const name of ['srcset', 'sizes', 'loading']) twin.removeAttribute(name)
    twin.decoding = 'sync'
    twin.src = image.currentSrc
  })

  copy.querySelectorAll('dialog').forEach((dialog) => dialog.remove())
  // Drawings refer to their own colours and filters by id, so those keep it.
  for (const element of [copy, ...copy.querySelectorAll('[id]')]) if (!element.closest('svg')) element.removeAttribute('id')
  return copy
}
