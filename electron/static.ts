import { openAsBlob, statSync } from 'node:fs'
import { extname, join } from 'node:path'

export const origin = 'dream://world/'
const types: Record<string,string> = {
  '.svg':'image/svg+xml',
  '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css',
  '.json':'application/json', '.woff2':'font/woff2', '.opus':'audio/ogg', '.bin':'application/octet-stream', '.glb':'model/gltf-binary',
}

export async function serve(root: string, request: Request) {
  const { method, url } = request
  const path = new URL(url).pathname.slice(1) || 'index.html'
  if (!url.startsWith(origin) || !/^(?:[\w-]+\/)*[\w.-]+$/.test(path) || !['HEAD','GET'].includes(method))
    return new Response(null,{ status:403 })
  const file = join(root,path)
  const type = types[extname(path)]
  const stat = statSync(file,{ throwIfNoEntry:false })
  if (!type || !stat?.isFile()) return new Response(null,{ status:404 })
  const headers = new Headers({
    'Content-Type':type, 'Accept-Ranges':'bytes', 'Cache-Control':'no-store',
    'Cross-Origin-Opener-Policy':'same-origin', 'Cross-Origin-Embedder-Policy':'require-corp',
    'Cross-Origin-Resource-Policy':'same-origin', 'X-Content-Type-Options':'nosniff',
    'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; worker-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  })
  const { size } = stat
  let start = 0, end = size
  const range = request.headers.get('Range')
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range)
    if (match) {
      const [,a,b] = match
      start = a ? Number(a) : Math.max(0,size-Number(b))
      if (a && b) end = Math.min(size,Number(b)+1)
    }
    if (!match || start >= end) {
      headers.set('Content-Range','bytes */'+size)
      return new Response(null,{ status:416,headers })
    }
    headers.set('Content-Range',`bytes ${start}-${end-1}/${size}`)
  }
  headers.set('Content-Length',String(end-start))
  const body = method==='HEAD' ? null : (await openAsBlob(file)).slice(start,end)
  return new Response(body,{ status:range ? 206 : 200,headers })
}
