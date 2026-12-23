import { Color } from 'three'

const c = (hex: string) => {
  const v = new Color()
  v.setStyle(hex, 'srgb-linear') // kept as written, colours are mixed in display space
  return v
}

/** Every colour is sampled from the approved night and day screens. */
export const night = {
  shadowLow: c('#131214'),
  shadowHigh: c('#4e4b4f'),
  litLow: c('#412218'),
  litHigh: c('#a56045'),
  haze: c('#3a221b'),
  snowShade: c('#7c7678'),
  snowLit: c('#cfa58e'),
  wireFill: c('#0f0e0f'),
}

export const day = {
  shadowLow: c('#5e2f2d'),
  shadowHigh: c('#a06c5e'),
  litLow: c('#8a4f3b'),
  litHigh: c('#c78a68'),
  haze: c('#dba377'),
  snowShade: c('#cf9f92'),
  snowLit: c('#f6dccb'),
  wireFill: c('#5e2f2d'),
}
