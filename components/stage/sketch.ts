import { clamp, mix, part, swing } from '@/motion/easing'
import { beats, introAt } from '@/motion/intro'
import { cutFor, project, viewRect } from '@/three/terrain/frame'
import { across, trailAt } from '@/three/terrain/geometry'
import type { Model } from '@/three/terrain/model'

/** More pixels than this take a processor too long. */
const most = 2_000_000
const night = '#0e0e0f'

const smooth = (low: number, high: number, v: number) => {
  const t = clamp((v - low) / (high - low))
  return t * t * (3 - 2 * t)
}

/** A list of places on the mountain, and where they are on the screen in this frame. */
function places(list: number[]) {
  const n = list.length / 3
  return { n, at: Float32Array.from(list), x: new Float32Array(n), y: new Float32Array(n), a: Float32Array.from({ length: n }, (_, i) => across(list[i * 3]!, -list[i * 3 + 2]!)) }
}
type Places = ReturnType<typeof places>

/** Lines from left to right, the farthest first, each with the pieces of the other lines that lie just in front of it. */
type Row = { d: number; line: Places; pieces: Places }

/** Sorts the mesh by distance, so near ground can be painted over what lies behind it. Every third step is enough here. */
function weave({ from, to, look }: Model['wire']): Row[] {
  const rows = new Map<number, { line: number[]; pieces: number[] }>()
  const threads: number[][] = []
  const point = (list: Float32Array, i: number) => [list[i * 3]!, list[i * 3 + 1]!, list[i * 3 + 2]!]
  const joined = (i: number) => i + 1 < from.length / 3 && look[i * 2 + 1] === look[i * 2 + 3] && to[i * 3] === from[i * 3 + 3] && to[i * 3 + 2] === from[i * 3 + 5]
  let run: number[] = []
  let steps = 0
  for (let i = 0; i < from.length / 3; i++) {
    if (!run.length) run.push(...point(from, i))
    const more = joined(i)
    if (++steps % 3 === 0 || !more) run.push(...point(to, i))
    if (more) continue
    // Lines across the view have numbers from 200, see geometry.ts.
    if (look[i * 2 + 1]! >= 200) rows.set(-run[2]!, { line: run, pieces: [] })
    else threads.push(run)
    run = []
    steps = 0
  }
  const order = [...rows].sort(([a], [b]) => b - a)
  for (const thread of threads)
    for (let i = 0; i + 5 < thread.length; i += 3) {
      const d = -(thread[i + 2]! + thread[i + 5]!) / 2
      const behind = order.findLastIndex(([row]) => row >= d)
      order[Math.max(0, behind)]?.[1].pieces.push(...thread.slice(i, i + 6))
    }
  return order.map(([d, { line, pieces }]) => ({ d, line: places(line), pieces: places(pieces) }))
}

/**
 * The intro without a graphics card: the same data, camera and timing, drawn with the plain canvas of the browser.
 * Rock and sky come from the still picture, which appears at sunrise. Returns nothing where even that is impossible.
 */
