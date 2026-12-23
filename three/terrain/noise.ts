/** Seeded noise. The same seed always gives the same mountain. */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

export function makeNoise(seed: number) {
  const r = rng(seed)
  const order = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    const held = order[i]
    order[i] = order[j]
    order[j] = held
  }
  const p = new Uint8Array(512)
  for (let i = 0; i < 512; i++) p[i] = order[i & 255]
  const gx = new Float64Array(256)
  const gy = new Float64Array(256)
  for (let i = 0; i < 256; i++) {
    const a = r() * Math.PI * 2
    gx[i] = Math.cos(a)
    gy[i] = Math.sin(a)
  }

  /** Gradient noise, about -1 to 1. With `period` it tiles. */
  function noise(x: number, y: number, period = 256) {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const xf = x - xi
    const yf = y - yi
    const wrap = (v: number) => ((v % period) + period) % period & 255
    const X = wrap(xi)
    const X1 = wrap(xi + 1)
    const Y = wrap(yi)
    const Y1 = wrap(yi + 1)
    const aa = p[p[X] + Y]
    const ab = p[p[X] + Y1]
    const ba = p[p[X1] + Y]
    const bb = p[p[X1] + Y1]
    const u = fade(xf)
    const v = fade(yf)
    const n00 = gx[aa] * xf + gy[aa] * yf
    const n10 = gx[ba] * (xf - 1) + gy[ba] * yf
    const n01 = gx[ab] * xf + gy[ab] * (yf - 1)
    const n11 = gx[bb] * (xf - 1) + gy[bb] * (yf - 1)
    const a = n00 + u * (n10 - n00)
    const b = n01 + u * (n11 - n01)
    return (a + v * (b - a)) * 1.5
  }

  /** Layered noise, about -1 to 1. */
  function fbm(x: number, y: number, octaves = 5, gain = 0.5, lacunarity = 2.03) {
    let sum = 0
    let amp = 1
    let norm = 0
    for (let o = 0; o < octaves; o++) {
      sum += amp * noise(x, y)
      norm += amp
      amp *= gain
      const nx = (x * 0.8 - y * 0.6) * lacunarity + 17.3
      y = (x * 0.6 + y * 0.8) * lacunarity - 9.1
      x = nx
    }
    return sum / norm
  }

  /** Ridged noise, 0 to 1: high on sharp crests, low in gullies. */
  function ridged(x: number, y: number, octaves = 5, gain = 0.5, lacunarity = 2.07) {
    let sum = 0
    let amp = 1
    let norm = 0
    let weight = 1
    for (let o = 0; o < octaves; o++) {
      let n = 1 - Math.abs(noise(x, y))
      n = n * n * weight
      weight = Math.min(1, Math.max(0, n * 1.8))
      sum += n * amp
      norm += amp
      amp *= gain
      const nx = (x * 0.8 - y * 0.6) * lacunarity + 5.7
      y = (x * 0.6 + y * 0.8) * lacunarity + 3.9
      x = nx
    }
    return sum / norm
  }

  return { noise, fbm, ridged }
}
