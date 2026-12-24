import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { beforeEach, describe, expect, it } from 'vitest'
import { addPhoto, addScreenshot } from '@/scripts/pictures'

let folder = ''
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'pictures-'))
})

/** A picture that is red on the left and blue on the right, as a camera or a screen would save it. */
async function draw(name: string, width: number, height: number, turned = false) {
  const half = { create: { width: width / 2, height, channels: 3 as const, background: '#f00' } }
  const image = sharp({ create: { width, height, channels: 3, background: '#00f' } }).composite([{ input: half, left: 0, top: 0 }])
  const file = join(folder, name)
  // Phones save every photo lying down and note how it was held, together with the place it was taken.
  if (turned) await image.withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '22/1 43/1 0/1' } }).withMetadata({ orientation: 6 }).jpeg().toFile(file)
  else await image.toFile(file)
  return file
}

// Real pictures are compressed here. On a busy computer that takes longer than the usual five seconds.
const patient = { timeout: 30_000 }

describe('a photo from a phone', patient, () => {
  it('stands upright, is small enough for the web and no longer says where it was taken', async () => {
    const file = await draw('IMG 2041.JPG', 4000, 3000, true)
    expect((await sharp(file).metadata()).exif?.length).toBeGreaterThan(0)
    const photo = await addPhoto(file, folder)
    expect(photo).toEqual({ src: '/photos/img-2041.webp', width: 1600, height: 2133 })
    const saved = sharp(join(folder, 'img-2041.webp'))
    const { width, height, exif, orientation } = await saved.metadata()
    expect({ width, height, exif, orientation }).toEqual({ width: 1600, height: 2133, exif: undefined, orientation: undefined })
    // The red half was on the left of the picture lying down, so it is at the top now.
    const { dominant } = await sharp(await saved.extract({ left: 0, top: 0, width: 1600, height: 400 }).png().toBuffer()).stats()
    expect(dominant.r).toBeGreaterThan(200)
  })

  it('is never blown up', async () => {
    expect(await addPhoto(await draw('small.png', 640, 480), folder)).toMatchObject({ width: 640, height: 480 })
  })
})

describe('a screenshot of a project', patient, () => {
  it('gets the files the page asks for, and leaves the others on the list', async () => {
    const list = join(folder, 'shots.json')
    writeFileSync(list, JSON.stringify({ other: { width: 10, height: 20 }, wafer: { width: 1, height: 1 } }))
    const shot = await addScreenshot(await draw('Wafer.png', 2400, 1500), { pictures: folder, list })
    expect(shot).toEqual({ name: 'wafer', width: 2400, height: 1500 })
    for (const name of ['wafer-900.avif', 'wafer-2000.avif', 'wafer.webp']) expect(existsSync(join(folder, name)), name).toBe(true)
    expect(JSON.parse(readFileSync(list, 'utf8'))).toEqual({ other: { width: 10, height: 20 }, wafer: { width: 2400, height: 1500 } })
  })

  it('says what to do about a file it cannot read', async () => {
    const file = join(folder, 'photo.heic')
    writeFileSync(file, 'not a picture')
    await expect(addPhoto(file, folder)).rejects.toThrow('photo.heic cannot be read. Save it as a JPG or PNG first.')
    await expect(addPhoto(join(folder, 'gone.jpg'), folder)).rejects.toThrow('There is no file called')
  })
})
