import type { Vec3 } from '../../src/core/frames.ts'
import { Box3, Vector3 } from 'three'
import { MeshoptSimplifier } from 'meshoptimizer'
import { unitLimit, type Chunk, type Lod } from '../../src/core/assets.ts'
import { byteLength, planes, step } from '../../src/core/mesh.ts'
import type { Surface } from '../../src/core/site.ts'

type Vertex = number[]
interface Part { vertices: Vertex[]; indices: number[] }

function source({ geometry, ink, tone }: Surface): Part {
  const a = geometry.attributes
  const input = Array.from({ length: a.position.count }, (_, i) => {
    const p = new Vector3().fromBufferAttribute(a.position, i)
    const n = new Vector3().fromBufferAttribute(a.normal, i)
    const axis = Math.abs(n.y) < 0.95 ? new Vector3(0,1,0) : new Vector3(0,0,1)
    const t = a.tangent ? new Vector3().fromBufferAttribute(a.tangent, i) : axis.cross(n).normalize()
    const flow = a.flow ? new Vector3().fromBufferAttribute(a.flow, i) : t
    return [
      ...p, ...n, a.inkTone?.getX(i) ?? ink, a.inkTone?.getY(i) ?? tone,
      ...flow, a.flow?.getW(i) ?? 0, a.strokeUv?.getX(i) ?? 0, a.strokeUv?.getY(i) ?? 0,
      a.color?.getX(i) ?? 1, a.color?.getY(i) ?? 1, a.color?.getZ(i) ?? 1,
      a.uv?.getX(i) ?? 0, a.uv?.getY(i) ?? 0, ...t, a.tangent?.getW(i) ?? 1,
    ]
  })
  const faces = geometry.index?.array ?? input.map((_, i) => i)
  const vertices: Vertex[] = [], indices: number[] = []
  const remap = new Map<string,number>()
  const ab = new Vector3(), ac = new Vector3(), start = new Vector3()
  for (let i=0; i<faces.length; i+=3) {
    const x = faces[i], y = faces[i+1], z = faces[i+2]
    // WebGL provokes at the last corner. Keep ink flat even on newly cut faces.
    const ink = input[z][6]
    let axis = -1
    if (!a.strokeUv) {
      start.fromArray(input[x])
      const n = ab.fromArray(input[y]).sub(start).cross(ac.fromArray(input[z]).sub(start))
      const components = n.toArray().map(Math.abs)
      axis = components.indexOf(Math.max(...components))
    }
    for (const j of [x,y,z]) {
      const key = j + '/' + ink + '/' + axis
      if (!remap.has(key)) {
        const v = input[j].slice()
        v[6] = ink
        if (axis !== -1) {
          v[12] = v[axis === 0 ? 2 : 0]
          v[13] = v[axis === 1 ? 2 : 1]
        }
        remap.set(key, vertices.length)
        vertices.push(v)
      }
      indices.push(remap.get(key)!)
    }
  }
  return { vertices, indices }
}

function compact(indices: ArrayLike<number>, vertices: Vertex[]): Part {
  const remap = new Map<number, number>()
  const used: Vertex[] = []
  const local = Array.from(indices, i => {
    if (!remap.has(i)) {
      remap.set(i, used.length)
      used.push(vertices[i])
    }
    return remap.get(i)!
  })
  return { vertices: used, indices: local }
}

