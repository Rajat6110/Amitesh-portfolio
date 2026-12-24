// Runs after every build: node scripts/ahead.mjs out
// Writes the names of the files with the 3D code and the choreography into the home page, so the script in its head can
// ask for them at once (components/stage/prelude.ts). The names contain a hash, so nobody knows them before the build.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const folder = process.argv[2] ?? 'out'
const place = '[/*ahead*/]'
const page = join(folder, 'index.html')
const html = readFileSync(page, 'utf8')

if (!html.includes(place)) console.log('The intro is off, so nothing is loaded ahead of time.')
else {
  const chunks = join(folder, '_next/static/chunks')
  const code = new Map(readdirSync(chunks).filter((name) => name.endsWith('.js')).map((name) => [name, readFileSync(join(chunks, name), 'utf8')]))
  /** Words that only appear in live.tsx and in premiere.ts. */
  const marks = ['THREE.Clock', '[data-camp]']
  const files = new Set()
  // Every import() names all the files it needs in one list.
  for (const text of code.values())
    for (const [list] of text.matchAll(/\["static\/chunks\/[^\]]*\]/g)) {
      const names = JSON.parse(list).map((path) => path.split('/').at(-1))
      if (marks.some((mark) => names.some((name) => code.get(name)?.includes(mark)))) names.forEach((name) => files.add(name))
    }
  const own = [...files].filter((name) => name.endsWith('.js') && !html.includes(`<script src="/_next/static/chunks/${name}"`))
  if (own.length < marks.length) throw new Error('scripts/ahead.mjs did not find the files of the intro. Has the way Next.js writes them changed?')
  writeFileSync(page, html.replace(place, JSON.stringify(own.map((name) => `/_next/static/chunks/${name}`))))
  console.log(`The home page asks for ${own.length} files ahead of time.`)
}
