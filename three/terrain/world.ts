import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DataTexture,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  MaxEquation,
  Mesh,
  OneFactor,
  Points,
  RedFormat,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
} from 'three'
import type { DesignRect } from './frame.ts'
import { makeNoise, rng } from './noise.ts'
import { day, night } from './palette.ts'
import scene from './scene.json' with { type: 'json' }
import * as glsl from './shaders.ts'

export type TerrainData = {
  nx: number
  nd: number
  height: Float32Array
  surface: Uint8Array
  glow: Uint8Array
  trail: [number, number, number][]
}

export type Detail = { columns: number; rows: number; points: number; wireStep: number }

/** Everything the intro, the scroll scenes and the switch animate. */
export type WorldState = {
  day: number
  sun: number
  points: number
  settle: number
  pointEnd: number
  wire: number
  wireEnd: number
  fill: number
  solid: number
  trail: number
  /** How wide the hand-overs from points to lines to rock are. 1 on a wide screen. */
  spread: number
  /** Height of the cloud sea in the summit view. 0 for none. */
  mist: number
  sunAt: [number, number]
}

const { x0, x1, d0, d1 } = scene.domain
const GRID = 0.165

const sunAt = scene.sun.screen as [number, number]
const base = { sun: 1, settle: 0, mist: 0, sunAt }

export const states = {
  /** Professional home: data points on the left become mesh, then rock at sunrise. */
  night: { ...base, day: 0, points: 1, pointEnd: 0.3, wire: 0.25, wireEnd: 0.54, fill: 0.3, solid: 0.47, trail: 1, spread: 1 },
  nightTablet: { ...base, day: 0, points: 1, pointEnd: 0.47, wire: 0.44, wireEnd: 0.61, fill: 0.46, solid: 0.55, trail: 1, spread: 0.62 },
  nightPhone: { ...base, day: 0, points: 1, pointEnd: 0.6, wire: 0.585, wireEnd: 0.68, fill: 0.59, solid: 0.625, trail: 1, spread: 0.36 },
  /** Personal home: the same mountain in daylight. */
  day: { ...base, day: 1, points: 0, settle: 1, pointEnd: -1, wire: 2, wireEnd: 3, fill: -1, solid: -1, trail: 0, spread: 1 },
  /** Contact: above the clouds, next to the highest peak. */
  summit: { ...base, day: 0, points: 0, settle: 1, pointEnd: -1, wire: 2, wireEnd: 3, fill: -1, solid: -1, trail: 1, spread: 1, mist: 0.95, sunAt: [1010, 520] as [number, number] },
} satisfies Record<string, WorldState>

