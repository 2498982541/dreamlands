import assert from 'node:assert/strict'
import { globSync, statSync, writeFileSync } from 'node:fs'
import { nodeCheck } from '../node.ts'
import { alarm, cpuLimit, marked } from '../shots/cpu.ts'
import { instrument } from '../shots/transfers.ts'
import type { FrameId, Vec3 } from '../../../src/core/frames.ts'

const views: Record<string, [FrameId, Vec3, Vec3]> = {
  celephais: ['surface', [-397, 122, 2041], [1, .17, -.19]],
  inganok: ['surface', [-435, 142, -3801], [.91, .19, -.47]],
  thran: ['surface', [-1424, 132, 2300], [1, .14, .02]],
  aerial: ['surface', [3120, 8077, 3632], [-.25, -1, -.43]],
  kadath: ['surface', [415, 1142, -7634], [.58, .53, -1]],
  brink: ['surface', [-19882, 430, 7624], [1, -.13, .2]],
  oriab: ['surface', [102, 156, 7500], [.52, .25, 1]],
  below: ['underworld', [-1100, 679, 1279], [.01, .05, -1]],
  moon: ['moon', [420, 89, 562], [-.7, -.08, -1]],
  sunset: ['sunset', [-572, 192, 106], [1, -.14, -.17]],
}
const assets = globSync('build/assets/**/*', { withFileTypes: true }).filter(f => f.isFile())
  .reduce((n, f) => n + statSync(f.parentPath + '/' + f.name).size, 0)
const failures: string[] = []
await nodeCheck('World budgets', { pages: ['world.html'], modules: ['/tools/verify/shots/diagnostics.ts'] }, async (page, url) => {
  await page.addInitScript(instrument)
  await page.goto(url + 'world.html?w=2560&h=1440')
  await page.waitForFunction(() => window.__READY__, null, { timeout: 180000 })
  const names = process.argv.slice(2)
  for (const name of names.length ? names : Object.keys(views)) {
    const report = await page.evaluate(async ([frame, pos, dir]) => {
      const { graph, draw, world } = window.relief
      Object.assign(window, { dreamlands: window.relief })
      const path = '/tools/verify/shots/diagnostics.ts'
      const diag: typeof import('../shots/diagnostics.ts') = await import(path)
      const gl = graph.renderer.getContext(), queue = graph.gpu.queue
      const transfer = { buffers: 0, textures: 0 }
      window.transfers.push(transfer)
      // The node passes on finite numbers only.
      const budget = { ...draw(pos, dir, frame, 62), cpuMs: 0 }
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      const uploads = transfer.buffers + transfer.textures
      performance.clearMarks()
      diag.steady(()=>draw(pos, dir, frame, 62))
      const marks = performance.getEntriesByType('mark').map(m => [m.name, m.startTime] as const)
      const overdraw = diag.overdraw()
      const proxies = new Set(world.places.map(p => p.id))
      const terrain = world.root.getObjectByName(frame)!.children.filter(o => o.visible && !proxies.has(o.name))
      const hero = Math.max(...world.root.children.flatMap(g => g.children).filter(m => proxies.has(m.name)).map(m => {
        const mesh = m as import('three').Mesh
        return mesh.geometry.attributes.position.count / 3
      }))
      const triangles = terrain.reduce((sum, m) => {
        // A ring's second paints share its triangles and divide its arc between them.
        if (/^clipmap\/\d+\//.test(m.name)) return sum
        // The mountain of Kadath is bare triangles without an index.
        const geometry = (m as import('three').Mesh).geometry
        return sum + Math.min(geometry.drawRange.count, (geometry.index ?? geometry.attributes.position).count) / 3
      }, 0)
      // The node passes on finite numbers only: an empty maximum arrives as null.
      const out = {
        marks, budget, overdraw, uploads, hero, fields: world.fieldBytes, terrain: { triangles, calls: terrain.length },
        peak: queue.peak, targets: queue.peakTargets, size: [gl.drawingBufferWidth, gl.drawingBufferHeight], error: gl.getError()
      }
      return JSON.parse(JSON.stringify(out)) as typeof out
    }, views[name])
    report.budget.cpuMs = marked(report.marks)
    const { budget: b, overdraw, terrain } = report
    alarm(name, b.cpuMs)
    const checks: Record<string, [number, number]> = {
      error: [report.error, 0], calls: [b.calls, 800], triangles: [b.triangles, 3000000],
      hero: [report.hero, 1500], reflectionCalls: [b.passes.reflection?.calls ?? 0, 120],
      reflectionTriangles: [b.passes.reflection?.triangles ?? 0, 150000],
      terrainCalls: [terrain.calls, 60], terrainTriangles: [terrain.triangles, 350000],
      fields: [report.fields, 80000000], targets: [report.targets, 800000000], gpu: [report.peak, 1400000000],
      upload: [b.uploaded, 2000000], transfer: [report.uploads, 2000000], cpuMs: [b.cpuMs, cpuLimit],
      opaque: [overdraw.opaque, 2.5],
      // Layers stand for frame time, which the client limits to 13 ms (PLAN rule 56). Kadath's three cloud rings
      // lie 2.38 deep and this pose takes 8.7 ms in the game at 2560x1440 ultra on the card, 2.1 of it the rings.
      transparent: [overdraw.transparent, name === 'kadath' ? 2.5 : 1.5],
      // PLAN rule 54: the package may take 2 GB. Measured 1025 MB.
      assets: [assets, 2000000000],
    }
    assert.deepEqual(report.size, [2560, 1440])
    for (const [key, [value, max]] of Object.entries(checks)) if (!(value <= max)) failures.push(name + ' ' + key + ' ' + value + ' > ' + max)
    console.log(name, b.calls, b.triangles, b.cpu.prepare, overdraw)
    writeFileSync('build/shots/world/' + name + '-budget.json', JSON.stringify({ ...report, marks: undefined, checks }, null, 2))
  }
})
assert.deepEqual(failures, [])
