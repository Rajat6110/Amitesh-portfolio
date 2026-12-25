import type { Model } from '@/three/terrain/model'
import type { Order } from '@/three/terrain/worker'
import { takeEarly } from './early'

let started: { src: string; model: Promise<Model>; worker: Worker } | null = null

function build(src: string) {
  const worker = new Worker(new URL('../../three/terrain/worker.ts', import.meta.url), { type: 'module' })
  const model = new Promise<Model>((done, fail) => {
    worker.onerror = (event) => fail(new Error(event.message || 'The terrain could not be built'))
    worker.onmessage = ({ data }: MessageEvent<{ model?: Model; error?: string }>) => {
      worker.terminate()
      if (data.model) done(data.model)
      else fail(new Error(data.error))
    }
    const send = (order: Order, transfer: Transferable[] = []) => worker.postMessage(order, transfer)
    const phone = src.includes('phone')
    const plain = () => send({ url: new URL(src, window.location.origin).href, phone })
    const early = takeEarly(src)
    if (!early) return plain()
    early
      .then((file) => (file.ok ? file.arrayBuffer() : Promise.reject(new Error(`${file.status}`))))
      .then((bytes) => send({ bytes, phone }, [bytes]))
      .catch(plain)
  })
  return { src, model, worker }
}

/** Begins with the terrain that the head has asked for, before the page itself has come to life. */
export function startTerrain() {
  const src = Object.keys(window.early ?? {}).find((name) => name.startsWith('/terrain/'))
  if (!src || started) return
  started = build(src)
  started.model.catch(() => {})
}

/** The terrain of the intro, for drawing without a graphics card. */
export const introTerrain = () => started?.model
export const forgetTerrain = () => void (started = null)

/** Unpacks the terrain and builds everything drawn on it, away from the main thread. */
export function loadTerrain(src: string, signal: AbortSignal) {
  // During the intro it stays, in case the graphics card gives up and the sketch needs it.
  if (started?.src === src && document.documentElement.dataset.intro) return started.model
  const { model, worker } = started?.src === src ? started : build(src)
  started = null
  signal.addEventListener('abort', () => worker.terminate())
  return model
}