export function createWorld(data: TerrainData, detail: Detail) {
  const { nx, nd, height: h } = data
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

  const texture = (bytes: Uint8Array, w: number, t: number, format: typeof RGBAFormat | typeof RedFormat) => {
    const map = new DataTexture(bytes, w, t, format, UnsignedByteType)
    map.minFilter = LinearMipmapLinearFilter
    map.magFilter = LinearFilter
    map.generateMipmaps = true
    map.anisotropy = 8
    map.needsUpdate = true
    return map
  }

  const both = (key: keyof typeof night) => ({ value: [night[key], day[key]] as Color[] })
  const shared = {
    uRect: { value: new Vector4(0, 0, 1600, 1000) },
    uView: { value: new Vector2(1600, 1000) },
    uPixel: { value: 1 },
    uSunAt: { value: new Vector2(scene.sun.screen[0], scene.sun.screen[1]) },
    uDay: { value: 0 },
    uSun: { value: 1 },
    uTrail: { value: 1 },
    uMist: { value: 0 },
    uHorizon: { value: scene.frame.cy },
    uEye: { value: new Vector3(0, scene.eye, 0) },
  }

  const root = new Group()

  const sky = new Mesh(
    new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)),
    new ShaderMaterial({ vertexShader: glsl.skyVertex, fragmentShader: glsl.skyFragment, uniforms: shared, depthWrite: false, depthTest: false }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -10
  root.add(sky)

  const rock = {
    uSurface: { value: texture(data.surface, nx, nd, RGBAFormat) },
    uGlowMap: { value: texture(data.glow, nx, nd, RedFormat) },
    uGrain: { value: grainTexture(512) },
    uTexel: { value: new Vector2(1 / nx, 1 / nd) },
    uEdge: { value: new Vector2(0.12, 0.28) },
    uChips: { value: chipTexture(1024) },
    uChip: { value: new Vector3(1, 0.32, 0.2) },
    uHard: { value: new Vector2(0.27, 0.47) },
    uLight: { value: new Vector3(...(scene.keyLight as [number, number, number])).normalize() },
    uSolid: { value: 0.5 },
    uSolidWidth: { value: 0.17 },
    uSpread: { value: 1 },
    uFill: { value: 0.3 },
    uFillWidth: { value: 0.09 },
    uSpacing: { value: GRID },
    shadowLow: both('shadowLow'),
    shadowHigh: both('shadowHigh'),
    litLow: both('litLow'),
    litHigh: both('litHigh'),
    haze: both('haze'),
    snowShade: both('snowShade'),
    snowLit: both('snowLit'),
    wireFill: both('wireFill'),
  }
  const mountain = new Mesh(
    fanGeometry(heightAt, detail.columns, detail.rows),
    new ShaderMaterial({ vertexShader: glsl.rockVertex, fragmentShader: glsl.rockFragment, uniforms: { ...shared, ...rock }, transparent: true }),
  )
  mountain.frustumCulled = false
  root.add(mountain)

  const wire = {
    uWire: { value: 0.25 },
    uWireWidth: { value: 0.1 },
    uWireEnd: { value: 0.56 },
    uWireEndWidth: { value: 0.12 },
    uWidth: { value: 1 },
    uSoft: { value: 0 },
    uNear: { value: 0.5 },
    uLift: { value: 0.004 },
    uLoose: { value: 0.415 },
    uLooseWidth: { value: 0.15 },
    uColor: { value: new Color(0.80, 0.78, 0.76) },
    uAlpha: { value: 1 },
  }
  const mesh = new Mesh(
    wireGeometry(heightAt, detail.wireStep),
    new ShaderMaterial({ vertexShader: glsl.lineVertex, fragmentShader: glsl.wireFragment, uniforms: { ...shared, ...wire }, transparent: true, depthWrite: false }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  root.add(mesh)

  const dots = {
    uPoints: { value: 1 },
    uSettle: { value: 0 },
    uPointEnd: { value: 0.3 },
    uPointEndWidth: { value: 0.14 },
    uPale: { value: new Color(0.80, 0.79, 0.78) },
    uEmber: { value: new Color(1.0, 0.478, 0.2) },
  }
  const cloud = new Points(
    pointGeometry(heightAt, detail.points),
    new ShaderMaterial({ vertexShader: glsl.pointVertex, fragmentShader: glsl.pointFragment, uniforms: { ...shared, ...dots }, transparent: true, depthWrite: false }),
  )
  cloud.frustumCulled = false
  cloud.renderOrder = 3
  root.add(cloud)

  const path = {
    ...shared,
    uWidth: { value: 1.7 },
    uSoft: { value: 0.6 },
    uNear: { value: 1.6 },
    uLift: { value: 0.014 },
    uCore: { value: new Color(1.0, 0.851, 0.702) },
    uHalo: { value: new Color(0.8, 0.392, 0.153) },
  }
  const glow = new Points(
    glowGeometry(data.trail),
    new ShaderMaterial({
      vertexShader: glsl.glowVertex,
      fragmentShader: glsl.glowFragment,
      uniforms: { ...path, uSoft: { value: 13 } },
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendEquation: MaxEquation,
      blendSrc: OneFactor,
      blendDst: OneFactor,
    }),
  )
  const line = new Mesh(
    trailGeometry(data.trail),
    new ShaderMaterial({ vertexShader: glsl.trailVertex, fragmentShader: glsl.trailFragment, uniforms: path, transparent: true, depthWrite: false, side: DoubleSide }),
  )
  const trail = [glow, line]
  trail.forEach((part, i) => {
    part.frustumCulled = false
    part.renderOrder = 4 + i
    root.add(part)
  })

  return {
    root,
    heightAt,
    setView(rect: DesignRect, width: number, height: number) {
      shared.uRect.value.set(rect.x, rect.y, rect.width, rect.height)
      shared.uView.value.set(width, height)
      shared.uPixel.value = width / rect.width
    },
    /** Where the viewer stands: right, up, into the scene. */
    setEye(x: number, y: number, d: number) {
      shared.uEye.value.set(x, y, d)
    },
    setState(s: WorldState) {
      shared.uDay.value = s.day
      shared.uSun.value = s.sun
      shared.uTrail.value = s.trail
      rock.uFill.value = s.fill
      rock.uSolid.value = s.solid
      wire.uWire.value = s.wire
      wire.uWireEnd.value = s.wireEnd
      dots.uPoints.value = s.points
      dots.uSettle.value = s.settle
      dots.uPointEnd.value = s.pointEnd
      dots.uPointEndWidth.value = 0.14 * s.spread
      rock.uSpread.value = s.spread
      rock.uFillWidth.value = 0.12 * s.spread
      rock.uSolidWidth.value = 0.17 * s.spread
      wire.uWireWidth.value = 0.1 * s.spread
      wire.uWireEndWidth.value = 0.12 * s.spread
      wire.uLoose.value = s.wire + 0.165 * s.spread
      wire.uLooseWidth.value = 0.15 * s.spread
      shared.uMist.value = s.mist
      shared.uSunAt.value.set(...s.sunAt)
      mesh.visible = s.wire < 1
      cloud.visible = s.points > 0
      for (const part of trail) part.visible = s.trail > 0
    },
    uniforms: { ...shared, ...rock, ...wire, ...dots },
    dispose() {
      root.traverse((o) => {
        if (o instanceof Mesh || o instanceof Points) {
          o.geometry.dispose()
          ;(o.material as ShaderMaterial).dispose()
        }
      })
      rock.uSurface.value.dispose()
      rock.uGlowMap.value.dispose()
      rock.uGrain.value.dispose()
    },
  }
}

export type World = ReturnType<typeof createWorld>
type Height = (x: number, d: number) => number

/** Mesh rows and columns follow the view, so detail lands where it is seen. */
function fanGeometry(heightAt: Height, columns: number, rows: number) {
  const near = 1.1
  const far = 16.4
  const spread = 0.62
  const n = columns * rows
  const position = new Float32Array(n * 3)
  const place = new Float32Array(n * 2)
  for (let r = 0; r < rows; r++) {
    const d = near * Math.pow(far / near, r / (rows - 1))
    for (let c = 0; c < columns; c++) {
      const k = r * columns + c
      const x = Math.min(x1 - 0.02, Math.max(x0 + 0.02, (c / (columns - 1) - 0.5) * 2 * spread * d))
      position[k * 3] = x
      position[k * 3 + 1] = heightAt(x, d)
      position[k * 3 + 2] = -d
      place[k * 2] = (x - x0) / (x1 - x0)
      place[k * 2 + 1] = (d - d0) / (d1 - d0)
    }
  }
  const index = new Uint32Array((columns - 1) * (rows - 1) * 6)
  let q = 0
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c < columns - 1; c++) {
      const a = r * columns + c
      const b = a + columns
      index[q++] = a
      index[q++] = a + 1
      index[q++] = b
      index[q++] = b
      index[q++] = a + 1
      index[q++] = b + 1
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position, 3))
  g.setAttribute('place', new BufferAttribute(place, 2))
  g.setIndex(new BufferAttribute(index, 1))
  return g
}

