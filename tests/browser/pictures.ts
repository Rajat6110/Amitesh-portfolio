import sharp from 'sharp'

const pixels = (files: Buffer[]) => Promise.all(files.map((file) => sharp(file).removeAlpha().raw().toBuffer()))

/** The mean difference between two screenshots of the same size, from 0 to 255. */
export async function difference(a: Buffer, b: Buffer) {
  const [one, two] = await pixels([a, b])
  let sum = 0
  for (let i = 0; i < one!.length; i++) sum += Math.abs(one![i]! - two![i]!)
  return sum / one!.length
}

/** How many pixels in a thousand look different, so that a person could see it. */
export async function changed(a: Buffer, b: Buffer) {
  const [one, two] = await pixels([a, b])
  let count = 0
  for (let i = 0; i < one!.length; i += 3) if ([0, 1, 2].some((c) => Math.abs(one![i + c]! - two![i + c]!) > 24)) count++
  return (count / (one!.length / 3)) * 1000
}

/** The same picture, one pixel further to the right. */
export async function shifted(picture: Buffer) {
  const { width, height } = await sharp(picture).metadata()
  const rest = await sharp(picture).extract({ left: 0, top: 0, width: width - 1, height }).png().toBuffer()
  return sharp(picture).composite([{ input: rest, left: 1, top: 0 }]).png().toBuffer()
}

/** The contrast between the lightest and the darkest pixel, measured as for text: 1 is a plain area, 21 is black on white. */
export async function contrast(picture: Buffer) {
  const [all] = await pixels([picture])
  const linear = (v: number) => (v <= 10 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)
  let [low, high] = [1, 0]
  for (let i = 0; i < all!.length; i += 3) {
    const light = 0.2126 * linear(all![i]!) + 0.7152 * linear(all![i + 1]!) + 0.0722 * linear(all![i + 2]!)
    low = Math.min(low, light)
    high = Math.max(high, light)
  }
  return (high + 0.05) / (low + 0.05)
}
