/** Unpacks the terrain and builds everything that is drawn on it, away from the main thread. */
import { buildModel, type Detail } from './model.ts'
import { unpack } from './pack.ts'

export type Order = { url: string; detail: Detail }

const here = self as unknown as { onmessage: (event: MessageEvent<Order>) => void; postMessage(message: unknown, transfer?: Transferable[]): void }

here.onmessage = async ({ data: { url, detail } }) => {
  try {
    const file = await fetch(url)
    if (!file.ok || !file.body) throw new Error(`${url}: ${file.status}`)
    const bytes = await new Response(file.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
    const model = buildModel(unpack(new Uint8Array(bytes)), detail)
    here.postMessage({ model }, buffers(model))
  } catch (error) {
    here.postMessage({ error: String(error) })
  }
}

/** Large lists are handed over instead of copied. */
function buffers(value: unknown, found = new Set<ArrayBuffer>()): ArrayBuffer[] {
  if (ArrayBuffer.isView(value)) found.add(value.buffer as ArrayBuffer)
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => buffers(v, found))
  return [...found]
}