function stripGeometry(from: number[], to: number[], look: number[]) {
  const g = new InstancedBufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3))
  g.setIndex([0, 1, 2, 2, 1, 3])
  g.setAttribute('from', new InstancedBufferAttribute(new Float32Array(from), 3))
  g.setAttribute('to', new InstancedBufferAttribute(new Float32Array(to), 3))
  g.setAttribute('look', new InstancedBufferAttribute(new Float32Array(look), 2))
  g.instanceCount = from.length / 3
  return g
}

/** The mesh of the loss landscape. */
function wireGeometry(heightAt: Height, step: number) {
  const { noise } = makeNoise(17)
  const random = rng(23)
  const from: number[] = []
  const to: number[] = []
  const look: number[] = []
  const across = (x: number, d: number) => 0.5 + (x / d) * (scene.frame.focal / scene.frame.width)

  const run = (points: [number, number][], line: number, strength: number) => {
    const seed = random()
    let last: [number, number, number] | null = null
    points.forEach(([x, d], i) => {
      const a = across(x, d)
      if (a < 0.12 || a > 1) {
        last = null
        return
      }
      const p: [number, number, number] = [x, heightAt(x, d), -d]
      if (last) {
        // Uneven brightness along each line, like light catching thread.
        const glint = 0.62 + 0.5 * noise(i * step * 2.3 + seed * 40, line * 1.7) + (noise(i * step * 9 + seed * 90, line) > 0.42 ? 0.45 : 0)
        from.push(...last)
        to.push(...p)
        look.push(Math.min(1, Math.max(0.08, strength * glint)), line)
      }
      last = p
    })
  }

  for (let x = x0; x <= x1; x += GRID) {
    const points: [number, number][] = []
    for (let d = 1.4; d <= 13.6; d += step * Math.max(0.35, d * 0.14)) points.push([x, d])
    run(points, x / GRID, 0.72)
  }
  for (let d = 1.65; d <= 13.2; d += GRID) {
    const points: [number, number][] = []
    for (let x = -0.6 * d; x <= 0.6 * d; x += step * Math.max(0.35, d * 0.14)) points.push([x, d])
    run(points, d / GRID + 200, 0.32)
  }
  return stripGeometry(from, to, look)
}

