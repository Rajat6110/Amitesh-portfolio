import { cutFor, viewRect, type Cut, type DesignRect, type View } from '@/three/terrain/frame'
import scene from '@/three/terrain/scene.json'
import type { Painting } from '@/three/terrain/world'
import { mostPixels, takeEarly } from './early'

export const viewOf = (name: Painting): View => (name === 'summit' ? 'summit' : 'home')

/** Pixels to draw for every CSS pixel. Up to 4K, that is every pixel of the screen. */
export function density(width: number, height: number, screen: number) {
  return Math.min(screen, 2, Math.sqrt(mostPixels / (width * height)))
}

export type Print = { src: string; size: number; cut: Cut; part: DesignRect }

/** The smallest painting that is still sharp on this screen, and the part of the design it covers. */
export function paintingFor(name: Painting, width: number, height: number, pixels: number): Print {
  const view = viewOf(name)
  const cut = cutFor(view, width, height)
  const { widths, ...part } = (scene.rock[view] as Partial<Record<Cut, DesignRect & { widths: number[] }>>)[cut]!
  // How wide the whole painting would be on this screen, in device pixels.
  const needed = (part.width / viewRect(view, width, height).width) * width * pixels
  const size = widths.find((w) => w >= needed * 0.92) ?? widths.at(-1)!
  return { src: `/rock/${name}-${cut}-${size}.avif`, size, cut, part }
}

/** Decodes a painting away from the main thread, ready for the graphics card. */
export async function loadPainting(src: string, signal: AbortSignal) {
  const file = await (takeEarly(src) ?? fetch(src, { signal }))
  if (!file.ok) throw new Error(`${src}: ${file.status}`)
  return createImageBitmap(await file.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
}
