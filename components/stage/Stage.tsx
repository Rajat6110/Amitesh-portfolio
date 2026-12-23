'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { stage } from './stage'
import { onCalm, openContext, sceneWish } from './support'

/**
 * The one canvas behind every page. Sections marked with data-window are see-through and show it.
 * Until it is ready, or when it cannot run, the still pictures in those sections do the same job.
 */
export function Stage() {
  const path = usePathname()
  const box = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => stage.open(path), [path])

  useEffect(() => {
    let stop = () => {}
    const cancel = whenQuiet(() => {
      stop = begin(box.current!)
    })
    const point = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') stage.point((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2)
    }
    window.addEventListener('pointermove', point, { passive: true })
    document.documentElement.addEventListener('pointerleave', stage.leave)
    window.addEventListener('scroll', stage.scrolled, { passive: true })
    return () => {
      cancel()
      stop()
      window.removeEventListener('pointermove', point)
      document.documentElement.removeEventListener('pointerleave', stage.leave)
      window.removeEventListener('scroll', stage.scrolled)
    }
  }, [])

  return <div ref={box} aria-hidden className="stage" />
}

/** The words come first. The scene starts loading once the page is there and has nothing better to do. */
function whenQuiet(start: () => void) {
  if (document.documentElement.dataset.intro) {
    start()
    return () => {}
  }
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

function begin(box: HTMLElement) {
  const control = new AbortController()
  const { signal } = control
  const canvas = document.createElement('canvas')
  const stop = () => {
    control.abort()
    canvas.remove()
    delete document.documentElement.dataset.live
  }
  const fail = () => {
    if (signal.aborted) return
    stop()
    stage.set('still')
  }

  const context = openContext(canvas)
  if (!context) {
    fail()
    return stop
  }
  box.append(canvas)
  canvas.addEventListener('webglcontextlost', fail, { signal })
  onCalm(fail, signal)

  const size = () => ({ width: box.clientWidth, height: box.clientHeight })
  import('./live')
    .then(({ raise }) => raise({ canvas, context, ...size(), signal, patient: sceneWish() === 'live', fail }))
    .then((mountain) => {
      const watch = new ResizeObserver(() => {
        if (mountain.fits(size())) return mountain.resize(size())
        // A phone was turned on its side, or a narrow window was made wide. The small terrain does not reach that far.
        watch.disconnect()
        stop()
        stage.set('waiting')
        next = begin(box)
      })
      watch.observe(box)
      signal.addEventListener('abort', () => watch.disconnect())
    })
    .catch(fail)

  let next = () => {}
  return () => {
    stop()
    next()
  }
}
