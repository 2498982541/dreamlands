// node models/shantak/opus/build.ts [out.glb]   Makes the whole model from nothing.
import type { Vector3 } from 'three'
import { buildBody } from './body.ts'
import { eyeballs } from './eyes.ts'
import { writeGlb } from './glb.ts'
import { buildHead, light, normal } from './head.ts'
import { buildFoot, buildLeg } from './legs.ts'
import { Mesh, shade } from './mesh.ts'
import { bones, clips, seat } from './rig.ts'
import { onSheet, world } from './sheet.ts'
import { buildWing } from './wings.ts'

const mesh = new Mesh(), eyes = new Mesh()
const parts: Record<string, [number, number]> = {}
const part = (name: string, make: () => void) => { const n = mesh.faces.length; make(); parts[name] = [n, mesh.faces.length]; console.log(name.padEnd(8), mesh.faces.length - n) }
const twice = (make: (m: Mesh) => void) => () => { const f = mesh.faces.length; make(mesh); mesh.mirror(f) }
part('head', () => buildHead(mesh, 6400))
part('trunk', () => buildBody(mesh))
part('legs', twice(buildLeg))
part('feet', twice(m => buildFoot(m, 440)))
part('wings', twice(buildWing))
part('joints', () => {
  const dark = (c: number) => () => ({ c: shade(c) })
  const join = (m: 'hide' | 'scales', one: string, other: string, near: Vector3, dress: Parameters<Mesh['bridge']>[3]) => {
    const [a, b] = [one, other].map(name => mesh.rings(...parts[name]).filter(r => r.length > 6).sort((p, q) => mesh.away(p, near) - mesh.away(q, near))[0])
    mesh.bridge(m, a, b, dress)
  }
  join('hide', 'head', 'trunk', world(240, 64), p => ({ c: light(...onSheet(p)).multiplyScalar(0.92), n: normal(...onSheet(p)) }))
  for (const side of [1, -1]) {
    join('scales', 'trunk', 'wings', world(367, 203, 47 * side), dark(0.45))
    join('scales', 'trunk', 'legs', world(418, 296, 55 * side), dark(0.4))
    join('hide', 'legs', 'feet', world(454, 456.5, 59 * side), dark(0.5))
  }
})
eyeballs(eyes)
console.log('eyes    ', eyes.faces.length, '\ntotal   ', mesh.faces.length + eyes.faces.length)
await writeGlb(process.argv[2] ?? new URL('model.glb', import.meta.url).pathname, mesh, eyes, bones, clips, seat)
