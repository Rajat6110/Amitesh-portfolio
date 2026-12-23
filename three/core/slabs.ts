import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Shape,
  ShapeGeometry,
  DoubleSide,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { descend, loss, start } from '../../lib/landscape.ts'
import { makeNoise } from '../terrain/noise.ts'
import type { SlabId } from './layout.ts'

/**
 * A core sample drilled out of the mountain. Each layer is a small model of what was learned there:
 *
 *   days        a summit with one flag for each notebook
 *   ml          a loss landscape with a path to its lowest point
 *   statistics  a bell curve in two directions
 *   arrays      a table of numbers with one row selected
 *   python      blocks, and the snake
 *
 * Every layer has a radius of 1 and its top surface starts at y = 0.
 */
const thickness = 0.16
const bevel = 0.022

const stone = new Color('#6b676b')
const deep = new Color('#3f3c40')
const pale = new Color('#efe8df')
const ember = new Color('#ff7a33')

const rock = (options = {}) => new MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, metalness: 0, ...options })
/** `strength` 1 is the accent colour itself, whatever the light does. */
const glowing = (strength = 1) => new MeshStandardMaterial({ color: ember.clone().multiplyScalar(Math.max(0, 1 - strength)), roughness: 0.6, emissive: ember, emissiveIntensity: strength })

export function buildSlab(id: SlabId, detail = 1): Group {
  const group = new Group()
  group.name = id
  group.add(...{ python, arrays, statistics, ml, days }[id](detail))
  return group
}

/* ---------- the disc itself ---------- */

const strata = makeNoise(9)

/** Thin beds of rock, the same all the way round, with a little unevenness. */
function bed(y: number, angle: number): Color {
  const at = y * 34 + 0.35 * strata.noise(Math.cos(angle) * 1.6 + 4, Math.sin(angle) * 1.6 + 7)
  const tone = 0.42 + 0.95 * strata.noise(at, 0.5) + 0.4 * strata.noise(at * 3.1, 8.5)
  return deep.clone().lerp(stone, Math.min(1, Math.max(0, tone)))
}

function wall(top: (angle: number) => number, segments: number): Mesh {
  const rows = 28
  const position: number[] = []
  const color: number[] = []
  const index: number[] = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2
      const from = top(angle) - bevel
      const y = from + (-thickness - from) * (j / rows)
      position.push(Math.cos(angle), y, Math.sin(angle))
      color.push(...bed(y, angle).toArray())
      if (i < segments && j < rows) {
        const a = j * (segments + 1) + i
        const b = a + segments + 1
        index.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  return new Mesh(shell(position, color, index), rock({ vertexColors: true, roughness: 0.9 }))
}

function shell(position: number[], color: number[], index: number[]) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(color), 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** A flat disc with a softly rounded edge. */
function plate(detail: number): Mesh[] {
  const profile = [new Vector2(0, 0), new Vector2(1 - bevel, 0)]
  for (let i = 1; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2)
    profile.push(new Vector2(1 - bevel + bevel * Math.sin(a), -bevel + bevel * Math.cos(a)))
  }
  const top = new Mesh(new LatheGeometry(profile.reverse(), Math.round(220 * detail)), rock({ color: '#4a474b' }))
  return [top, wall(() => 0, Math.round(220 * detail))]
}

