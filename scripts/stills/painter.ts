// Paints the rock in full detail. It reads about 30 textures for every pixel, far too much to run live,
// so the site shows the finished pictures and this file never reaches the browser.
import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, RedFormat, RepeatWrapping, RGBAFormat, ShaderMaterial, UnsignedByteType, Vector2, Vector3, Vector4, type Color } from 'three'
import type { DesignRect } from '../../three/terrain/frame.ts'
import { makeNoise, rng } from '../../three/terrain/noise.ts'
import scene from '../../three/terrain/scene.json' with { type: 'json' }
import { day, night } from './rock-colours.ts'
import { rockFragment, rockVertex } from './rock.glsl.ts'

export type RawTerrain = { nx: number; nd: number; height: Float32Array; surface: Uint8Array }
export type Paint = {
  /** 0 for the night, 1 for the day. */
  day: number
  sunAt: [number, number]
  /** The foreground of the home view darkens into the page. The summit view has no such edge. */
  front: number
}

const { x0, x1, d0, d1 } = scene.domain

export function createPainter({ nx, nd, height: h, surface }: RawTerrain, columns: number, rows: number) {
  const heightAt = (x: number, d: number) => {
    const fi = Math.min(nx - 1.001, Math.max(0, ((x - x0) / (x1 - x0)) * nx - 0.5))
    const fj = Math.min(nd - 1.001, Math.max(0, ((d - d0) / (d1 - d0)) * nd - 0.5))
    const i = fi | 0
    const j = fj | 0
    const u = fi - i
    const v = fj - j
    const k = j * nx + i
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + nx] * (1 - u) + h[k + nx + 1] * u) * v
  }
  const both = (key: keyof typeof night) => ({ value: [night[key], day[key]] as Color[] })
  const uniforms = {
    uRect: { value: new Vector4(0, 0, 1600, 1000) },
    uView: { value: new Vector2(1600, 1000) },
    uSunAt: { value: new Vector2(...(scene.sun.screen as [number, number])) },
    uDay: { value: 0 },
    uFront: { value: 1 },
    uEye: { value: new Vector3(0, scene.eye, 0) },
    uSurface: { value: texture(surface, nx, nd) },
    uGrain: { value: grainTexture(512) },
    uTexel: { value: new Vector2(1 / nx, 1 / nd) },
    uEdge: { value: new Vector2(0.12, 0.28) },
    uChips: { value: chipTexture(1024) },
    uChip: { value: new Vector3(1, 0.32, 0.2) },
    uHard: { value: new Vector2(0.27, 0.47) },
    uLight: { value: new Vector3(...(scene.keyLight as [number, number, number])).normalize() },
    shadowLow: both('shadowLow'),
    shadowHigh: both('shadowHigh'),
    litLow: both('litLow'),
    litHigh: both('litHigh'),
    haze: both('haze'),
    snowShade: both('snowShade'),
    snowLit: both('snowLit'),
  }
  const rock = new Mesh(fan(heightAt, columns, rows), new ShaderMaterial({ vertexShader: rockVertex, fragmentShader: rockFragment, uniforms }))
  rock.frustumCulled = false

  return {
    root: rock,
    set(rect: DesignRect, width: number, height: number, eye: [number, number, number], paint: Paint) {
      uniforms.uRect.value.set(rect.x, rect.y, rect.width, rect.height)
      uniforms.uView.value.set(width, height)
      uniforms.uEye.value.set(...eye)
      uniforms.uDay.value = paint.day
      uniforms.uFront.value = paint.front
      uniforms.uSunAt.value.set(...paint.sunAt)
    },
  }
}