export function createSketch(root: HTMLElement, model: Model) {
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d', { alpha: false })
  if (!pen) return null
  canvas.dataset.sketch = ''
  canvas.className = 'absolute inset-0 size-full'
  root.prepend(canvas)

  const still = document.querySelector<HTMLImageElement>('[data-still="night"] img')
  const began = performance.now()
  const rows = weave(model.wire)
  /** The first piece of work shows what kind of computer this is. */
  const weak = performance.now() - began > 25
  const { cloud } = model
  const path = Array.from({ length: 121 }, (_, i) => ({ at: i / 120, spot: trailAt(model.trail, i / 120) }))
  /** Every how many-th point is drawn. A slow computer draws fewer of them. */
  let sparse = (cloud.home.length / 3 > 12_000 ? 4 : 3) * (weak ? 3 : 1)
  let slow = 0
  /** The finished mesh. It stands still while the trail is drawn on it. */
  let ground: HTMLCanvasElement | null = null
  let picture: HTMLCanvasElement | null = null
  let veil: HTMLCanvasElement | null = null
  let done = false

  /** The still picture in the size of the canvas, cropped the way the page does it. */
  function develop(width: number, height: number) {
    if (picture?.width === width && picture.height === height) return picture
    if (!still?.complete || !still.naturalWidth) return null
    picture = Object.assign(document.createElement('canvas'), { width, height })
    const scale = Math.max(width / still.naturalWidth, height / still.naturalHeight)
    const [w, h] = [still.naturalWidth * scale, still.naturalHeight * scale]
    picture.getContext('2d')!.drawImage(still, (width - w) / 2, (height - h) / 2, w, h)
    return picture
  }

  function draw(t: number) {
    if (done && t >= 5.8) return
    const began = performance.now()
    const [cssWidth, cssHeight] = [root.clientWidth, root.clientHeight]
    const ratio = Math.min(window.devicePixelRatio, 2, Math.sqrt((weak ? most / 4 : most) / (cssWidth * cssHeight)))
    const [width, height] = [Math.round(cssWidth * ratio), Math.round(cssHeight * ratio)]
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
    const cut = cutFor('home', cssWidth, cssHeight)
    const rect = viewRect('home', cssWidth, cssHeight)
    const { state, pose } = introAt(Math.min(t, beats.home), cut, rect, 0)
    /** Device pixels per pixel of the design. */
    const unit = width / rect.width
    const { spread } = state
    const dawn = part(t, beats.sunrise, 5.75, swing)
    const locate = (x: number, y: number, z: number) => project([x, y, -z], pose, rect, width, height)
    const settle = (list: Places) => {
      for (let i = 0; i < list.n; i++) {
        const [x, y] = locate(list.at[i * 3]!, list.at[i * 3 + 1]!, list.at[i * 3 + 2]!)
        list.x[i] = x
        list.y[i] = y
      }
    }

    pen!.globalCompositeOperation = 'source-over'
    pen!.globalAlpha = 1
    pen!.fillStyle = night
    pen!.fillRect(0, 0, width, height)
    if (dawn < 1) {
      // From here on, neither the camera nor the mesh moves until the picture covers them.
      const finished = t >= 3.5
      if (finished && ground?.width === width && ground.height === height) pen!.drawImage(ground, 0, 0)
      else {
        if (state.wire < rect.x / 1600 + rect.width / 1600) mesh()
        if (state.pointEnd + 0.14 * spread > rect.x / 1600 - 0.12) points()
        if (finished) {
          ground = Object.assign(document.createElement('canvas'), { width, height })
          ground.getContext('2d')!.drawImage(canvas, 0, 0)
        }
      }
    }

    function mesh() {
      pen!.lineWidth = Math.max(1, 1.1 * unit)
      /** Draws what has formed already. The newest part of it glows. */
      const stroke = (list: Places, alpha: number, apart: boolean) => {
        const lines = (from: number, to: number, colour: string, strength: number) => {
          pen!.beginPath()
          for (let i = 1; i < list.n; i += apart ? 2 : 1) {
            const a = list.a[i]!
            if (a < from || a > to) continue
            pen!.moveTo(list.x[i - 1]!, list.y[i - 1]!)
            pen!.lineTo(list.x[i]!, list.y[i]!)
          }
          pen!.strokeStyle = colour
          pen!.globalAlpha = strength
          pen!.stroke()
        }
        const { wire, wireEnd, spark } = state
        lines(wire + 0.05 * spread, wireEnd + 0.1 * spread, '#ccc7c2', alpha)
        lines(wire, wire + 0.05 * spread, '#ccc7c2', alpha * 0.4)
        if (spark > 0.02)
          for (const [k, glow] of [0.12, 0.38, 0.72, 0.72, 0.38, 0.12].entries()) lines(wire + k * 0.028, wire + (k + 1) * 0.028, '#ff8f47', glow * spark * Math.min(1, alpha * 2.4))
      }
      for (const { d, line, pieces } of rows) {
        const near = smooth(1.4, 3.4, d)
        settle(line)
        settle(pieces)
        // The ground in front hides everything behind it.
        pen!.beginPath()
        pen!.moveTo(line.x[0]!, height)
        for (let i = 0; i < line.n; i++) pen!.lineTo(line.x[i]!, line.y[i]!)
        pen!.lineTo(line.x[line.n - 1]!, height)
        pen!.globalAlpha = 1
        pen!.fillStyle = night
        pen!.fill()
        stroke(line, 0.27 * near, false)
        stroke(pieces, 0.52 * near, true)
      }
    }

    function points() {
      const { home, position, look, start } = cloud
      const count = home.length / 3
      for (let k = 0; k < count; k += k < 150 ? 1 : sparse) {
        const [h, l] = [k * 3, k * 4]
        const [size0, light, ember, seed] = [look[l]!, look[l + 1]!, look[l + 2]!, look[l + 3]!]
        const [setsOff, first] = [start[l + 2]!, start[l + 3]!]
        const way = state.stream < 1 ? clamp((state.stream - setsOff * 0.6) / 0.4) : 1
        if (way === 0 && first === 0) continue
        const late = ((1 - clamp(across(home[h]!, -home[h + 2]!))) * 0.72 + seed * 0.28) * 0.6
        const s = smooth(late, late + 0.4, state.settle)
        const [px, py, pz] = [mix(position[h]!, home[h]!, s), mix(position[h + 1]!, home[h + 1]!, s), mix(position[h + 2]!, home[h + 2]!, s)]
        const place = across(px, -pz) + (seed - 0.5) * 0.22
        let alpha = light * (1 - smooth(state.pointEnd, state.pointEnd + 0.14 * spread, place)) * (first ? 1 : 1.25)
        let size = size0 * state.pointSize * unit * clamp(5.2 / Math.max(0.1, -pz - pose.eye[2]), 0.72, 1.7) * 1.1
        let [x, y] = locate(px, py, pz)
        if (way < 1) {
          const go = way * way * (3 - 2 * way)
          const [fx, fy] = [((start[l]! + 1) / 2) * width, ((1 - start[l + 1]!) / 2) * height]
          const bend = (0.22 + 0.3 * (seed - 0.5)) * Math.sin(go * Math.PI) * (1 - go)
          const [dx, dy] = [x - fx, y - fy]
          x = mix(fx, x, go) - dy * bend
          y = mix(fy, y, go) + dx * bend
          size = first ? mix(first * ratio, size, go) : size
          alpha = first ? mix(1, alpha, go) : alpha * smooth(0, 0.12, way)
        }
        if (alpha < 0.02) continue
        pen!.globalAlpha = Math.min(1, alpha)
        pen!.fillStyle = ember > 0.5 ? '#ff7a33' : '#ccc9c7'
        if (size < 3) pen!.fillRect(x - size * 0.42, y - size * 0.42, Math.max(1, size * 0.84), Math.max(1, size * 0.84))
        else {
          pen!.beginPath()
          pen!.arc(x, y, size * 0.42, 0, Math.PI * 2)
          pen!.fill()
        }
      }
    }

    if (dawn > 0) rise()
    if (state.trail > 0 && dawn < 1) trail()

    /** The still picture comes in from the right, where the sun is. */
    function rise() {
      const image = develop(width, height)
      if (!image) return
      pen!.globalAlpha = 1
      if (dawn >= 1) {
        pen!.drawImage(image, 0, 0)
        done = true
        return
      }
      if (veil?.width !== width || veil.height !== height) veil = Object.assign(document.createElement('canvas'), { width, height })
      const brush = veil.getContext('2d')!
      brush.globalCompositeOperation = 'copy'
      const edge = mix(1.35, -0.35, dawn) * width
      const light = brush.createLinearGradient(edge - 0.35 * width, 0, edge + 0.35 * width, 0)
      for (const stop of [0, 0.25, 0.5, 0.75, 1]) light.addColorStop(stop, `rgb(0 0 0 / ${smooth(0, 1, stop)})`)
      brush.fillStyle = light
      brush.fillRect(0, 0, width, height)
      brush.globalCompositeOperation = 'source-in'
      brush.drawImage(image, 0, 0)
      pen!.drawImage(veil, 0, 0)
    }

    function trail() {
      const [hx, hy, hd] = trailAt(model.trail, state.trail)
      const [endX, endY] = locate(hx, hy + 0.014, -hd)
      pen!.beginPath()
      for (const { at, spot: [x, y, d] } of path) {
        if (at > state.trail) break
        pen!.lineTo(...locate(x, y + 0.014, -d))
      }
      pen!.lineTo(endX, endY)
      pen!.lineJoin = pen!.lineCap = 'round'
      const fade = 1 - dawn
      for (const [wide, colour, alpha] of [[20, '#c65a1e', 0.1], [12, '#d9661f', 0.16], [6, '#ff8a3d', 0.34], [2.2, '#ffd9b3', 1]] as const) {
        pen!.lineWidth = wide * unit
        pen!.strokeStyle = colour
        pen!.globalAlpha = alpha * fade
        pen!.stroke()
      }
      if (state.head > 0) {
        const reach = 46 * unit
        const glow = pen!.createRadialGradient(endX, endY, 0, endX, endY, reach)
        glow.addColorStop(0, '#fff0dc')
        glow.addColorStop(0.09, '#fff0dc')
        glow.addColorStop(0.14, 'rgb(255 128 54 / 0.5)')
        glow.addColorStop(1, 'rgb(255 128 54 / 0)')
        pen!.globalAlpha = state.head
        pen!.fillStyle = glow
        pen!.fillRect(endX - reach, endY - reach, reach * 2, reach * 2)
      }
    }

    slow = performance.now() - began > 20 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 3 && sparse < 16) {
      sparse *= 2
      slow = 0
    }
  }

  return { canvas, draw, /** Whether the still picture is there to rise. */ ready: () => Boolean(still?.complete && still.naturalWidth) }
}

export type Sketch = NonNullable<ReturnType<typeof createSketch>>
