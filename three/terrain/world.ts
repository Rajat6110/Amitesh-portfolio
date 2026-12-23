import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DataTexture,
  DataUtils,
  DoubleSide,
  Group,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  MaxEquation,
  Mesh,
  NoColorSpace,
  OneFactor,
  Points,
  RedFormat,
  RGFormat,
  ShaderMaterial,
  Texture,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
} from 'three'
import { poses, type DesignRect, type Pose, type View } from './frame.ts'
import { GRID, trailAt } from './geometry.ts'
import type { Model } from './model.ts'
import type { Skyline } from './pack.ts'
import scene from './scene.json' with { type: 'json' }
import * as glsl from './shaders.ts'
import type { WorldState } from './states.ts'

export type Painting = 'night' | 'day' | 'summit'

/** The live mountain. Everything that moves is a number handed to the shaders. */
export function createWorld(model: Model) {
  const shared = {
    uRect: { value: new Vector4(0, 0, 1600, 1000) },
    uView: { value: new Vector2(1600, 1000) },
    uPixel: { value: 1 },
    uDensity: { value: 1 },
    uSunAt: { value: new Vector2(...(scene.sun.screen as [number, number])) },
    uEye: { value: new Vector3(0, scene.eye, 0) },
    uDay: { value: 0 },
    uPointer: { value: new Vector4(0, 0, 0, 0.3) },
    uSpread: { value: 1 },
    uSun: { value: 1 },
    uNoon: { value: 1 },
    uTrail: { value: 1 },
    uPulse: { value: -1 },
    uMist: { value: 0 },
  }
  const own = {
    uDrift: { value: 0 },
    uHorizon: { value: scene.frame.cy },
    uFill: { value: 0 },
    uSolid: { value: 0 },
    uWire: { value: 0 },
    uWireEnd: { value: 0 },
    uLoose: { value: 0 },
    uLooseWidth: { value: 0 },
    uSpark: { value: 0 },
    uPoints: { value: 1 },
    uPointSize: { value: 1 },
    uPointEnd: { value: 0 },
    uSettle: { value: 0 },
    uStream: { value: 1 },
    uHead: { value: 0 },
    uHeadAt: { value: new Vector3() },
  }
  const { glow } = model
  const nothing = new DataTexture(new Uint8Array([20, 20, 22, 255]), 1, 1)
  nothing.needsUpdate = true
  const rock = {
    uRock: { value: nothing as Texture },
    uRockAt: { value: new Vector4(0, 0, 1, 1) },
    uSkyline: { value: nothing as Texture },
    uSkylineAt: { value: new Vector4() },
    uGlow: { value: glowTexture(glow) },
    uGlowAt: { value: new Vector4(glow.x0, glow.d0, glow.columns * glow.cell, glow.rows * glow.cell) },
    uPainter: { value: new Vector4() },
    uBack: { value: 0.07 },
    uSpacing: { value: GRID },
  }
  const uniforms = { ...shared, ...own, ...rock }
  const root = new Group()
  /** Drawn in this order, from the back to the front. */
  const add = <T extends Mesh | Points>(part: T, order: number) => {
    part.frustumCulled = false
    part.renderOrder = order
    root.add(part)
    return part
  }
  const material = (vertexShader: string, fragmentShader: string, options: ConstructorParameters<typeof ShaderMaterial>[0] = {}) =>
    new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, ...options })
  /** Overlapping lights take the brightest value, so a string of them reads as one line. */
  const light = { blending: CustomBlending, blendEquation: MaxEquation, blendSrc: OneFactor, blendDst: OneFactor } as const

  const screen = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  add(new Mesh(screen, material(glsl.skyVertex, glsl.skyFragment, { transparent: false, depthTest: false })), -10)

  const ground = new BufferGeometry().setAttribute('position', new BufferAttribute(model.mesh.position, 3))
  ground.setIndex(new BufferAttribute(model.mesh.index, 1))
  // Both sides, because a raised camera looks past the trimmed crests at the slopes behind them.
  add(new Mesh(ground, material(glsl.rockVertex, glsl.rockFragment, { depthWrite: true, side: DoubleSide })), 0)

  const strip = new InstancedBufferGeometry()
  strip.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3))
  strip.setIndex([0, 1, 2, 2, 1, 3])
  strip.setAttribute('from', new InstancedBufferAttribute(model.wire.from, 3))
  strip.setAttribute('to', new InstancedBufferAttribute(model.wire.to, 3))
  strip.setAttribute('look', new InstancedBufferAttribute(model.wire.look, 2))
  strip.instanceCount = model.wire.from.length / 3
  const wire = add(new Mesh(strip, material(glsl.lineVertex, glsl.wireFragment)), 2)

  const cloud = new BufferGeometry().setAttribute('position', new BufferAttribute(model.cloud.position, 3))
  cloud.setAttribute('home', new BufferAttribute(model.cloud.home, 3))
  cloud.setAttribute('look', new BufferAttribute(model.cloud.look, 4))
  cloud.setAttribute('start', new BufferAttribute(model.cloud.start, 4))
  const points = add(new Points(cloud, material(glsl.pointVertex, glsl.pointFragment)), 3)

  const string = new BufferGeometry().setAttribute('position', new BufferAttribute(model.lights.position, 3))
  string.setAttribute('look', new BufferAttribute(model.lights.look, 2))
  const halo = add(new Points(string, material(glsl.glowVertex, glsl.glowFragment, light)), 4)

  const ribbon = new BufferGeometry().setAttribute('position', new BufferAttribute(model.line.position, 3))
  ribbon.setAttribute('before', new BufferAttribute(model.line.before, 3))
  ribbon.setAttribute('after', new BufferAttribute(model.line.after, 3))
  ribbon.setAttribute('look', new BufferAttribute(model.line.look, 3))
  ribbon.setIndex(new BufferAttribute(model.line.index, 1))
  const line = add(new Mesh(ribbon, material(glsl.trailVertex, glsl.trailFragment, { side: DoubleSide })), 5)

  const spot = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(3), 3))
  const head = add(new Points(spot, material(glsl.headVertex, glsl.headFragment, light)), 6)

  const skylines = new Map(Object.entries(model.skylines).map(([name, profile]) => [name, skylineTexture(profile)]))
  const paintings = new Map<Painting, { map: Texture; part: DesignRect }>()

  return {
    root,
    uniforms,
    /** Hands over a finished painting of the rock and the part of the design it covers. */
    paint(name: Painting, map: Texture, { x, y, width, height }: DesignRect) {
      map.colorSpace = NoColorSpace
      map.generateMipmaps = true
      map.minFilter = LinearMipmapLinearFilter
      map.magFilter = LinearFilter
      map.flipY = false
      map.needsUpdate = true
      paintings.get(name)?.map.dispose()
      paintings.set(name, { map, part: { x, y, width, height } })
    },
    /** The part of the design on screen, and the size of the canvas in device pixels. */
    setScreen(rect: DesignRect, width: number, height: number, density: number) {
      shared.uRect.value.set(rect.x, rect.y, rect.width, rect.height)
      shared.uView.value.set(width, height)
      shared.uPixel.value = width / rect.width
      shared.uDensity.value = density
    },
    /** Which scene is shown, which painting its rock wears, and where the viewer stands. */
    setView(view: View, name: Painting, { eye }: Pose) {
      const [sunX, sunY] = view === 'summit' ? scene.summit.sun : scene.sun.screen
      shared.uSunAt.value.set(sunX!, sunY!)
      shared.uEye.value.set(...eye)
      rock.uPainter.value.set(...poses[view].eye, poses[view].turn)
      const painting = paintings.get(name)
      rock.uRock.value = painting?.map ?? nothing
      if (painting) rock.uRockAt.value.set(painting.part.x, painting.part.y, painting.part.width, painting.part.height)
      const skyline = skylines.get(view)!
      rock.uSkyline.value = skyline.map
      rock.uSkylineAt.value.set(...skyline.at)
    },
    setState(s: WorldState) {
      const { spread } = s
      shared.uDay.value = s.day
      shared.uSun.value = s.sun
      shared.uNoon.value = s.noon
      shared.uTrail.value = s.trail
      shared.uPulse.value = s.pulse
      shared.uMist.value = s.mist
      shared.uSpread.value = spread
      own.uFill.value = s.fill
      own.uSolid.value = s.solid
      own.uWire.value = s.wire
      own.uWireEnd.value = s.wireEnd
      own.uLoose.value = s.wire + 0.165 * spread
      own.uLooseWidth.value = 0.15 * spread
      own.uSpark.value = s.spark
      own.uPoints.value = s.points
      own.uPointSize.value = s.pointSize
      own.uPointEnd.value = s.pointEnd
      own.uSettle.value = s.settle
      own.uStream.value = s.stream
      own.uHead.value = s.head
      if (s.head > 0) own.uHeadAt.value.set(...trailAt(model.trail, s.pulse < 0 ? s.trail : s.pulse))
      const dark = s.day < 0.5
      wire.visible = dark && s.wire < 1.1
      points.visible = dark && s.points > 0
      halo.visible = line.visible = dark && s.trail > 0
      head.visible = dark && s.head > 0
    },
    dispose() {
      root.traverse((part) => {
        if (part instanceof Mesh || part instanceof Points) {
          part.geometry.dispose()
          ;(part.material as ShaderMaterial).dispose()
        }
      })
      for (const { map } of [...skylines.values(), ...paintings.values(), { map: nothing }, { map: rock.uGlow.value }]) map.dispose()
    },
  }
}

export type World = ReturnType<typeof createWorld>

function smooth<T extends Texture>(map: T) {
  map.minFilter = LinearFilter
  map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}

function glowTexture({ light, progress, columns, rows }: Model['glow']) {
  const bytes = new Uint8Array(columns * rows * 2)
  light.forEach((v, i) => bytes.set([v, progress[i]!], i * 2))
  return smooth(new DataTexture(bytes, columns, rows, RGFormat, UnsignedByteType))
}

/** The line between rock and sky, as one row of numbers around their middle value. */
function skylineTexture({ from, step, y }: Skyline) {
  const low = Math.min(...y)
  const high = Math.max(...y)
  const [middle, range] = [(low + high) / 2, (high - low) / 2]
  const values = Uint16Array.from(y, (v) => DataUtils.toHalfFloat((v - middle) / range))
  const map = smooth(new DataTexture(values, y.length, 1, RedFormat, HalfFloatType))
  return { map, at: [from - step / 2, y.length * step, middle, range] as const }
}