/** A disc whose top is a landscape. Height lines are drawn by the material, so they stay sharp. */
function land(height: (x: number, z: number) => number, detail: number, colorAt: (x: number, z: number, y: number) => Color, lines: { every: number; strength: number }): Mesh[] {
  const rings = Math.round(170 * detail)
  const segments = Math.round(420 * detail)
  const radii = Array.from({ length: rings + 1 }, (_, i) => ((1 - bevel) * i) / rings)
  for (let i = 1; i <= 5; i++) radii.push(1 - bevel + bevel * Math.sin((i / 5) * (Math.PI / 2)))
  const position: number[] = []
  const color: number[] = []
  const index: number[] = []
  radii.forEach((r, j) => {
    const over = Math.max(0, r - (1 - bevel))
    const drop = bevel - Math.sqrt(Math.max(0, bevel * bevel - over * over))
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2
      const x = r * Math.cos(angle)
      const z = r * Math.sin(angle)
      const y = height(x, z)
      position.push(x, y - drop, z)
      color.push(...colorAt(x, z, y).toArray())
      if (i < segments && j < radii.length - 1) {
        const a = j * (segments + 1) + i
        const b = a + segments + 1
        index.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  })
  const material = rock({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float at = vUp / ${lines.every.toFixed(4)};
       float thin = max(fwidth(at), 1e-5);
       float line = 1.0 - smoothstep(0.35, 1.25, abs(fract(at + 0.5) - 0.5) / thin);
       line *= 1.0 - smoothstep(0.25, 0.7, thin);
       diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.60, 0.55), line * ${lines.strength.toFixed(2)});`,
    )
  }
  const rim = (angle: number) => height(Math.cos(angle), Math.sin(angle))
  return [new Mesh(shell(position, color, index), material), wall(rim, segments)]
}

/* ---------- the five layers ---------- */

const inside = (x: number, z: number, most = 0.93) => Math.hypot(Math.abs(x) + 0.05, Math.abs(z) + 0.05) < most

function block(w: number, h: number, d: number, color: Color, detail: number, material?: MeshStandardMaterial) {
  const radius = Math.min(0.014, h / 2.2)
  return new Mesh(new RoundedBoxGeometry(w, h, d, detail < 0.6 ? 1 : 3, radius), material ?? rock({ color, roughness: 0.6 }))
}

function python(detail: number) {
  const parts = plate(detail)
  const cell = 0.158
  const at = (n: number) => (n - 5) * cell
  const snake: [number, number][] = [
    [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 2], [8, 3], [7, 4], [6, 4], [5, 4], [4, 4], [3, 4], [2, 5], [2, 6], [3, 7], [4, 7], [5, 7], [6, 7], [7, 7],
  ].flatMap(([c, r], i, all) => {
    // Corners are given once; fill the square between two steps.
    const next = all[i + 1]
    return next && next[0] !== c && next[1] !== r ? [[c, r], c! > 5 ? [next[0], r] : [next[0], r]] : [[c, r]]
  }) as [number, number][]
  const head = snake.length - 1
  const food: [number, number] = [9, 7]
  for (let r = 0; r <= 10; r++)
    for (let c = 0; c <= 10; c++) {
      if (!inside(at(c), at(r), 0.95)) continue
      const step = snake.findIndex(([sc, sr]) => sc === c && sr === r)
      const eaten = food[0] === c && food[1] === r
      const on = step >= 0
      const h = on ? 0.15 : eaten ? 0.11 : 0.05
      const color = on ? (step === head ? ember : stone.clone().lerp(pale, 0.55 + 0.45 * (step / head))) : new Color('#5d595e')
      const box = block(cell * 0.86, h, cell * 0.86, color, detail, step === head || eaten ? glowing(0.62) : undefined)
      box.position.set(at(c), h / 2, at(r))
      parts.push(box)
      const next = on ? snake[step + 1] : undefined
      if (next) {
        const link = block(next[0] === c ? cell * 0.62 : cell * 0.5, h * 0.8, next[1] === r ? cell * 0.62 : cell * 0.5, color, detail)
        link.position.set((at(c) + at(next[0])) / 2, h * 0.4, (at(r) + at(next[1])) / 2)
        parts.push(link)
      }
    }
  return parts
}

function arrays(detail: number) {
  const parts = plate(detail)
  const { noise } = makeNoise(23)
  const cell = 0.186
  for (let r = 0; r < 9; r++)
    for (let c = 0; c < 9; c++) {
      const [x, z] = [(c - 4) * cell, (r - 4) * cell]
      if (!inside(x, z, 0.95)) continue
      const v = Math.min(1, Math.max(0, 0.42 + 0.75 * noise(c * 0.47 + 2.2, r * 0.47 + 5.1) + 0.2 * noise(c * 1.7, r * 1.7)))
      const picked = r === 5
      // The rows in front of the selected one stay low, so it can be seen.
      const h = 0.05 + 0.3 * v * (r > 5 ? 0.42 : 1)
      const box = block(cell * 0.8, h, cell * 0.8, stone.clone().lerp(pale, 0.06 + 0.5 * v * v), detail, picked ? glowing(0.35 + 0.35 * v) : undefined)
      box.position.set(x, h / 2, z)
      parts.push(box)
    }
  return parts
}

function statistics(detail: number) {
  const spread = 0.28
  const height = (x: number, z: number) => 0.38 * Math.exp(-(x * x + z * z) / (2 * spread * spread))
  const tint = (_x: number, _z: number, y: number) => new Color('#504c51').lerp(new Color('#a39a95'), Math.min(1, y / 0.38) ** 1.2)
  const ring = (deviations: number, thick: number, material: MeshStandardMaterial) => {
    const points = Array.from({ length: 90 }, (_, i) => {
      const a = (i / 90) * Math.PI * 2
      const r = spread * deviations
      return new Vector3(Math.cos(a) * r, height(r, 0) + thick * 0.55, Math.sin(a) * r)
    })
    return new Mesh(new TubeGeometry(new CatmullRomCurve3(points, true), Math.round(260 * detail), thick, 10, true), material)
  }
  return [...land(height, detail, tint, { every: 0.035, strength: 0.42 }), ring(1, 0.0085, glowing(1)), ring(2, 0.0065, rock({ color: '#cfc8c0' })), ring(3, 0.005, rock({ color: '#8f8a86' }))]
}

function ml(detail: number) {
  const [low, high] = [-0.92, 0.62]
  // Turned so the valley opens towards the viewer.
  const toMap = (x: number, z: number): [number, number] => [x * 1.42, z * 0.98 - 0.1]
  const height = (x: number, z: number) => 0.36 * Math.min(1.05, (loss(...toMap(x, z)) - low) / (high - low))
  const tint = (_x: number, _z: number, y: number) => new Color('#454146').lerp(new Color('#9a918c'), Math.min(1, Math.max(0, y / 0.36)) ** 1.1)
  const steps = descend(start).map(([u, v]) => {
    const x = u / 1.42
    const z = (v + 0.1) / 0.98
    return new Vector3(x, height(x, z) + 0.012, z)
  })
  const parts = land(height, detail, tint, { every: 0.03, strength: 0.42 })
  parts.push(new Mesh(new TubeGeometry(new CatmullRomCurve3(steps, false, 'centripetal'), Math.round(300 * detail), 0.0075, 8), glowing(1)))
  steps.forEach((p, i) => {
    const last = i === steps.length - 1
    const dot = new Mesh(new SphereGeometry(last ? 0.034 : 0.0165, 24, 16), last ? glowing(0.9) : rock({ color: '#ffd2ae', roughness: 0.4, emissive: ember, emissiveIntensity: 0.25 }))
    dot.position.copy(p)
    parts.push(dot)
  })
  return parts
}

function days(detail: number) {
  const { noise } = makeNoise(77)
  const ridge = (x: number, z: number) => {
    let sum = 0
    let size = 0.5
    let scale = 2.1
    for (let i = 0; i < 6; i++) {
      const n = 1 - Math.abs(noise(x * scale + 3.7 + i * 5.1, z * scale + 9.2 - i * 3.3))
      sum += n * n * size
      size *= 0.46
      scale *= 2.07
    }
    return sum
  }
  const [px, pz] = [0.06, -0.08]
  const height = (x: number, z: number) => {
    const r = Math.hypot(x - px, z - pz)
    const cone = Math.max(0, 1 - r / 1.02)
    const spur = 1 + 0.16 * Math.cos(3 * Math.atan2(z - pz, x - px) + 0.7) * Math.min(1, r * 3)
    return 0.03 + 0.66 * Math.pow(cone, 1.75) * spur * (0.62 + 0.5 * ridge(x, z)) + 0.05 * ridge(x * 1.4, z * 1.4) * Math.min(1, r * 2.2)
  }
  const slopeAt = (x: number, z: number) => {
    const e = 0.006
    return Math.hypot((height(x + e, z) - height(x - e, z)) / (2 * e), (height(x, z + e) - height(x, z - e)) / (2 * e))
  }
  const tint = (x: number, z: number, y: number) => {
    const snow = Math.min(1, Math.max(0, (y - 0.33 + 0.08 * noise(x * 9, z * 9)) / 0.12)) * Math.min(1, Math.max(0, (1.75 - slopeAt(x, z)) / 0.6))
    return new Color('#4b474c').lerp(new Color('#827a7c'), Math.min(1, y / 0.42)).lerp(new Color('#fbf5ee'), snow * 0.9)
  }
  // The way up: a long turn around the front, then straight for the top.
  const way: Vector3[] = []
  for (let i = 0; i <= 140; i++) {
    const t = i / 140
    const angle = 0.35 + 2.75 * t ** 0.92
    const r = 0.93 * (1 - t) ** 0.82
    const x = px * t + Math.cos(angle) * r
    const z = pz * t + Math.sin(angle) * r
    way.push(new Vector3(x, height(x, z) + 0.008, z))
  }
  const path = new CatmullRomCurve3(way)
  const parts = land(height, detail, tint, { every: 0.05, strength: 0.16 })
  parts.push(new Mesh(new TubeGeometry(path, Math.round(420 * detail), 0.0072, 8), glowing(1)))
  for (let i = 1; i <= 9; i++) {
    const p = path.getPointAt(i / 9)
    const tall = i === 9 ? 0.17 : 0.095
    parts.push(...flag(p, tall))
  }
  return parts
}

function flag(foot: Vector3, tall: number): Mesh[] {
  const pole = new Mesh(new CylinderGeometry(0.0038, 0.0038, tall, 10), rock({ color: '#e9e4dd', roughness: 0.4 }))
  pole.position.copy(foot).y += tall / 2 - 0.01
  const size = tall * 0.46
  const cloth = new Mesh(new ShapeGeometry(new Shape([new Vector2(0, 0), new Vector2(size * 1.25, -size * 0.42), new Vector2(0, -size * 0.84)])), glowing(0.8))
  cloth.material.side = DoubleSide
  cloth.position.copy(foot).y += tall - 0.012
  cloth.rotation.y = 0.35
  return [pole, cloth]
}