// Clip spanning faces once, sharing intersection vertices on both sides.
function split(part: Part, axis: number, at: number) {
  const { vertices, indices } = part
  // A corner that will land on the plane must not generate a sub-lattice sliver.
  const distance = (v: Vertex) => Math.round((v[axis]-at)/step)
  if (!vertices.some(v => distance(v) < 0) || !vertices.some(v => distance(v) > 0)) return [part]
  const sides: number[][] = [[], []]
  const cuts = new Map<string, number>()
  for (let i = 0; i < indices.length; i += 3) {
    const face = indices.slice(i, i+3)
    const distances = face.map(j => distance(vertices[j]))
    if (Math.max(...distances) <= 0) sides[0].push(...face)
    else if (Math.min(...distances) >= 0) sides[1].push(...face)
    else {
      const polygons: number[][] = [[], []]
      for (let j = 0; j < 3; j++) {
        const a = face[j], b = face[(j+1)%3]
        const da = distances[j], db = distances[(j+1)%3]
        if (da <= 0) polygons[0].push(a)
        if (da >= 0) polygons[1].push(a)
        if (da * db >= 0) continue
        const edge = Math.min(a,b) + '/' + Math.max(a,b)
        if (!cuts.has(edge)) {
          cuts.set(edge, vertices.length)
          const [lo, hi] = da < 0 ? [vertices[a], vertices[b]] : [vertices[b], vertices[a]]
          const t = (at - lo[axis]) / (hi[axis] - lo[axis])
          const v = lo.map((x,k) => x + (hi[k]-x)*t)
          v[axis] = at
          vertices.push(v)
        }
        for (const polygon of polygons) polygon.push(cuts.get(edge)!)
      }
      polygons.forEach((poly, k) => {
        for (let j = 2; j < poly.length; j++) sides[k].push(poly[0], poly[j-1], poly[j])
      })
    }
  }
  return sides.map(side => compact(side, vertices))
}

// Apply the same planes in the same order to every neighbour before splitting by bytes.
function spatial(part: Part) {
  const box = new Box3(), point = new Vector3()
  for (const v of part.vertices) box.expandByPoint(point.fromArray(v))
  let parts = [part]
  box.getSize(point).toArray().forEach((span, axis) => {
    const count = Math.ceil(span / (65534 * step))
    for (let i=1; i<count; i++) {
      const at = Math.round((box.min.getComponent(axis) + span*i/count) / step)*step
      parts = parts.flatMap(p => split(p, axis, at))
    }
  })
  return parts
}

function* chunks(part: Part): Generator<Part> {
  if (byteLength(part.vertices.length, part.indices.length/3) <= unitLimit) {
    yield part
    return
  }
  const mid = 3 * Math.floor(part.indices.length / 6)
  yield* chunks(compact(part.indices.slice(0, mid), part.vertices))
  yield* chunks(compact(part.indices.slice(mid), part.vertices))
}

function oct(x: number, y: number, z: number): [number, number] {
  const sum = Math.abs(x) + Math.abs(y) + Math.abs(z)
  x /= sum
  y /= sum
  return z >= 0 ? [x,y] : [(1-Math.abs(y)) * (x < 0 ? -1 : 1), (1-Math.abs(x)) * (y < 0 ? -1 : 1)]
}

function invalidFaces(vertices: Vertex[], indices: ArrayLike<number>) {
  const bad = new Set<number>()
  const p = new Vector3(), ab = new Vector3(), ac = new Vector3()
  for (let i=0; i<indices.length; i+=3) {
    const a = vertices[indices[i]], b = vertices[indices[i+1]], c = vertices[indices[i+2]]
    const det = (b[12]-a[12])*(c[13]-a[13]) - (b[13]-a[13])*(c[12]-a[12])
    p.fromArray(a)
    const n = ab.fromArray(b).sub(p).cross(ac.fromArray(c).sub(p))
    if (!n.lengthSq()) continue
    if (det && [a,b,c].some(v => n.x*v[3]+n.y*v[4]+n.z*v[5] >= 0)) continue
    bad.add(indices[i]).add(indices[i+1]).add(indices[i+2])
  }
  return bad
}

