const calm = '(prefers-reduced-motion: reduce)'

export const wantsCalm = () => window.matchMedia(calm).matches

/** Calls back when someone turns on "reduce motion" while the page is open. */
export function onCalm(callback: () => void, signal: AbortSignal) {
  window.matchMedia(calm).addEventListener('change', (event) => event.matches && callback(), { signal })
}

/** For tests and comparisons: ?scene=live draws on any computer, ?scene=still always keeps the pictures. */
export const sceneWish = () => new URLSearchParams(window.location.search).get('scene')

/**
 * Opens the graphics context, or returns nothing when this visit should stay with the still pictures:
 * reduced motion, data saving, an old browser, or a computer that would have to draw without a graphics card.
 */
export function openContext(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
  const wish = sceneWish()
  const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
  if (wish === 'still' || wantsCalm() || saving) return null
  if (!('DecompressionStream' in window && 'Worker' in window && 'createImageBitmap' in window)) return null
  return canvas.getContext('webgl2', { alpha: false, antialias: false, stencil: false, failIfMajorPerformanceCaveat: wish !== 'live' })
}
