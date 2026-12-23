import scene from './scene.json' with { type: 'json' }

/**
 * The mountain as the browser gets it: heights on a grid that fans out from the viewer,
 * so there is detail where it is seen. scripts/terrain/pack.mjs writes the file.
 */
export type Fan = {
  columns: number
  rows: number
  near: number
  far: number
  /** The outermost directions, as steps to the right for every step ahead. */
  left: number
  right: number
}

export type Skyline = {
  /** Where the profile starts across the design, and the distance between two values. */
  from: number
  step: number
  /** How far down the design the sky ends, in its pixels. */
  y: Float32Array
}

export type Glow = {
  x0: number
  d0: number
  cell: number
  columns: number
  rows: number
  /** Light from the trail on the ground, and how far along the trail it comes from. */
  light: Uint8Array
  progress: Uint8Array
}

export type Terrain = {
  fan: Fan
  heights: Float32Array
  /** Right, up and into the scene for every step of the trail, from the summit down. */
  trail: Float32Array
  glow: Glow
  skylines: Record<string, Skyline>
}

export type Header = {
  fan: Fan
  trail: number
  glow: Omit<Glow, 'light' | 'progress'>
  skylines: Record<string, { from: number; step: number; count: number }>
}

/** Heights are stored as steps of a quarter pixel on the approved screen, so far places cost no more than near ones. */
export const fine = scene.frame.focal * 4
export const skylineFine = 32

/** World x and depth of a grid place. Row 0 is nearest to the viewer. */
export function placeAt(fan: Fan, column: number, row: number): [x: number, d: number] {
  const d = fan.near * Math.pow(fan.far / fan.near, row / (fan.rows - 1))
  return [(fan.left + (column / (fan.columns - 1)) * (fan.right - fan.left)) * d, d]
}

export function unpack(file: Uint8Array): Terrain {
  // A plain array, because slice() on a Node Buffer does not copy.
  const bytes = new Uint8Array(file.buffer, file.byteOffset, file.byteLength)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const size = view.getUint32(0, true)
  const header: Header = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + size)))
  let at = 4 + size
  const take = (length: number) => bytes.slice(at, (at += length))
  /** Small signed numbers, low bytes first and high bytes after, which compresses best. */
  const numbers = (count: number) => {
    const low = take(count)
    const high = take(count)
    return (i: number) => {
      const v = low[i]! | (high[i]! << 8)
      return v & 1 ? -((v + 1) >> 1) : v >> 1
    }
  }

  const { fan } = header
  const { columns, rows } = fan
  const change = numbers(columns * rows)
  const level = new Int32Array(columns * rows)
  const heights = new Float32Array(columns * rows)
  for (let r = 0; r < rows; r++) {
    const [, d] = placeAt(fan, 0, r)
    for (let c = 0; c < columns; c++) {
      const k = r * columns + c
      const left = c ? level[k - 1]! : 0
      const front = r ? level[k - columns]! : 0
      const corner = c && r ? level[k - columns - 1]! : 0
      level[k] = change(k) + left + front - corner
      heights[k] = scene.eye + (level[k]! / fine) * d
    }
  }

  const trail = new Float32Array(take(header.trail * 12).buffer)
  const { columns: across, rows: deep } = header.glow
  const glow = { ...header.glow, light: take(across * deep), progress: take(across * deep) }

  const skylines: Record<string, Skyline> = {}
  for (const [name, { from, step, count }] of Object.entries(header.skylines)) {
    const move = numbers(count)
    const y = new Float32Array(count)
    let sum = 0
    for (let i = 0; i < count; i++) y[i] = (sum += move(i)) / skylineFine
    skylines[name] = { from, step, y }
  }
  return { fan, heights, trail, glow, skylines }
}

/** Height of the ground anywhere, between the stored places. */
export function heightAt({ fan, heights }: Pick<Terrain, 'fan' | 'heights'>, x: number, d: number) {
  const { columns, rows, near, far, left, right } = fan
  const deep = Math.min(far, Math.max(near, d))
  const row = (Math.log(deep / near) / Math.log(far / near)) * (rows - 1)
  const column = Math.min(columns - 1, Math.max(0, ((x / deep - left) / (right - left)) * (columns - 1)))
  const r = Math.min(rows - 2, row | 0)
  const c = Math.min(columns - 2, column | 0)
  const u = column - c
  const v = row - r
  const k = r * columns + c
  const front = heights[k]! * (1 - u) + heights[k + 1]! * u
  const back = heights[k + columns]! * (1 - u) + heights[k + columns + 1]! * u
  return front * (1 - v) + back * v
}
