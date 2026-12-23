// Serves built sites the way a static host does: node scripts/serve.mjs out 4173 [folder port ...]
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.avif': 'image/avif', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json',
}

const [, , ...sites] = process.argv.length > 2 ? process.argv : [0, 0, 'out', '4173']
for (let i = 0; i < sites.length; i += 2) {
  const folder = resolve(sites[i])
  const port = Number(sites[i + 1] ?? 4173)
  if (!existsSync(join(folder, 'index.html'))) throw new Error(`${folder} has no index.html. Run "npm run build" first.`)
  createServer((request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname))
    const found = [path, `${path}.html`, join(path, 'index.html')].map((p) => join(folder, p)).find((p) => existsSync(p) && statSync(p).isFile())
    const file = found ?? join(folder, '404.html')
    response.writeHead(found ? 200 : 404, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(response)
  }).listen(port, () => console.log(`http://localhost:${port}  ${folder}`))
}
