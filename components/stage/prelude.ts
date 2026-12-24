import { firstFiles, needs } from './early'

/**
 * Runs in the head, before anything is painted, so the home screen never flashes up before the intro.
 * It asks for everything the intro needs at once: scripts/ahead.mjs writes the names of the 3D files into the finished page.
 * It also makes Skip and Escape work while the rest of the scripts are still loading.
 *
 * The intro plays every time the home screen is opened or refreshed. A link to a section leads there instead, and
 * someone who comes back with the back button goes on where they were. ?intro=off leaves it out.
 */
export const prelude = `(function () {
  try {
    var root = document.documentElement
    var ask = new URLSearchParams(location.search)
    var wish = ask.get('intro')
    var saving = navigator.connection && navigator.connection.saveData
    var visit = performance.getEntriesByType('navigation')[0]
    var how = visit ? visit.type : 'navigate'
    if (location.pathname !== '/' || wish === 'off' || how === 'back_forward') return
    if (location.hash && how !== 'reload') return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (wish !== 'play' && (ask.get('scene') === 'still' || saving)) return
    // It ends at the top of the page, so nothing may lead further down.
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search)
    history.scrollRestoration = 'manual'
    root.dataset.intro = 'dots'
    window.early = {}
    ;(${firstFiles})(${JSON.stringify(needs)}, innerWidth, innerHeight, devicePixelRatio).forEach(function (src) {
      window.early[src] = fetch(src)
      window.early[src].catch(function () {})
    })
    ;[/*ahead*/].forEach(function (src) {
      document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'preload', as: 'script', href: src }))
    })
    window.skipIntro = function () {
      delete root.dataset.intro
      history.scrollRestoration = 'auto'
    }
    addEventListener('click', function (event) {
      if (window.skipIntro && event.target.closest && event.target.closest('[data-skip]')) window.skipIntro()
    })
    addEventListener('keydown', function (event) {
      if (window.skipIntro && event.key === 'Escape') window.skipIntro()
    })
    // Scrolling belongs to the visitor, so it ends the intro. But after a refresh the browser goes back down to where
    // the page was, whatever it is told. Without a hand on the wheel, the glass, the keys or the bar, that is undone.
    var byHand = false
    ;['wheel', 'touchmove', 'pointerdown', 'keydown'].forEach(function (type) {
      addEventListener(type, function (event) {
        if (type !== 'keydown' || /^( |Arrow|Page|End)/.test(event.key)) byHand = true
      }, { passive: true, capture: true })
    })
    addEventListener('scroll', function () {
      if (scrollY < 5 || !/dots|play/.test(root.dataset.intro)) return
      if (byHand) window.skipIntro()
      else scrollTo(0, 0)
    }, { passive: true })
  } catch (error) {}
})()`

declare global {
  interface Window {
    /** Ends the intro. Only there while it plays. */
    skipIntro?: () => void
  }
}
