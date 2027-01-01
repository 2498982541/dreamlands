// node tools/compare/check.ts <asset> <file.glb>   Facts about the mesh; fails on hard limits.
import { statSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import views from './views.json' with { type: 'json' }

const [asset, file] = process.argv.slice(2)
const spec = views[asset as keyof typeof views]
const root = (await new NodeIO().read(file)).getRoot()
let drawn = 0, stored = 0, open = 0, degenerate = 0, against = 0, bad = 0
const uses = new Map<object, number>()
for (const node of root.listNodes()) if (node.getMesh()) uses.set(node.getMesh()!, (uses.get(node.getMesh()!) ?? 0) + 1)
for (const mesh of root.listMeshes()) for (const primitive of mesh.listPrimitives()) {
  const position = primitive.getAttribute('POSITION')!.getArray()!, normal = primitive.getAttribute('NORMAL')!.getArray()!
  const index = primitive.getIndices()?.getArray() ?? Uint32Array.from({ length: position.length / 3 }, (_, i) => i)
  stored += index.length / 3
  drawn += index.length / 3 * (uses.get(mesh) ?? 0)
  const weld = new Map<string, number>(), edges = new Map<string, number>()
  const id = (v: number) => {
    const key = [0, 1, 2].map(k => Math.round(position[v * 3 + k] / spec.size * 1e6)).join()
    if (!weld.has(key)) weld.set(key, weld.size)
    return weld.get(key)!
  }
  for (const n of normal) if (!Number.isFinite(n)) bad++
  for (let t = 0; t < index.length; t += 3) {
    const v = [index[t], index[t + 1], index[t + 2]], [a, b, c] = v.map(i => [0, 1, 2].map(k => position[i * 3 + k]))
    const e = [0, 1, 2].map(k => b[k] - a[k]), f = [0, 1, 2].map(k => c[k] - a[k])
    const face = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]
    if (Math.hypot(...face) < (spec.size * 1e-6) ** 2) degenerate++
    if (v.every(i => face[0] * normal[i * 3] + face[1] * normal[i * 3 + 1] + face[2] * normal[i * 3 + 2] < 0)) against++
    const w = v.map(id)
    for (let k = 0; k < 3; k++) {
      const [p, q] = [w[k], w[(k + 1) % 3]], key = p < q ? p + ',' + q : q + ',' + p
      edges.set(key, (edges.get(key) ?? 0) + (p < q ? 1 : -1))
    }
  }
  for (const count of edges.values()) if (count) open++
}
const report = {
  triangles: drawn, limit: spec.triangles, storedTriangles: stored, primitives: root.listMeshes().flatMap(m => m.listPrimitives()).length,
  materials: root.listMaterials().map(m => m.getName()), clips: root.listAnimations().map(a => a.getName()),
  openEdges: open, degenerate, facesAgainstNormals: against, badNormals: bad, bytes: statSync(file).size,
}
console.log(JSON.stringify(report, null, 1))
if (drawn > spec.triangles || bad || against > stored / 200) process.exitCode = 1
