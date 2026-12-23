// Gets your own pictures ready for the site and says what to paste into /content.
//   npm run photo -- me.jpg            for the About section or a trek
//   npm run screenshot -- wafer.png    for a project
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

type Sizes = Record<string, { width: number; height: number }>

/** "IMG 2041.JPG" becomes "img-2041". */
const nameOf = (file: string) =>
  basename(file, extname(file))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** The picture the right way up. Hidden notes, such as the place a photo was taken, are left behind. */
async function open(file: string) {
  if (!existsSync(file)) throw new Error(`There is no file called ${file}`)
  try {
    const { data, info } = await sharp(file).autoOrient().toBuffer({ resolveWithObject: true })
    return { data, width: info.width, height: info.height }
  } catch {
    throw new Error(`${basename(file)} cannot be read. Save it as a JPG or PNG first.`)
  }
}

export async function addPhoto(file: string, folder = 'public/photos') {
  const { data } = await open(file)
  mkdirSync(folder, { recursive: true })
  const name = nameOf(file)
  const { width, height } = await sharp(data).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 84 }).toFile(join(folder, `${name}.webp`))
  return { src: `/photos/${name}.webp`, width, height }
}

/** Two sizes for modern browsers and one for the rest. components/ui/Shot.tsx asks for exactly these files. */
export async function addScreenshot(file: string, { pictures = 'public/work', list = 'content/shots.json' } = {}) {
  const { data, width, height } = await open(file)
  mkdirSync(pictures, { recursive: true })
  const name = nameOf(file)
  const full = Math.min(width, 2000)
  const save = (w: number) => sharp(data).resize(w)
  for (const w of new Set([Math.min(900, full), full])) await save(w).avif({ quality: 60, effort: 5, chromaSubsampling: '4:4:4' }).toFile(join(pictures, `${name}-${w}.avif`))
  await save(Math.min(1400, full)).webp({ quality: 82 }).toFile(join(pictures, `${name}.webp`))
  const sizes: Sizes = { ...JSON.parse(readFileSync(list, 'utf8')), [name]: { width, height } }
  writeFileSync(list, JSON.stringify(Object.fromEntries(Object.entries(sizes).sort(([a], [b]) => a.localeCompare(b))), null, 2) + '\n')
  return { name, width, height }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [kind, ...files] = process.argv.slice(2)
  if (!files.length) {
    console.log('Name a picture, for example: npm run photo -- me.jpg')
    process.exit(1)
  }
  for (const file of files) {
    try {
      if (kind === 'photo') console.log(`Paste this into content/profile.ts or content/treks.ts:\n  photo: { src: '${(await addPhoto(file)).src}', alt: 'Say what the photo shows' },`)
      else console.log(`Paste this into the project in content/projects.ts:\n  shots: [{ name: '${(await addScreenshot(file)).name}', alt: 'Say what the screen shows', caption: 'One line under the picture' }],`)
    } catch (problem) {
      console.error((problem as Error).message)
      process.exitCode = 1
    }
  }
}
