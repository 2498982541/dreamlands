// One page of a worktree as few large files: a single script, and the baked assets packed by folder.
// The node spends half a second on every request, so hundreds of small files are what makes it slow.
import { heavy } from '../heavy.ts'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, relative } from 'node:path'
import type { AssetManifest } from '../../src/core/assets.ts'
import { plumage } from '../../src/creatures/shantak/clip.ts'
import { runtimeWorld, worldSites } from '../world/runtime.ts'
import { build } from 'vite'

export const scratch = join(tmpdir(), 'scratch', basename(process.cwd()))

const types: Record<string, string> = { json: 'application/json', opus: 'audio/ogg', woff2: 'font/woff2' }
const list = (root: string) => !existsSync(root) ? [] : readdirSync(root, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name))

// Only building the files needs a local slot. A benchmark can spend minutes on the node.
// A check's page keeps its own tier and carries the modules the check asks for by path.
export async function bundle(root: string, page: string, out: string, check?: { modules: string[]; head: string }) {
  using _slot = await heavy()
  rmSync(out, { recursive: true, force: true })
  await build({
    root, configFile: join(root, 'vite.config.ts'), publicDir: false, logLevel: 'error',
    build: { outDir: join(out, 'app'), emptyOutDir: true, minify: false, reportCompressedSize: false, rollupOptions: { input: join(root, page), output: { codeSplitting: false } } },
    plugins: check && [{ name: 'check-modules', transformIndexHtml: { order: 'pre' as const, handler: (html: string) => html.replace('<head>', '<head><script type="module">' +
      check.modules.map((path, i) => `import * as m${i} from '${path}'\n`).join('') +
      `window.__modules = { ${check.modules.map((path, i) => `'${path}': m${i}`).join(', ')} }</script>`) } }],
  })
  const assets = join(root, 'build/assets'), index: Record<string, [string, number, number, string]> = {}
  const files: { path: string; source: string }[] = [], packs = new Map<string, string[]>()
  // Opening a site fetches only its manifest and distant silhouette.
  const overview = new Set<string>(), mounts=new Set<string>()
  for (const id of readdirSync(join(assets,'sites'))) {
    const base='sites/'+id+'/'
    const manifest=base+'manifest.json'
    if (!existsSync(join(assets,manifest))) continue
    overview.add(manifest)
    const site:AssetManifest=JSON.parse(readFileSync(join(assets,manifest),'utf8'))
    for (const chunk of site.silhouette.chunks) overview.add(base+chunk.path)
    // The riding bird also travels outside the range.
    if (id==='sentinels') {
      for (const tile of site.textures) if(tile.name==='saddle' || tile.name.startsWith(plumage))
        mounts.add(base+tile.path)
      for (const mesh of site.meshes) if(mesh.name.startsWith(plumage))
        for (const chunk of mesh.lods[0]) mounts.add(base+chunk.path)
    }
  }
  const world=runtimeWorld(join(assets,'world'),await worldSites())
  for (const source of list(assets)) {
    const path = relative(assets, source), [top, second] = path.split('/')
    // The benchmark sends its own course, even after packaging the default one.
    if (path === 'flight.json' || top==='world' && !world.has(second)) continue
    if (!types[path.split('.').at(-1)!] && !path.endsWith('.bin')) files.push({ path, source })
    else if (path.endsWith('.woff2')) files.push({ path, source })
    else {
      const name = overview.has(path) ? 'pack-overview.bin' : mounts.has(path) ? 'pack-mounts.bin' :
        top==='world' && second.startsWith('page-') ? 'pack-pages.bin' :
        `pack-${top}${path.split('/').length > 2 ? '-' + second : ''}.bin`
      packs.set(name, [...packs.get(name) ?? [], source])
    }
  }
  mkdirSync(join(out, 'packs'), { recursive: true })
  for (const [title, sources] of packs) {
    const data = Buffer.concat(sources.sort().map(source => readFileSync(source)))
    // The node's browser stays open and keeps files by address: a new content needs a new name.
    const name = title.replace('.bin', `-${createHash('sha256').update(data).digest('hex').slice(0, 12)}.bin`)
    let at = 0
    for (const source of sources) {
      const path = '/' + relative(assets, source), { size } = statSync(source)
      index[path] = ['/' + name, at, size, types[path.split('.').at(-1)!] ?? 'application/octet-stream']
      at += size
    }
    writeFileSync(join(out, 'packs', name), data)
    files.push({ path: name, source: join(out, 'packs', name) })
  }
  const shim = `<script>{
if(${!check} && location.pathname.endsWith('/index.html') && !new URLSearchParams(location.search).has('tier'))
  history.replaceState(null,'',location.pathname+(location.search ? location.search+'&' : '?')+'tier=high')
navigator.getGamepads = () => [] // the node's page policy forbids the real call, which then throws
for (const type of ['error', 'unhandledrejection']) addEventListener(type, e => console.error(window.__ERROR__=(e.error ?? e.reason)?.stack)) // the node reports messages without their place
const index = ${JSON.stringify(index)}, packs = {}, ask = fetch.bind(window)
// Something on the client's computer answers the first request of a windowed page with an empty 204.
const first = ask('/${page}'), real = (input, init) => first.then(() => ask(input, init))
window.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input, location.href), hit = url.origin === location.origin && index[decodeURIComponent(url.pathname)]
  if (!hit) return real(input, init)
  return (packs[hit[0]] ??= real(hit[0]).then(r => r.arrayBuffer())).then(b => new Response(b.slice(hit[1], hit[1] + hit[2]), { headers: { 'content-type': hit[3] } }))
} }</script>` + (check?.head ?? '')
  for (const source of list(join(out, 'app'))) {
    const path = relative(join(out, 'app'), source)
    if (path === page) writeFileSync(source, readFileSync(source, 'utf8').replace('<head>', '<head>' + shim))
    files.push({ path, source })
  }
  return files
}
