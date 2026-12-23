import { useEffect, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'

/**
 * True while something further down waits to be seen for the first time, so it can be drawn right then.
 * Never true with reduced motion, on paper or without scripts: then the finished picture is there from the start.
 */
export function useWaiting(ref: RefObject<Element | null>, share = 0.35) {
  const [waiting, setWaiting] = useState(false)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const stop = () => {
      watcher.disconnect()
      window.removeEventListener('beforeprint', finish)
    }
    const finish = () => {
      flushSync(() => setWaiting(false))
      stop()
    }
    const watcher = new IntersectionObserver(
      ([entry]) => {
        const seen = entry!.intersectionRatio >= share
        setWaiting(!seen)
        if (seen) stop()
      },
      { threshold: share },
    )
    watcher.observe(ref.current!)
    window.addEventListener('beforeprint', finish)
    return stop
  }, [ref, share])
  return waiting
}
