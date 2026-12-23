import { PerspectiveCamera } from 'three'
import scene from './scene.json' with { type: 'json' }

/** A rectangle of the approved 1600 x 1000 screen, in its own pixels. */
export type DesignRect = { x: number; y: number; width: number; height: number }

const { focal, cx, cy, width, height } = scene.frame

/** Point the camera so exactly this part of the design fills the viewport. */
export function frameCamera(camera: PerspectiveCamera, rect: DesignRect) {
  const near = 0.05
  const far = 60
  const k = near / focal
  camera.near = near
  camera.far = far
  camera.projectionMatrix.makePerspective(
    (rect.x - cx) * k,
    (rect.x + rect.width - cx) * k,
    (cy - rect.y) * k,
    (cy - rect.y - rect.height) * k,
    near,
    far,
  )
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}

/** The largest part of the design that covers a viewport, held around a focus point. */
export function coverRect(viewWidth: number, viewHeight: number, focus = { x: 0.5, y: 0.62 }): DesignRect {
  const scale = Math.max(viewWidth / width, viewHeight / height)
  const w = viewWidth / scale
  const h = viewHeight / scale
  return { x: (width - w) * focus.x, y: (height - h) * focus.y, width: w, height: h }
}

export const eye = scene.eye
export const domain = scene.domain
