import scene from '@/three/terrain/scene.json'

/**
 * What the intro needs, asked for before any script of the page has loaded. Without this, the 3D code would wait for
 * the page, the mountain for the 3D code, and the visitor for all of them in turn.
 */
type Cut = { until?: number; x: number; y: number; width: number; height: number }
export type Needs = { cuts: Record<string, Cut>; rock: Record<string, { width: number; widths: number[] }>; most: number }

/** More pixels than a 4K screen has are work nobody sees. */
export const mostPixels = 3840 * 2160

export const needs: Needs = { cuts: scene.cuts.home, rock: scene.rock.home, most: mostPixels }

/**
 * The terrain and the painting for this screen. It is copied into the head as text, so it may only use what it is
 * given. The answer has to be the one that paintings.ts gives, and a test compares the two.
 */
export function firstFiles({ cuts, rock, most }: Needs, width: number, height: number, screen: number) {
  const cut = ['phone', 'tablet'].find((name) => width / height <= cuts[name]!.until!) || 'wide'
  const part = cuts[cut]!
  const pixels = Math.min(screen, 2, Math.sqrt(most / (width * height)))
  const scale = Math.max(width / part.width, height / part.height)
  const { widths, width: whole } = rock[cut]!
  const needed = whole * scale * pixels
  const size = widths.find((w) => w >= needed * 0.92) || widths[widths.length - 1]
  return [cut === 'phone' ? '/terrain/mountain-phone.bin' : '/terrain/mountain.bin', `/rock/night-${cut}-${size}.avif`]
}

declare global {
  interface Window {
    /** Downloads that the head has started, by address. */
    early?: Record<string, Promise<Response>>
  }
}

/** Takes over a download from the head. Each one can be read once. */
export function takeEarly(src: string) {
  const file = window.early?.[src]
  if (file) delete window.early![src]
  return file
}

/** An early painting for the same shape of screen, if there is one. */
export const earlyPainting = (start: string) => Object.keys(window.early ?? {}).find((src) => src.startsWith(start))
