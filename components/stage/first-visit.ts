/**
 * Runs in the head, before anything is painted, so the home screen never flashes up before the intro.
 * It also makes Skip and Escape work while the rest of the scripts are still loading.
 *
 * The intro plays on the first visit to the home screen. ?intro=play shows it again, ?intro=off never does.
 * If the browser cannot remember the visit, there is no intro, because it would play every time.
 */
export const firstVisit = `(function () {
  try {
    var root = document.documentElement
    var ask = new URLSearchParams(location.search)
    var wish = ask.get('intro')
    var saving = navigator.connection && navigator.connection.saveData
    if (location.pathname !== '/' || location.hash || wish === 'off') return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (wish !== 'play' && (localStorage.getItem('intro') || ask.get('scene') === 'still' || saving)) return
    localStorage.setItem('intro', 'seen')
    history.scrollRestoration = 'manual'
    root.dataset.intro = 'dots'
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
  } catch (error) {}
})()`

declare global {
  interface Window {
    /** Ends the intro. Only there while it plays. */
    skipIntro?: () => void
  }
}
