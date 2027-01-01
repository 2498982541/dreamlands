// Freezes what the Vite dev server would answer for some pages into plain files, so that a node can load them without the server.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createServer } from 'vite'
import { listen } from '../verify/server.ts'
import { folder } from './remote.ts'

export async function snapshot(root: string, entries: string[], out: string) {
  const server = await createServer({ root, configFile: join(root, 'vite.config.ts'), server: { hmr: false }, cacheDir: join(out, '.vite'), logLevel: 'error' })
  const files: { path: string; source: string }[] = [], seen = new Set<string>()
  try {
    const base = await listen(server.httpServer!)
    let next = entries.map(e => '/' + e)
    while (next.length) {
      const found = await Promise.all(next.map(async path => {
        const bare = path.split('?')[0]
        const request = path.endsWith('.json') || path.endsWith('.css') ? path + '?import' : path
        const response = await fetch(new URL(request, base), { headers: bare.endsWith('.html') ? { accept: 'text/html' } : {} })
        if (!response.ok) throw new Error(response.status + ' ' + path)
        const body = (await response.text()).replace(/<script[^>]*@vite\/client[^>]*><\/script>/, '')
        const name = bare.slice(1), source = join(out, 'files', name)
        mkdirSync(dirname(source), { recursive: true })
        writeFileSync(source, body)
        const kind = bare.endsWith('.html') ? undefined : 'text/javascript; charset=utf-8'
        files.push({ path: name, source, ...(kind && { type: kind }) })
        return [...body.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["'](\/[^"']+)["']|<script[^>]+src=["'](\/[^"']+)["']|new URL\(["'](\/[^"']+)["']/g)].map(m => m[1] ?? m[2] ?? m[3])
      }))
      next = [...new Set(found.flat().filter(p => !p.includes('/@vite/client')))].filter(p => !seen.has(p.split('?')[0]) && seen.add(p.split('?')[0]))
    }
  } finally { await server.close() }
  return [...files, ...(existsSync(join(root, 'build/assets')) ? folder(join(root, 'build/assets')) : [])]
}
