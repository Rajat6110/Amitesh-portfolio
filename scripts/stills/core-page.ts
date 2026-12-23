// Runs inside headless Chromium. Renders one layer of the core sample with soft light:
// many quick pictures, each lit from a slightly different direction, added together.
import {
  BasicShadowMap,
  CircleGeometry,
  CustomBlending,
  DirectionalLight,
  FloatType,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  NoToneMapping,
  OneFactor,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  type Group,
} from 'three'
import { view, type SlabId } from '../../three/core/layout.ts'
import { buildSlab } from '../../three/core/slabs.ts'
import { rng } from '../../three/terrain/noise.ts'

type Shot = { id: SlabId; width: number; samples: number; cover: number | null }

const canvas = document.querySelector('canvas')!
const renderer = new WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true })
renderer.outputColorSpace = LinearSRGBColorSpace
renderer.toneMapping = NoToneMapping
renderer.shadowMap.enabled = true
renderer.shadowMap.type = BasicShadowMap
renderer.setClearColor(0x000000, 0)
renderer.getContext().getExtension('EXT_color_buffer_float')
renderer.getContext().getExtension('EXT_float_blend')

const camera = new OrthographicCamera(-view.half, view.half, view.top, -view.bottom, 0.1, 20)
camera.position.set(0, Math.sin(view.tilt) * 8, Math.cos(view.tilt) * 8)
camera.lookAt(0, 0, 0)

function lamp(color: string, size: number) {
  const light = new DirectionalLight(color, 1)
  light.castShadow = true
  light.shadow.mapSize.set(size, size)
  Object.assign(light.shadow.camera, { left: -1.75, right: 1.75, top: 1.75, bottom: -1.75, near: 0.5, far: 9 })
  light.shadow.bias = -0.0016
  light.shadow.normalBias = 0.006
  return light
}

const add = new ShaderMaterial({
  vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: 'uniform sampler2D map; varying vec2 at; void main() { gl_FragColor = texture2D(map, at); }',
  uniforms: { map: { value: null } },
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  depthTest: false,
  depthWrite: false,
  transparent: true,
})
const finish = new ShaderMaterial({
  vertexShader: add.vertexShader,
  fragmentShader: `uniform sampler2D map; uniform float count; varying vec2 at;
    // Keeps colours as they are and only rolls off the very brightest parts.
    vec3 film(vec3 x) { float m = max(x.r, max(x.g, x.b)); float k = m <= 0.7 ? 1.0 : (0.7 + 0.3 * (1.0 - exp(-(m - 0.7) / 0.3))) / m; return x * k; }
    void main() {
      vec4 sum = texture2D(map, at) / count;
      if (sum.a < 0.002) { gl_FragColor = vec4(0.0); return; }
      vec3 c = film(sum.rgb / sum.a);
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      gl_FragColor = vec4(c * sum.a, sum.a);
    }`,
  uniforms: { map: { value: null }, count: { value: 1 } },
  depthTest: false,
  depthWrite: false,
})
const screen = new Mesh(new PlaneGeometry(2, 2), add)
screen.frustumCulled = false
const flat = new Scene().add(screen)

let current: { id: SlabId; group: Group } | null = null

async function render({ id, width, samples, cover }: Shot) {
  const height = Math.round((width * (view.top + view.bottom)) / (2 * view.half))
  renderer.setPixelRatio(1)
  renderer.setSize(width, height, false)
  const scene = new Scene()
  const group = current?.id === id ? current.group : buildSlab(id)
  current = { id, group }
  group.rotation.y = view.turn
  group.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = o.receiveShadow = true
  })
  scene.add(group)
  if (cover !== null) {
    // The layer above is not in the picture, but its shadow is.
    const lid = new Mesh(new CircleGeometry(1, 96), new MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: 2 }))
    lid.rotation.x = -Math.PI / 2
    lid.position.y = cover
    lid.castShadow = true
    scene.add(lid)
  }

  const sun = lamp('#ffb58c', 2048)
  const sky = lamp('#d3d5df', 1024)
  const rim = lamp('#ff8a4c', 1024)
  scene.add(sun, sun.target, sky, sky.target, rim, rim.target)
  sun.intensity = 3.1
  sky.intensity = 1.75
  rim.intensity = 1.3

  const one = new WebGLRenderTarget(width, height, { type: FloatType, format: RGBAFormat })
  const sum = new WebGLRenderTarget(width, height, { type: FloatType, format: RGBAFormat, depthBuffer: false })
  renderer.setRenderTarget(sum)
  renderer.clear()
  const random = rng(5)
  const spread = (light: DirectionalLight, direction: Vector3, cone: number) => {
    light.position.copy(direction).normalize().addScaledVector(new Vector3(random() - 0.5, random() - 0.5, random() - 0.5), cone * 2).normalize().multiplyScalar(5)
  }
  for (let i = 0; i < samples; i++) {
    spread(sun, new Vector3(0.9, 0.4, 0.2), 0.1)
    spread(rim, new Vector3(0.55, 0.32, -0.85), 0.12)
    // Light from the whole sky, stronger from above.
    const u = (i + random()) / samples
    const a = random() * Math.PI * 2
    const r = Math.sqrt(u) * 0.985
    sky.position.set(Math.cos(a) * r, Math.sqrt(1 - r * r), Math.sin(a) * r).multiplyScalar(5)
    camera.setViewOffset(width, height, random() - 0.5, random() - 0.5, width, height)
    renderer.setRenderTarget(one)
    renderer.clear()
    renderer.render(scene, camera)
    screen.material = add
    add.uniforms.map!.value = one.texture
    renderer.autoClear = false
    renderer.setRenderTarget(sum)
    renderer.render(flat, camera)
    renderer.autoClear = true
    if (i % 8 === 7) await new Promise((next) => setTimeout(next))
  }
  camera.clearViewOffset()
  screen.material = finish
  finish.uniforms.map!.value = sum.texture
  finish.uniforms.count!.value = samples
  renderer.setRenderTarget(null)
  renderer.clear()
  renderer.render(flat, camera)
  renderer.getContext().finish()
  one.dispose()
  sum.dispose()
  return { width, height }
}

Object.assign(window, { renderStill: render })
