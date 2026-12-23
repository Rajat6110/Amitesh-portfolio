import { ease, lengths, mix, part } from '@/motion/easing'
import { beats, introAt } from '@/motion/intro'
import { arrival, flight, pitchCamps, reachedAt, travelled, type Point, type Title } from '@/motion/titles'
import { cutFor, project, viewRect } from '@/three/terrain/frame'
import { trailAt } from '@/three/terrain/geometry'
import { stage } from './stage'
import { onCalm } from './support'

/** How long the first data points wait for the mountain before the visit goes on without it. */
const patience = 4000

const all = (selector: string, parent: ParentNode = document) => [...parent.querySelectorAll<HTMLElement>(selector)]

/** The box around the words of an element, without its padding. */
function words(node: Node) {
  const range = document.createRange()
  range.selectNodeContents(node)
  return range.getBoundingClientRect()
}

/**
 * Plays the intro. The mountain keeps the time, and the words follow it frame by frame, so the two never drift apart.
 *
 * The mark on <html> says how far it is, and the styles do the rest:
 * dots: the first data points, on their own dark ground
 * play: the live mountain, above the page
 * land: the live mountain is back behind the page, and the words travel to their places in it
 */
export function perform(root: HTMLElement, done: () => void) {
  const html = document.documentElement
  const control = new AbortController()
  const { signal } = control
  if (!html.dataset.intro) {
    done()
    return () => {}
  }

  const camps = all('[data-camp]', root)
  const labels = all('[data-label]', root)
  const title = root.querySelector<HTMLElement>('[data-title]')
  /** Everything on the page that is moved or faded for a moment. */
  const borrowed: HTMLElement[] = []

  /** The page is itself again. */
  function release() {
    control.abort()
    delete window.skipIntro
    delete html.dataset.intro
    history.scrollRestoration = 'auto'
    for (const { style } of borrowed) for (const name of ['opacity', 'transform', '--shell']) style.removeProperty(name)
  }

  function finish() {
    if (signal.aborted) return
    release()
    done()
  }

  /** Straight to the home screen. What was on screen fades away over it. */
  function leave() {
    if (signal.aborted) return
    if (html.dataset.intro === 'land') {
      stage.rest()
      return finish()
    }
    const picture = html.dataset.intro === 'play' ? stage.copy() : null
    if (picture) {
      picture.className = 'absolute inset-0 size-full'
      root.prepend(picture)
    }
    root.dataset.leaving = html.dataset.intro
    stage.rest()
    release()
    root.animate({ opacity: [1, 0] }, { duration: 350, easing: 'ease-out', fill: 'forwards' }).finished.then(done, done)
  }

  window.skipIntro = leave
  onCalm(leave, signal)
  // Scrolling and tabbing belong to the visitor. The home screen is there for them at once.
  window.addEventListener('scroll', () => window.scrollY > 4 && html.dataset.intro !== 'land' && leave(), { passive: true, signal })
  document.addEventListener('focusin', (event) => !root.contains(event.target as Node) && leave(), { signal })

  const film = root.querySelector<HTMLVideoElement>('[data-film]')
  if (film) roll(film)
  else open()

  /** Waits until the data points are on and the mountain is ready, and not much longer. */
  function open() {
    const blinking = all('[data-dots]', root)[0]!.getAnimations({ subtree: true })
    let blinked = false
    void Promise.allSettled(blinking.map((dot) => dot.finished)).then(() => {
      blinked = true
      start()
    })
    let started = false
    const start = () => {
      if (signal.aborted || started) return
      if (stage.status === 'still') return leave()
      if (stage.status !== 'live' || !blinked) return
      started = true
      // The data points have been on for a while, so the stream follows right away.
      stage.play('intro', { from: beats.stream - 0.1, onFrame: show, onEnd: finish })
    }
    const unwatch = stage.watch(() => {
      start()
      if (started && stage.status !== 'live') leave()
    })
    signal.addEventListener('abort', unwatch)
    start()
    beforeLong(() => started)
  }

  function roll(film: HTMLVideoElement) {
    film.addEventListener('ended', leave, { signal })
    film.addEventListener('error', leave, { signal })
    film.play().catch(leave)
    beforeLong(() => film.currentTime > 0)
  }

  /** Counts only the time that someone is looking. */
  function beforeLong(started: () => boolean) {
    let waited = 0
    const timer = setInterval(() => {
      if (started()) return clearInterval(timer)
      if (document.visibilityState === 'visible') waited += 250
      if (waited >= patience) leave()
    }, 250)
    signal.addEventListener('abort', () => clearInterval(timer))
  }

  // ---------- one frame ----------

  let size = { width: 0, height: 0 }
  let places: { progress: number; label: Point; from: number }[] = []
  let large: Title = { x: 0, y: 0, size: 0, track: 0 }
  /** From the words of a label to the words of its button: how far, how much larger, and how far those are inside the button. */
  type Trip = { button: HTMLElement; way: Point; larger: number; inset: Point }
  /** What travels where. On phones the header only has room for the first name, so the second one fades. */
  let landing: { small: Title; whole: boolean; trips: Trip[]; parts: { element: HTMLElement; step: number }[] } | null = null

  /** Where a place on the trail is on the screen at this moment. */
  function spot(t: number, progress: number): Point {
    const rect = viewRect('home', size.width, size.height)
    return project(trailAt(stage.trail()!, progress), introAt(t, cutFor('home', size.width, size.height), rect).pose, rect, size.width, size.height)
  }

  /** Sets up camp for this size of screen: where each label goes, and where the name stands. */
  function pitch() {
    size = { width: root.clientWidth, height: root.clientHeight }
    const screen = { width: size.width, height: Math.min(size.height, window.innerHeight) }
    const path = pitchCamps((progress) => spot(beats.home, progress), labels.map((label) => ({ width: label.offsetWidth, height: label.offsetHeight })), screen)
    places = path.map((camp) => ({ ...camp, from: reachedAt(camp.progress) }))
    places.forEach(({ label: [x, y] }, i) => {
      labels[i]!.style.transform = `translate(${x}px, ${y}px)`
      labels[i]!.dataset.side = x < 0 ? 'left' : 'right'
    })
    title!.removeAttribute('style')
    const { fontSize } = getComputedStyle(title!)
    large = { x: (size.width - title!.offsetWidth) / 2, y: screen.height * 0.27, size: parseFloat(fontSize), track: -0.035 }
  }

  /** The words let go of the mountain. From here on, the real buttons take the place of the labels. */
  function land() {
    const wordmark = document.querySelector<HTMLElement>('[data-wordmark]')!
    const trips = all('[data-role]').map((button, i): Trip => {
      const [label, own, box] = [words(labels[i]!), words(button), button.getBoundingClientRect()]
      return { button, way: [label.left - own.left, label.top - own.top], larger: label.width / own.width, inset: [own.left - box.left, own.top - box.top] }
    })
    const own = words(wordmark.firstChild!)
    const parts = all('[data-arrive]').map((element) => ({ element, step: Number(element.dataset.arrive) }))
    landing = {
      small: { x: own.left, y: own.top + own.height / 2, size: parseFloat(getComputedStyle(wordmark).fontSize), track: 0 },
      whole: wordmark.querySelector('span')!.offsetWidth > 1,
      trips,
      parts,
    }
    borrowed.push(...trips.map((trip) => trip.button), ...parts.map((part) => part.element))
    html.dataset.intro = 'land'
  }

  function show(t: number) {
    if (html.dataset.intro === 'dots') html.dataset.intro = 'play'
    if (!landing && (root.clientWidth !== size.width || root.clientHeight !== size.height)) pitch()
    if (!landing && t >= beats.home) land()

    const { x, y, size: font, track } = landing ? flight(t, large, landing.small) : large
    const lit = part(t, beats.name, beats.name + 0.8)
    Object.assign(title!.style, {
      opacity: t < beats.name ? '0' : '1',
      transform: `translate(${x}px, ${y}px) translateY(-50%)`,
      fontSize: `${font}px`,
      letterSpacing: `${track}em`,
      // The light comes from the right, where the sun is, and spreads over the whole name.
      maskImage: lit < 1 ? `linear-gradient(270deg, #000 ${lit * 250 - 150}%, transparent ${lit * 250}%)` : 'none',
    })

    if (landing) {
      const { trips, parts, whole } = landing
      trips.forEach(({ button, way, larger, inset }, i) => {
        const gone = travelled(t, i)
        const scale = mix(larger, 1, gone[1])
        const [x, y] = gone.map((k, axis) => way[axis]! * (1 - k) - (scale - 1) * inset[axis]!)
        button.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
        // Its frame only shows once it is almost there, so the frames never cross.
        button.style.setProperty('--shell', `${part(gone[1], 0.9, 1) * 100}%`)
      })
      for (const { element, step } of parts) element.style.opacity = `${arrival(t, step)}`
      if (!whole) (title!.lastElementChild as HTMLElement).style.opacity = `${1 - part(t, beats.home, beats.home + 0.5)}`
      return
    }

    places.forEach(({ progress, from }, i) => {
      const since = t - from
      const camp = camps[i]!
      const [x, y] = spot(t, progress)
      camp.style.opacity = since > 0 ? '1' : '0'
      camp.style.transform = `translate(${x}px, ${y}px)`
      camp.style.setProperty('--lit', `${part(since, 0, lengths.feedback * 1.5, ease.ui)}`)
      camp.style.setProperty('--read', `${part(since, 0.05, 0.4, ease.ui) * 100}%`)
    })
  }

  return () => {
    if (signal.aborted) return
    stage.rest()
    release()
  }
}
