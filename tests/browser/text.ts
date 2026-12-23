import type { Page } from '@playwright/test'

/**
 * Looks at every visible line of text on the page and reports lines that touch each other,
 * lines cut off by the screen, boxes of a diagram that overlap, and sideways scrolling.
 */
export function layoutProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    interface Line { el: Element; text: string; left: number; right: number; top: number; bottom: number }
    const lines: Line[] = []

    const hidden = (el: Element) => {
      for (let e: HTMLElement | null = el as HTMLElement; e && e !== document.body; e = e.parentElement) {
        const style = getComputedStyle(e)
        const screenReaderOnly = e.offsetWidth <= 1 && style.overflow === 'hidden'
        if (style.display === 'none' || style.visibility === 'hidden' || style.position === 'fixed' || Number(style.opacity) === 0 || screenReaderOnly) return true
        if (e instanceof HTMLDialogElement && !e.open) return true
      }
      return false
    }

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode as Text
      const el = node.parentElement
      if (!el || !node.data.trim() || ['SCRIPT', 'STYLE'].includes(el.tagName) || hidden(el)) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const rect of range.getClientRects()) {
        // The box of a line is taller than its letters.
        const trim = rect.height * 0.2
        const line = { el, text: node.data.trim().slice(0, 36), left: rect.left, right: rect.right, top: rect.top + scrollY + trim, bottom: rect.bottom + scrollY - trim }
        for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
          if (getComputedStyle(e).overflow !== 'hidden') continue
          const box = e.getBoundingClientRect()
          line.left = Math.max(line.left, box.left)
          line.right = Math.min(line.right, box.right)
          line.top = Math.max(line.top, box.top + scrollY)
          line.bottom = Math.min(line.bottom, box.bottom + scrollY)
        }
        if (line.right - line.left > 2 && line.bottom - line.top > 2) lines.push(line)
      }
    }
    if (lines.length < 5) return [`only ${lines.length} lines of text found`]

    const found = new Set<string>()
    for (const line of lines) if (line.left < -1 || line.right > innerWidth + 1) found.add(`cut off: "${line.text}"`)
    lines.sort((a, b) => a.top - b.top)
    lines.forEach((a, i) => {
      for (const b of lines.slice(i + 1)) {
        if (b.top >= a.bottom) break
        const across = Math.min(a.right, b.right) - Math.max(a.left, b.left)
        const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
        if (a.el !== b.el && across > 2 && down > 1.5) found.add(`overlap: "${a.text}" and "${b.text}"`)
      }
    })

    for (const svg of document.querySelectorAll('svg.diagram')) {
      if (!svg.getBoundingClientRect().width) continue
      // A box is drawn from several shapes in the same place. Its first one is the box itself.
      const boxes = [...svg.querySelectorAll('.diagram-box > rect')].map((r) => r.getBoundingClientRect())
      if (boxes.length < 3) found.add(`only ${boxes.length} boxes found in "${svg.parentElement?.querySelector('figcaption')?.textContent}"`)
      boxes.forEach((a, i) => {
        for (const b of boxes.slice(i + 1)) if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) found.add(`diagram boxes overlap in "${svg.parentElement?.querySelector('figcaption')?.textContent}"`)
      })
    }

    if (document.documentElement.scrollWidth > innerWidth) found.add(`scrolls sideways: ${document.documentElement.scrollWidth} in a screen of ${innerWidth}`)
    return [...found]
  })
}
