/** Calls back once the page is there and has nothing better to do. The words always come first. */
export function whenQuiet(start: () => void) {
  let timer = 0
  const idle = () => {
    if ('requestIdleCallback' in window) timer = requestIdleCallback(start, { timeout: 2000 })
    else timer = setTimeout(start, 300) as unknown as number
  }
  if (document.readyState === 'complete') idle()
  else window.addEventListener('load', idle, { once: true })
  return () => {
    window.removeEventListener('load', idle)
    if ('cancelIdleCallback' in window) cancelIdleCallback(timer)
    else clearTimeout(timer)
  }
}

/** The intro needs every frame it can get, so everything that is not part of it waits for its end. */
export function afterIntro() {
  const html = document.documentElement
  return new Promise<void>((resolve) => {
    if (!html.dataset.intro) return resolve()
    const watch = new MutationObserver(() => {
      if (html.dataset.intro) return
      watch.disconnect()
      resolve()
    })
    watch.observe(html, { attributeFilter: ['data-intro'] })
  })
}