/** The scattered data the mountain is made from. */
function pointGeometry(heightAt: Height, count: number) {
  const random = rng(41)
  const gauss = () => {
    const u = Math.max(1e-6, random())
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(random() * Math.PI * 2)
  }
  const home = new Float32Array(count * 3)
  const position = new Float32Array(count * 3)
  const look = new Float32Array(count * 4)
  for (let k = 0; k < count; k++) {
    const d = Math.sqrt(2.4 ** 2 + random() * (13 ** 2 - 2.4 ** 2))
    const x = (random() - 0.5) * 2 * 0.62 * d
    const gx = Math.round(x / GRID) * GRID
    const gd = Math.round(d / GRID) * GRID
    home.set([gx, heightAt(gx, gd), -gd], k * 3)
    const wide = random() < 0.12 ? 2.1 : 1
    const y = heightAt(x, d)
    position.set([x + gauss() * 0.16 * wide, y + (gauss() * 0.36 + 0.1) * wide * Math.min(1, d / 8), -(d + gauss() * 0.2 * wide)], k * 3)
    const big = random()
    const size = big < 0.8 ? 1.15 + random() * 0.75 : big < 0.97 ? 1.9 + random() * 1.1 : 3 + random() * 1.4
    const ember = random() < 0.065 ? 1 : 0
    look.set([size, (0.28 + random() * 0.62) * (ember ? 1.1 : 1), ember, random()], k * 4)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position, 3))
  g.setAttribute('home', new BufferAttribute(home, 3))
  g.setAttribute('look', new BufferAttribute(look, 4))
  return g
}

function trailGeometry(points: [number, number, number][]) {
  const n = points.length
  const lengths = [0]
  for (let i = 1; i < n; i++) {
    const [a, b] = [points[i - 1], points[i]]
    lengths.push(lengths[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))
  }
  const total = lengths[n - 1] || 1
  const fade = (i: number) => Math.min(1, i / 3, (n - 1 - i) / 3)
  const position: number[] = []
  const before: number[] = []
  const after: number[] = []
  const look: number[] = []
  const index: number[] = []
  const put = (list: number[], i: number) => {
    const p = points[Math.min(n - 1, Math.max(0, i))]
    list.push(p[0], p[1], -p[2])
  }
  for (let i = 0; i < n; i++) {
    for (const side of [-1, 1]) {
      put(position, i)
      put(before, i - 2)
      put(after, i + 2)
      look.push(side, lengths[i] / total, fade(i))
    }
    if (i < n - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  g.setAttribute('before', new BufferAttribute(new Float32Array(before), 3))
  g.setAttribute('after', new BufferAttribute(new Float32Array(after), 3))
  g.setAttribute('look', new BufferAttribute(new Float32Array(look), 3))
  g.setIndex(index)
  return g
}

function glowGeometry(points: [number, number, number][]) {
  const steps = 5
  const position: number[] = []
  const look: number[] = []
  const last = points.length - 1
  for (let i = 0; i < last; i++)
    for (let s = 0; s < steps; s++) {
      const t = s / steps
      const [a, b] = [points[i], points[i + 1]]
      position.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, -(a[2] + (b[2] - a[2]) * t))
      look.push((i + t) / last, Math.min(1, (i + t) / 4, (last - i - t) / 4))
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  g.setAttribute('look', new BufferAttribute(new Float32Array(look), 2))
  return g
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
  const map = new DataTexture(bytes, size, size, RGBAFormat, UnsignedByteType)
  map.wrapS = RepeatWrapping
  map.wrapT = RepeatWrapping
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return map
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
  const map = new DataTexture(bytes, size, size, RGBAFormat, UnsignedByteType)
  map.wrapS = RepeatWrapping
  map.wrapT = RepeatWrapping
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}
