// Runs inside headless Chromium. Paints the bare rock on a transparent sky.
import { LinearSRGBColorSpace, NoToneMapping, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { frameCamera, type DesignRect } from '../../three/terrain/frame.ts'
import { createPainter, type Paint, type RawTerrain } from './painter.ts'

type Shot = { rect: DesignRect; width: number; height: number; eye: [number, number, number]; turn: number; paint: Paint }

async function load(): Promise<RawTerrain> {
  const get = async (name: string) => (await fetch(`/terrain/${name}`)).arrayBuffer()
  const { nx, nd } = await (await fetch('/terrain/meta.json')).json()
  const [height, surface] = await Promise.all(['height.f32', 'surface.rgba'].map(get))
  return { nx, nd, height: new Float32Array(height), surface: new Uint8Array(surface) }
}

const renderer = new WebGLRenderer({ canvas: document.querySelector('canvas')!, alpha: true, antialias: false, preserveDrawingBuffer: true })
renderer.outputColorSpace = LinearSRGBColorSpace
renderer.toneMapping = NoToneMapping
renderer.setPixelRatio(1)
renderer.setClearColor(0x000000, 0)
const scene = new Scene()
const camera = new PerspectiveCamera()
let painter: ReturnType<typeof createPainter> | null = null

async function render({ rect, width, height, eye, turn, paint }: Shot, quality: 'draft' | 'final') {
  if (!painter) {
    const [columns, rows] = quality === 'final' ? [2400, 1900] : [1100, 760]
    painter = createPainter(await load(), columns!, rows!)
    scene.add(painter.root)
  }
  renderer.setSize(width, height, false)
  const gl = renderer.getContext()
  if (gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height) throw new Error(`The canvas came out at ${gl.drawingBufferWidth} x ${gl.drawingBufferHeight}`)
  painter.set(rect, width, height, eye, paint)
  camera.position.set(eye[0], eye[1], -eye[2])
  camera.rotation.set(0, -turn, 0)
  camera.updateMatrixWorld()
  frameCamera(camera, rect)
  renderer.render(scene, camera)
  gl.finish()
}

Object.assign(window, { renderStill: render })
