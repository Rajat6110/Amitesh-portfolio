import { Color } from 'three'

const c = (hex: string) => {
  const v = new Color()
  v.setStyle(hex, 'srgb-linear') // kept as written, colours are mixed in display space
  return v
}

/** Every colour is sampled from the approved night and day screens. */
export const night = {
  shadowLow: c('#171517'),
  shadowHigh: c('#575358'),
  litLow: c('#412218'),
  litHigh: c('#9c6650'),
  haze: c('#3a221b'),
  snowShade: c('#827d80'),
  snowLit: c('#d6bbad'),
  wireFill: c('#0f0e0f'),
}

export const day = {
  shadowLow: c('#5e2f2d'),
  shadowHigh: c('#9f6a5c'),
  litLow: c('#8a4f3b'),
  litHigh: c('#c78a68'),
  haze: c('#dba377'),
  snowShade: c('#d3a698'),
  snowLit: c('#f6dccb'),
  wireFill: c('#5e2f2d'),
}
