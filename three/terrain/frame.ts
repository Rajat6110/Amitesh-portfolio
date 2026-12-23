import type { PerspectiveCamera } from 'three'
import scene from './scene.json' with { type: 'json' }

/** A rectangle of the approved 1600 x 1000 screen, in its own pixels. */
export type DesignRect = { x: number; y: number; width: number; height: number }
/** Where the viewer stands (right, up, into the scene) and how far they turned to the right. */
export type Pose = { eye: [x: number, y: number, d: number]; turn: number }
export type View = 'home' | 'summit'
export type Cut = 'wide' | 'tablet' | 'phone'

const { focal, cx, cy } = scene.frame
export const poses: Record<View, Pose> = {
  home: { eye: [0, scene.eye, 0], turn: 0 },
  summit: scene.summit.view as Pose,
}

type CutRect = DesignRect & { until?: number }
const cuts: Record<View, Partial<Record<Cut, CutRect>>> = scene.cuts
const order: Cut[] = ['phone', 'tablet', 'wide']

/** Upright screens get their own framing. components/ui/Scene.tsx follows the same limits. */
export function cutFor(view: View, width: number, height: number): Cut {
  return order.find((cut) => cuts[view][cut] && width / height <= (cuts[view][cut].until ?? Infinity)) ?? 'wide'
}

/** The part of the design that fills a screen, cropped evenly like object-fit: cover. */
export function viewRect(view: View, width: number, height: number): DesignRect {
  const cut = cuts[view][cutFor(view, width, height)]!
  const scale = Math.max(width / cut.width, height / cut.height)
  const [w, h] = [width / scale, height / scale]
  return { x: cut.x + (cut.width - w) / 2, y: cut.y + (cut.height - h) / 2, width: w, height: h }
}

/** Point the camera so exactly this part of the design fills the screen. */
export function frameCamera(camera: PerspectiveCamera, rect: DesignRect) {
  const near = 0.05
  const far = 60
  const k = near / focal
  camera.near = near
  camera.far = far
  camera.projectionMatrix.makePerspective((rect.x - cx) * k, (rect.x + rect.width - cx) * k, (cy - rect.y) * k, (cy - rect.y - rect.height) * k, near, far)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}

/** Where a place in the scene lands on the screen, in CSS pixels. */
export function project([x, y, d]: [number, number, number], { eye, turn }: Pose, rect: DesignRect, width: number, height: number): [number, number] {
  const [right, up, ahead] = [x - eye[0], y - eye[1], d - eye[2]]
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const depth = right * s + ahead * c
  const across = cx + (focal * (right * c - ahead * s)) / depth
  const down = cy - (focal * up) / depth
  return [((across - rect.x) / rect.width) * width, ((down - rect.y) / rect.height) * height]
}
