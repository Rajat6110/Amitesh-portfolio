// Runs inside headless Chromium. Takes a still of the live scene, exactly as the site draws it.
import { LinearSRGBColorSpace, NoToneMapping, PerspectiveCamera, Scene, Texture, WebGLRenderer } from 'three'
import { frameCamera, poses, type DesignRect, type Pose, type View } from '../../three/terrain/frame.ts'
import { buildModel, files, type Detail } from '../../three/terrain/model.ts'
import { unpack } from '../../three/terrain/pack.ts'
import scene from '../../three/terrain/scene.json' with { type: 'json' }
import type { WorldState } from '../../three/terrain/states.ts'
import { createWorld, type Painting, type World } from '../../three/terrain/world.ts'

export type Shot = { view: View; detail: Detail; cut: string; rect: DesignRect; width: number; height: number; density: number; state: WorldState; pose?: Pose }

const renderer = new WebGLRenderer({ canvas: document.querySelector('canvas')!, preserveDrawingBuffer: true })
renderer.outputColorSpace = LinearSRGBColorSpace
renderer.toneMapping = NoToneMapping
renderer.setPixelRatio(1)
const camera = new PerspectiveCamera()
const worlds = new Map<Detail, Promise<World>>()

async function load(detail: Detail) {
  const packed = (await fetch(files[detail])).body!.pipeThrough(new DecompressionStream('deflate'))
  return createWorld(buildModel(unpack(new Uint8Array(await new Response(packed).arrayBuffer())), detail))
}

async function render(shot: Shot) {
  if (!worlds.has(shot.detail)) worlds.set(shot.detail, load(shot.detail))
  const world = await worlds.get(shot.detail)!
  const name: Painting = shot.view === 'summit' ? 'summit' : shot.state.day ? 'day' : 'night'
  const picture = await createImageBitmap(await (await fetch(`/rock/${name}-${shot.cut}.png`)).blob())
  world.paint(name, new Texture(picture), scene.rock[shot.view][shot.cut as 'wide'])
  const { rect, width, height, density } = shot
  const pose = shot.pose ?? poses[shot.view]
  renderer.setSize(width, height, false)
  world.setScreen(rect, width, height, density)
  world.setView(shot.view, name, pose)
  world.setState(shot.state)
  camera.position.set(pose.eye[0], pose.eye[1], -pose.eye[2])
  camera.rotation.set(0, -pose.turn, 0)
  camera.updateMatrixWorld()
  frameCamera(camera, rect)
  const root = new Scene().add(world.root)
  renderer.render(root, camera)
  renderer.getContext().finish()
}

Object.assign(window, { renderStill: render })
