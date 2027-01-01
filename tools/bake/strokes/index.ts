import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Vector2, Vector3 } from 'three'
import type { Vec3 } from '../../../src/core/frames.ts'
import { step, strokePeriod } from '../../../src/core/mesh.ts'

export type Field = 'curvature' | { axis: Vec3 } | { strata: Vec3 }
  | ((position: Vector3, normal: Vector3) => Vector3)

interface Face {
  offset: number
  indices: number[]
  normal: Vector3
  neighbours: Face[]
  visited: boolean
}

function tangent(axis: Vector3, n: Vector3) {
  const d = axis.clone().projectOnPlane(n)
  if (d.lengthSq() < 1e-8) d.set(Math.abs(n.x)<.8 ? 1 : 0,0,Math.abs(n.x)<.8 ? 0 : 1).projectOnPlane(n)
  return d.normalize()
}

// U runs along the cut, V across it. Call once before ctx.mesh() so the
// simplifier retains the same samples and locks chart boundaries at every LOD.
export function strokes(g: BufferGeometry, field: Field = 'curvature') {
  const a = g.attributes
  const range = Array.from({ length: a.position.count }, (_,i) => i)
  const points = range.map(i => new Vector3().fromBufferAttribute(a.position,i).divideScalar(step).round().multiplyScalar(step))
  const normals = range.map(i => new Vector3().fromBufferAttribute(a.normal,i).normalize())
  const rings = range.map(() => new Set<number>())
  const faces: Face[] = []
  const edges = new Map<number,Face>()
  const weld = new Map<string,number>()
  const ids = points.map((p,i) => {
    const key = p.toArray().join()
    if (!weld.has(key)) weld.set(key,i)
    return weld.get(key)!
  })
  const input = g.index?.array ?? range
  for (let i=0; i<input.length; i+=3) {
    const indices = [input[i],input[i+1],input[i+2]]
    const [p,q,r] = indices.map(j => points[j])
    const normal = q.clone().sub(p).cross(r.clone().sub(p)).normalize()
    if (!normal.lengthSq()) continue
    const face: Face = { offset: faces.length*3, indices, normal, neighbours: [], visited: false }
    faces.push(face)
    for (let j=0; j<3; j++) {
      const x = indices[j], y = indices[(j+1)%3]
      rings[x].add(y)
      rings[y].add(x)
      const key = Math.min(ids[x],ids[y])*range.length + Math.max(ids[x],ids[y])
      const other = edges.get(key)
      if (other) {
        face.neighbours.push(other)
        other.neighbours.push(face)
      }
      edges.set(key,face)
    }
  }

  const flow = range.map(i => {
    const p = points[i], n = normals[i]
    const u = tangent(new Vector3(0,1,0),n), v = n.clone().cross(u)
    let xx = 0, xy = 0, yy = 0, k = 0
    for (const j of rings[i]) {
      const dp = points[j].clone().sub(p), dn = normals[j].clone().sub(n)
      const x = dn.dot(u), y = dn.dot(v), r2 = dp.lengthSq()
      xx += x*x/r2
      xy += x*y/r2
      yy += y*y/r2
      k += dn.dot(dp)/r2
    }
    let axis: Vector3
    if (field === 'curvature') {
      // Principal axis of the variation of normals in the tangent plane.
      const angle = .5*Math.atan2(2*xy,xx-yy)
      axis = u.multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle))
    } else if (typeof field === 'function') axis = field(p.clone(),n.clone())
    else if ('axis' in field) axis = new Vector3(...field.axis)
    else axis = new Vector3(...field.strata).cross(n)
    return { t: tangent(axis,n), k: Math.tanh(k/rings[i].size) }
  })

  const source: number[] = [], uv: number[] = [], vectors: number[] = []
  const indices = new Uint32Array(3*faces.length)
  const seam = new Map<number,Vector2>()
  // Exposed faces grow first so the last strips close underneath.
  for (const root of faces.sort((a,b) => b.normal.y-a.normal.y)) {
    if (root.visited) continue
    const patch = [root], vertices = new Set<number>()
    root.visited = true
    const u = tangent(flow[root.indices[0]].t,root.normal)
    const v = root.normal.clone().cross(u)
    for (const f of patch) {
      for (const j of f.indices) vertices.add(j)
      for (const next of f.neighbours) {
        if (next.visited || f.normal.dot(next.normal)<.72 || root.normal.dot(next.normal)<.48) continue
        next.visited = true
        patch.push(next)
      }
    }
    const coords = new Map<number,Vector2>()
    const gradients = new Map<number,Vector3>()
    for (const i of vertices) {
      const t = flow[i].t.clone()
      if (t.dot(u)<0) t.negate()
      gradients.set(i,t)
      coords.set(i,new Vector2(points[i].dot(u),points[i].dot(v)))
    }
    // Relax the projection toward edge integrals without folding the chart.
    const trial = new Map<number,Vector2>()
    function folded() {
      return patch.some(f => {
        const [a,b,c] = f.indices.map(i => trial.get(i)!)
        return (b.x-a.x)*(c.y-a.y) <= (b.y-a.y)*(c.x-a.x)
      })
    }
    for (let pass=0; pass<6; pass++) {
      for (const [i,t] of gradients) {
        const b = normals[i].clone().cross(t)
        const sum = new Vector2()
        let count = 0
        for (const j of rings[i]) {
          if (!vertices.has(j)) continue
          const d = points[i].clone().sub(points[j])
          sum.add(coords.get(j)!).add(new Vector2(d.dot(t),d.dot(b)))
          count++
        }
        trial.set(i,coords.get(i)!.clone().lerp(sum.divideScalar(count),.5))
      }
      if (folded()) break
      for (const [j,p] of trial) coords.set(j,p)
    }
    // Match the shared phase modulo the reference period. Prefer exact seam
    // constraints, relaxing them only when they invert a triangle.
    const shift = new Vector2()
    let count = 0
    for (const [i,p] of coords) {
      const shared = seam.get(ids[i])
      if (!shared) continue
      shift.add(shared).sub(p)
      count++
    }
    if (count) {
      shift.divideScalar(count)
      shift.sub(shift.clone().divideScalar(strokePeriod).round().multiplyScalar(strokePeriod))
    }
    for (const [i,p] of coords) {
      p.add(shift)
      const match = p.clone()
      const shared = seam.get(ids[i])
      if (shared) match.sub(shared).divideScalar(strokePeriod).round().multiplyScalar(strokePeriod).add(shared)
      trial.set(i,match)
    }
    for (let n=0; n<5 && folded(); n++)
      for (const [j,p] of trial) p.lerp(coords.get(j)!,.5)
    if (!folded()) for (const [i,p] of trial) coords.set(i,p)
    const local = new Map<number,number>()
    for (const [i,p] of coords) {
      if (!seam.has(ids[i])) seam.set(ids[i],p)
      local.set(i,source.length)
      source.push(i)
      uv.push(p.x,p.y)
      vectors.push(...gradients.get(i)!,flow[i].k)
    }
    for (const f of patch) indices.set(f.indices.map(i => local.get(i)!),f.offset)
  }
  const result = new BufferGeometry()
  for (const [key,attr] of Object.entries(a)) {
    const ArrayType = attr.array.constructor as typeof Float32Array
    const plane = new BufferAttribute(new ArrayType(source.length*attr.itemSize),
      attr.itemSize,attr.normalized)
    source.forEach((j,i) => {
      for (let c=0; c<attr.itemSize; c++) plane.setComponent(i,c,attr.getComponent(j,c))
    })
    result.setAttribute(key,plane)
  }
  result.setIndex(new BufferAttribute(indices,1))
  result.setAttribute('flow',new Float32BufferAttribute(vectors,4))
  result.setAttribute('strokeUv',new Float32BufferAttribute(uv,2))
  return result
}