function pack({ vertices, indices }: Part) {
  const data = new ArrayBuffer(byteLength(vertices.length, indices.length/3))
  const g = planes(data, vertices.length)
  const a = g.attributes
  const box = new Box3(), p = new Vector3()
  for (const v of vertices) box.expandByPoint(p.fromArray(v).divideScalar(step))
  const centre = box.getCenter(new Vector3()).round()
  const offset = centre.clone().multiplyScalar(step).toArray()
  vertices.forEach((v, i) => {
    const [, , , nx, ny, nz, ink, tone, fx, fy, fz, bend, s, t, r, green, b, u, w, tx, ty, tz, hand] = v
    p.fromArray(v).divideScalar(step).sub(centre)
    a.position.setXYZ(i, p.x, p.y, p.z)
    a.normalOct.setXY(i, ...oct(nx, ny, nz))
    a.inkTone.setXY(i, ink, Math.round(tone*255))
    a.flow.setXYZ(i, ...oct(fx, fy, fz), bend)
    a.strokeUv.setXY(i, s, t)
    a.color.setXYZ(i, r, green, b)
    a.uv.setXY(i, u, w)
    a.tangent.setXYZW(i, tx, ty, tz, hand)
  })
  g.index!.array.set(indices)
  const bounds = { min: box.min.multiplyScalar(step).toArray(), max: box.max.multiplyScalar(step).toArray() }
  return { data, bounds, offset, vertices: vertices.length, triangles: indices.length/3 }
}

export type WriteUnit = (name: string, data: ArrayBuffer) => { name: string; path: string; bytes: number }

export function bakeMesh(surface: Surface, levels: Lod[], write: WriteUnit): { name: string; position: Vec3; lods: Record<Lod,Chunk[]> } {
  const { coarse,...fine } = surface
  if (coarse) {
    const mesh = bakeMesh(fine,[0],write)
    for (const [i,geometry] of coarse.entries()) mesh.lods[i+1 as Lod] = bakeMesh({ ...fine,geometry },[0],write).lods[0]
    return mesh
  }
  const lods: Record<Lod, Chunk[]> = { 0: [], 1: [], 2: [], 3: [] }
  for (const cell of spatial(source(surface))) for (const part of chunks(cell)) {
    const { vertices, indices } = part
    for (const v of vertices) {
      for (let k=0; k<3; k++) v[k] = Math.round(v[k]/step)*step
      v[12] = Math.fround(v[12])
      v[13] = Math.fround(v[13])
    }
    if (invalidFaces(vertices, indices).size) throw new Error('Singular stroke chart or reversed face on ' + surface.name)
    const positions = new Float32Array(vertices.flatMap(v => v.slice(0, 3)))
    const attrs = new Float32Array(vertices.flatMap(v => [...v.slice(3, 6), v[12], v[13]]))
    const faces = new Uint32Array(indices)
    function simplify(level: Lod) {
      const target = 3 * Math.max(1, Math.floor(indices.length / 3 * [1, .5, .2, .07][level]))
      const locks = new Uint8Array(vertices.length)
      for (;;) {
        const [result] = MeshoptSimplifier.simplifyWithAttributes(
          faces, positions, 3, attrs, 5, [.4,.4,.4,.1,.1], locks, target, [0,.002,.005,.01][level],
          ['LockBorder', 'PreserveFolds'],
        )
        const bad = invalidFaces(vertices, result)
        if (!bad.size) return compact(result, vertices)
        // Preserve the original one-ring where a collapse flattened a chart or flipped a face.
        let changed = false
        for (let i=0; i<indices.length; i+=3) {
          const x = indices[i], y = indices[i+1], z = indices[i+2]
          if (!bad.has(x) && !bad.has(y) && !bad.has(z)) continue
          if (!locks[x] || !locks[y] || !locks[z]) changed = true
          locks[x] = locks[y] = locks[z] = 1
        }
        if (!changed) throw new Error('Invalid face at LOD' + level + ' on ' + surface.name)
      }
    }
    for (const level of levels) {
      const model = level ? simplify(level) : part
      const { data, ...chunk } = pack(model)
      const unit:Chunk = { ...write(surface.name, data), ...chunk }
      // Leaf sprays follow the woody core in increasing layer order.
      if (surface.name.startsWith('foliage-')) {
        unit.layers=[0,0,0,0]
        for (let i=0;i<model.indices.length;i+=3)
          for (let j=model.vertices[model.indices[i]][17];j<4;j++) unit.layers[j]+=3
      }
      lods[level].push(unit)
    }
  }
  return { name: surface.name, position: surface.position, lods }
}