/** Mesh rows and columns follow the view, so detail lands where it is seen. */
function fan(heightAt: (x: number, d: number) => number, columns: number, rows: number) {
  const near = 1.1
  const far = 16.4
  const spread = 0.7
  const position = new Float32Array(columns * rows * 3)
  const place = new Float32Array(columns * rows * 2)
  for (let r = 0; r < rows; r++) {
    const d = near * Math.pow(far / near, r / (rows - 1))
    for (let c = 0; c < columns; c++) {
      const k = r * columns + c
      const x = Math.min(x1 - 0.02, Math.max(x0 + 0.02, (c / (columns - 1) - 0.5) * 2 * spread * d))
      position.set([x, heightAt(x, d), -d], k * 3)
      place.set([(x - x0) / (x1 - x0), (d - d0) / (d1 - d0)], k * 2)
    }
  }
  const index = new Uint32Array((columns - 1) * (rows - 1) * 6)
  let q = 0
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c < columns - 1; c++) {
      const a = r * columns + c
      const b = a + columns
      index.set([a, a + 1, b, b, a + 1, b + 1], q)
      q += 6
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position, 3))
  g.setAttribute('place', new BufferAttribute(place, 2))
  g.setIndex(new BufferAttribute(index, 1))
  return g
}

function texture(bytes: Uint8Array, width: number, height: number, format: typeof RGBAFormat | typeof RedFormat = RGBAFormat, tile = false) {
  const map = new DataTexture(bytes, width, height, format, UnsignedByteType)
  if (tile) map.wrapS = map.wrapT = RepeatWrapping
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}

/** A small tiling noise texture: slope in red and green, height in blue. */
function grainTexture(size: number) {
  const { noise } = makeNoise(5)
  const base = new Float32Array(size * size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let sum = 0
      let amp = 1
      for (const cells of [6, 12, 24, 48, 96]) {
        const n = noise((x / size) * cells, (y / size) * cells + cells * 0.37, cells)
        // Creased, because rock breaks along edges and does not ripple.
        sum += amp * (cells < 40 ? 1 - 2 * Math.abs(n) : n)
        amp *= 0.56
      }
      base[y * size + x] = sum
    }
  let low = Infinity
  let high = -Infinity
  for (const v of base) {
    if (v < low) low = v
    if (v > high) high = v
  }
  const bytes = new Uint8Array(size * size * 4)
  const at = (x: number, y: number) => base[((y + size) % size) * size + ((x + size) % size)]
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const k = (y * size + x) * 4
      bytes[k] = Math.max(0, Math.min(255, 128 + (at(x - 1, y) - at(x + 1, y)) * 150))
      bytes[k + 1] = Math.max(0, Math.min(255, 128 + (at(x, y + 1) - at(x, y - 1)) * 150))
      bytes[k + 2] = ((base[y * size + x] - low) / (high - low)) * 255
      bytes[k + 3] = 255
    }
  return texture(bytes, size, size, RGBAFormat, true)
}

/** A tiling sheet of flat chips: the tilt of each face, the crack around it and its tone. */
function chipTexture(size: number) {
  const random = rng(71)
  const bytes = new Uint8Array(size * size * 4)
  const cells = 26
  const seeds = Array.from({ length: cells * cells }, (_, i) => ({
    x: ((i % cells) + 0.1 + random() * 0.8) / cells,
    y: (Math.floor(i / cells) + 0.1 + random() * 0.8) / cells,
    tilt: [random() * 2 - 1, random() * 2 - 1],
    tone: random(),
  }))
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [u, v] = [(x + 0.5) / size, (y + 0.5) / size]
      const [cx, cy] = [Math.floor(u * cells), Math.floor(v * cells)]
      let first = 9
      let second = 9
      let own = seeds[0]
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) {
          const s = seeds[((cy + j + cells) % cells) * cells + ((cx + i + cells) % cells)]
          const dx = Math.abs(u - s.x)
          const dy = Math.abs(v - s.y)
          const d = Math.hypot(Math.min(dx, 1 - dx), Math.min(dy, 1 - dy))
          if (d < first) {
            second = first
            first = d
            own = s
          } else if (d < second) second = d
        }
      const crack = Math.max(0, 1 - ((second - first) * cells) / 0.09)
      const k = (y * size + x) * 4
      bytes[k] = 128 + own.tilt[0] * 127
      bytes[k + 1] = 128 + own.tilt[1] * 127
      bytes[k + 2] = crack * 255
      bytes[k + 3] = own.tone * 255
    }
  return texture(bytes, size, size, RGBAFormat, true)
}
