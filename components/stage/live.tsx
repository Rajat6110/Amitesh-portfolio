import { createRoot, useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { PerspectiveCamera, setConsoleFunction, Texture, WebGLRenderer } from 'three'
import { cutFor, frameCamera } from '@/three/terrain/frame'
import { afterIntro } from '@/lib/quiet'
import { beats } from '@/motion/intro'
import { files, type Detail } from '@/three/terrain/model'
import { createWorld, type Painting, type World } from '@/three/terrain/world'
import { earlyPainting } from './early'
import { look, type Look } from './look'
import { createPace } from './pace'
import { density, loadPainting, paintingFor, viewOf, type Print } from './paintings'
import { now, stage, type Live } from './stage'
import { loadTerrain } from './terrain'

type Options = {
  canvas: HTMLCanvasElement
  context: WebGL2RenderingContext
  width: number
  height: number
  signal: AbortSignal
  /** Keeps going on a computer that is too slow for it. Only tests ask for this. */
  patient: boolean
  /** The still pictures should come back. */
  fail: () => void
}

/** The most the graphics card has to draw in every frame of the intro. */
const introPixels = 6_500_000

// React Three Fiber uses an older part of three.js, which would print a note about that on every visit.
setConsoleFunction((type, message, ...rest) => message.includes('THREE.Clock') || console[type](message, ...rest))

/** Builds the live mountain. It resolves when the first frame has been drawn. */
export async function raise({ canvas, context, width, height, signal, patient, fail }: Options) {
  let size = { width, height }
  const detail: Detail = cutFor('home', width, height) === 'phone' ? 'phone' : 'large'
  const pixels = () => density(size.width, size.height, window.devicePixelRatio)

  const first: Painting = now.mode === 'personal' ? 'day' : 'night'
  const order = [first, ...(['night', 'day', 'summit'] as const).filter((name) => name !== first)]
  // The intro shows no rock before sunrise, so it can begin without the painting.
  const opening = Boolean(document.documentElement.dataset.intro)
  const painting = fetchPainting(first)
  painting.catch(() => {})
  const model = await loadTerrain(files[detail], signal)
  if (!opening) await painting
  signal.throwIfAborted()

  const world = createWorld(model)
  const camera = Object.assign(new PerspectiveCamera(), { manual: true })
  const pace = createPace()
  /** The paintings the graphics card holds, and whether each one fits the shape of the screen. */
  const held = new Map<Painting, Print>()
  const fitting = (name: Painting) => held.get(name)?.cut === cutFor(viewOf(name), size.width, size.height)
  let wake = () => {}
  let draw = (_seconds = 0) => false
  /** For how many seconds the sunrise has been waiting for its painting. */
  let late = 0

  const root = createRoot(canvas)
  signal.addEventListener('abort', () => {
    root.unmount()
    world.dispose()
  })
  await root.configure({
    gl: (defaults) => new WebGLRenderer({ ...defaults, canvas, context, antialias: false }),
    size: { ...size, top: 0, left: 0 },
    dpr: pixels(),
    frameloop: 'demand',
    camera,
    linear: true,
    flat: true,
  })
  signal.throwIfAborted()

  const ready = new Promise<WebGLRenderer>((done) => {
    root.render(
      <Mountain
        world={world}
        onStart={(gl, invalidate) => {
          wake = invalidate
          draw = (seconds = 0) => {
            const { act } = now
            // Behind the first data points nobody sees the mountain, and the intro would have to wait for that frame.
            if (!act && document.documentElement.dataset.intro) return false
            const dark = act?.name === 'intro' && !fitting(first)
            if (act?.name === 'intro') act.until = dark ? beats.sunrise : undefined
            const next = look(size.width, size.height, seconds)
            if (next?.moving) invalidate()
            // Without its painting, this view is still shown by the still picture.
            const shown = next !== null && (dark || fitting(next.painting))
            canvas.style.visibility = shown ? '' : 'hidden'
            if (!shown) return false
            // While things move, slow devices draw fewer pixels. The last frame is always a sharp one.
            const full = act?.name === 'intro' ? Math.min(pixels(), Math.sqrt(introPixels / (size.width * size.height))) : pixels()
            const ratio = full * (next.moving ? pace.scale : 1)
            if (Math.abs(gl.getPixelRatio() - ratio) > 0.01) gl.setPixelRatio(ratio)
            show(world, camera, next, size, ratio)
            gl.render(world.root.parent!, camera)
            return shown
          }
          done(gl)
        }}
        onFrame={(seconds) => {
          if (stage.status === 'live') pace.frame(seconds)
          late = now.act?.until !== undefined && now.act.t >= now.act.until ? late + seconds : 0
          if (late > 4 || (pace.tooSlow && !patient)) fail()
          else draw(seconds)
        }}
      />,
    )
  })
  const gl = await ready
  if (!opening) hold(first, await painting)
  // Shaders are prepared in the background, so the first frame does not stop the page.
  await gl.compileAsync(world.root, camera)
  // Too late for the intro: it has begun without this scene, and must not stutter now.
  if (document.documentElement.dataset.intro && document.documentElement.dataset.intro !== 'dots') await afterIntro()
  signal.throwIfAborted()

  const scene: Live = {
    wake,
    trail: model.trail,
    copy() {
      if (!draw()) return null
      const copy = document.createElement('canvas')
      copy.width = canvas.width
      copy.height = canvas.height
      copy.getContext('2d')!.drawImage(canvas, 0, 0)
      return copy
    },
  }
  draw()
  stage.set('live', scene)
  tell()
  if (opening) painting.then((picture) => signal.aborted || (hold(first, picture), draw(), tell(), scene.wake())).catch(fail)
  void rest()

  async function fetchPainting(name: Painting) {
    const print = paintingFor(name, size.width, size.height, pixels())
    // A scroll bar can make the page narrower than the head thought. A painting that is nearly the same size will do.
    const early = earlyPainting(`/rock/${name}-${print.cut}-`)
    if (early) Object.assign(print, { src: early, size: Number(early.match(/(\d+)\.avif$/)![1]) })
    return { print, bitmap: await loadPainting(print.src, signal) }
  }

  function hold(name: Painting, { bitmap, print }: Awaited<ReturnType<typeof fetchPainting>>) {
    const map = new Texture(bitmap)
    world.paint(name, map, print.part)
    gl.initTexture(map)
    bitmap.close()
    held.set(name, print)
  }

  /** The other two paintings follow after the intro, while the page has nothing better to do. */
  async function rest() {
    await afterIntro()
    for (const name of order.slice(1)) {
      await quiet()
      await load(name).catch(() => {})
    }
  }

  async function load(name: Painting) {
    const fetched = await fetchPainting(name)
    signal.throwIfAborted()
    hold(name, fetched)
    draw()
    tell()
  }

  /** Tells the page which of its still pictures the live scene can stand in for. */
  function tell() {
    if (signal.aborted) return
    document.documentElement.dataset.live = [...held.keys()].filter(fitting).join(' ')
  }

  /** Another shape of screen asks for another painting, and a larger one for a finer painting. */
  function repaint() {
    for (const [name, print] of [...held]) {
      const { size: needed } = paintingFor(name, size.width, size.height, pixels())
      if (!fitting(name) || needed > print.size) void load(name).catch(() => {})
    }
  }

  let settled: ReturnType<typeof setTimeout> | undefined
  return {
    resize(next: { width: number; height: number }) {
      size = next
      gl.setSize(next.width, next.height, false)
      draw()
      wake()
      tell()
      clearTimeout(settled)
      settled = setTimeout(repaint, 200)
    },
    /** Whether the terrain that was loaded covers a screen of this shape. */
    fits: (next: { width: number; height: number }) => detail === 'large' || cutFor('home', next.width, next.height) === 'phone',
  }
}

function Mountain({ world, onStart, onFrame }: { world: World; onStart: (gl: WebGLRenderer, invalidate: () => void) => void; onFrame: (seconds: number) => void }) {
  const gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => onStart(gl, invalidate), [gl, invalidate, onStart])
  // A priority above zero means that this component does the drawing itself, and only when there is something to see.
  useFrame((_, seconds) => onFrame(seconds), 1)
  return <primitive object={world.root} dispose={null} />
}

function show(world: World, camera: PerspectiveCamera, { view, painting, rect, state, pose, touch, drift }: Look, { width, height }: { width: number; height: number }, ratio: number) {
  world.setScreen(rect, Math.floor(width * ratio), Math.floor(height * ratio), ratio)
  world.setView(view, painting, pose)
  world.setState(state)
  world.uniforms.uPointer.value.set(touch.x, touch.y, touch.weight, 0.34)
  world.uniforms.uDrift.value = drift
  camera.position.set(pose.eye[0], pose.eye[1], -pose.eye[2])
  camera.rotation.set(0, -pose.turn, 0)
  camera.updateMatrixWorld()
  frameCamera(camera, rect)
}

/** Waits for a moment when the page has nothing better to do. */
const quiet = () => new Promise<void>((done) => ('requestIdleCallback' in window ? requestIdleCallback(() => done(), { timeout: 1500 }) : setTimeout(done, 200)))
