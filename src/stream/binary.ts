// The packs of the start hold half a gigabyte. One after the other they kept the ground waiting.
const workers: Worker[] = []
let next = 0
const pending = new Map<number, PromiseWithResolvers<ArrayBuffer>>()

function decoder() {
  const worker = new Worker(new URL('./binary.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data: { id, bytes, error } }) => {
    const job = pending.get(id)!
    pending.delete(id)
    if (error) job.reject(error)
    else job.resolve(bytes)
  }
  return worker
}

// A town asks for its thousands of cells in one go, and Chromium refuses requests once a few
// thousand stand open. The ground under the feet does not wait behind them.
const open = 48
let flying = 0
const waiting: (() => void)[] = []

async function download(path: string, signal?: AbortSignal) {
  const held = !path.startsWith('/world/')
  if (held && flying >= open) await new Promise<void>(go => waiting.push(go))
  else if (held) flying++
  try {
    const response = await fetch(path, { signal })
    if (!response.ok) throw Error('Missing binary ' + path)
    return await response.arrayBuffer()
  } finally {
    // The place passes to whoever has waited longest.
    if (held) {
      const next = waiting.shift()
      if (next) next()
      else flying--
    }
  }
}

export async function loadBinary(path: string, signal?: AbortSignal) {
  const bytes = await download(path, signal)
  const id = next++, job = Promise.withResolvers<ArrayBuffer>()
  pending.set(id, job)
  const worker = workers[id%4] ??= decoder()
  worker.postMessage({ id, bytes }, [bytes])
  return job.promise
}
