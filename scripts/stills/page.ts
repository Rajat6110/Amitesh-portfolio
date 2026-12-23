// Runs inside headless Chromium. Renders one still of the real scene to a canvas.
import { LinearSRGBColorSpace, NoToneMapping, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { eye, frameCamera, type DesignRect } from '../../three/terrain/frame.ts'
import { createWorld, states, type TerrainData, type World, type WorldState } from '../../three/terrain/world.ts'

type Shot = { rect: DesignRect; width: number; height: number; state: keyof typeof states | WorldState; eye?: [number, number, number]; turn?: number }

let world: World | null = null

async function load(): Promise<TerrainData> {
  const get = async (name: string) => (await fetch(`/terrain/${name}`)).arrayBuffer()
  const [meta, trail] = await Promise.all(['meta.json', 'trail.json'].map(async (n) => (await fetch(`/terrain/${n}`)).json()))
  const [height, surface, glow] = await Promise.all(['height.f32', 'surface.rgba', 'glow.r8'].map(get))
  return { nx: meta.nx, nd: meta.nd, height: new Float32Array(height), surface: new Uint8Array(surface), glow: new Uint8Array(glow), trail }
}

const scene = new Scene()
const canvas = document.querySelector('canvas')!
const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
renderer.outputColorSpace = LinearSRGBColorSpace
renderer.toneMapping = NoToneMapping
renderer.setPixelRatio(1)
const camera = new PerspectiveCamera()
camera.position.set(0, eye, 0)
camera.updateMatrixWorld()

async function render(shot: Shot, quality: 'draft' | 'final') {
  if (!world) {
    world = createWorld(await load(), quality === 'final' ? { columns: 1900, rows: 1300, points: 26000, wireStep: 0.05 } : { columns: 1100, rows: 760, points: 26000, wireStep: 0.05 })
    scene.add(world.root)
  }
  renderer.setSize(shot.width, shot.height, false)
  world.setView(shot.rect, shot.width, shot.height)
  world.setState(typeof shot.state === 'string' ? states[shot.state] : shot.state)
  const [x, y, d] = shot.eye ?? [0, eye, 0]
  camera.position.set(x, y, -d)
  camera.rotation.set(0, -(shot.turn ?? 0), 0)
  camera.updateMatrixWorld()
  world.setEye(x, y, d)
  frameCamera(camera, shot.rect)
  renderer.render(scene, camera)
  renderer.getContext().finish()
  return renderer.info.render.triangles
}

Object.assign(window, { renderStill: render })
