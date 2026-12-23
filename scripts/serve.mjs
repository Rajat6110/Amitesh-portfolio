// Serves built sites the way a static host does: node scripts/serve.mjs out 4173 [folder port ...]
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { brotliCompressSync, constants } from 'node:zlib'

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.avif': 'image/avif', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json',
}

/** Compressed once, and again only when the file has changed. */
const small = new Map()
function compressed(file) {
  const changed = statSync(file).mtimeMs
  if (small.get(file)?.changed !== changed) small.set(file, { changed, body: brotliCompressSync(readFileSync(file), { params: { [constants.BROTLI_PARAM_QUALITY]: 7 } }) })
  return small.get(file).body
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
    const type = types[extname(file)] ?? 'application/octet-stream'
    const headers = {
      'content-type': type,
      // Files with a hash in their name never change.
      'cache-control': path.startsWith('/_next/static/') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate',
    }
    if (!/text|json|javascript|svg|xml/.test(type) || !/\bbr\b/.test(request.headers['accept-encoding'] ?? '')) {
      response.writeHead(found ? 200 : 404, headers)
      return createReadStream(file).pipe(response)
    }
    response.writeHead(found ? 200 : 404, { ...headers, 'content-encoding': 'br', vary: 'accept-encoding' })
    response.end(compressed(file))
  }).listen(port, () => console.log(`http://localhost:${port}  ${folder}`))
}
