// A growing mesh and the few things that are made by hand rather than from a field: locks, straps, tubes, cloth, ears, hooves.
import { Quaternion, Vector3 } from 'three'

export type Weights = Record<string, number>
export interface Vertex { p: Vector3; w: Weights; c: Vector3; n?: Vector3 }
export type Dress = (p: Vector3) => Weights
export const v3 = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export const shade = (value: number, warm = 0) => v3(value * (1 + warm), value, value * (1 - warm))
export const to = (bone: string): Dress => () => ({ [bone]: 1 })

/** Seeded numbers from 0 to 1. */
export function random(seed: number) {
  return () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
}
/** Points on a Catmull-Rom curve through the given ones. */
export function curve(points: Vector3[], count: number) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const f = Math.min(points.length - 1 - 1e-6, i / count * (points.length - 1)), k = Math.floor(f), t = f - k
    const [p, q, r, s] = [-1, 0, 1, 2].map(o => points[Math.min(points.length - 1, Math.max(0, k + o))])
    return v3().addScaledVector(q, 2).addScaledVector(r.clone().sub(p), t).addScaledVector(p.clone().multiplyScalar(2).addScaledVector(q, -5).addScaledVector(r, 4).sub(s), t * t)
      .addScaledVector(q.clone().multiplyScalar(3).sub(p).addScaledVector(r, -3).add(s), t ** 3).multiplyScalar(0.5)
  })
}
const tangent = (path: Vector3[], i: number, closed = false) => {
  const n = path.length
  return (closed ? path[(i + 1) % n].clone().sub(path[(i + n - 1) % n]) : path[Math.min(n - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)])).normalize()
}

export class Mesh {
  vertices: Vertex[] = []
  faces: { v: [number, number, number]; m: string }[] = []

  add(p: Vector3, w: Weights, c = shade(1), n?: Vector3) { return this.vertices.push({ p, w, c, n }) - 1 }
  face(m: string, a: number, b: number, c: number) {
    const [p, q, r] = [a, b, c].map(i => this.vertices[i].p)
    if (q.clone().sub(p).cross(r.clone().sub(p)).lengthSq() > 1e-14) this.faces.push({ v: [a, b, c], m })
  }
  quad(m: string, a: number, b: number, c: number, d: number) {
    const p = [a, b, c, d].map(i => this.vertices[i].p)
    if (p[0].distanceToSquared(p[2]) <= p[1].distanceToSquared(p[3])) { this.face(m, a, b, c); this.face(m, a, c, d) }
    else { this.face(m, a, b, d); this.face(m, b, c, d) }
  }
  /** Rows of vertices joined by quads; the face looks along (next in row) x (next row). */
  weave(m: string, rows: number[][], closed = false) {
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < rows[i].length - (closed ? 0 : 1); j++) {
      const k = (j + 1) % rows[i].length
      this.quad(m, rows[i][j], rows[i][k], rows[i + 1][k], rows[i + 1][j])
    }
  }

  /** Mirror image on the other side; bone names swap _L for _R. */
  mirror(fromFace: number) {
    const map = new Map<number, number>(), flip = (q: Vector3) => v3(-q.x, q.y, q.z)
    const other = (i: number) => {
      if (!map.has(i)) {
        const v = this.vertices[i]
        const w = Object.fromEntries(Object.entries(v.w).map(([k, x]) => [k.replace('_L', '_R'), x]))
        map.set(i, Math.abs(v.p.x) < 1e-7 && v.n && Math.abs(v.n.x) < 1e-7 ? i : this.add(flip(v.p), w, v.c, v.n && flip(v.n)))
      }
      return map.get(i)!
    }
    for (const { v, m } of this.faces.slice(fromFace)) this.face(m, other(v[0]), other(v[2]), other(v[1]))
  }
  /** Moves the faces made since then to the other side. */
  mirrorOnly(fromFace: number) { const own = this.faces.length - fromFace; this.mirror(fromFace); this.faces.splice(fromFace, own) }
  both(make: () => void) { const f = this.faces.length; make(); this.mirror(f) }

  /** Angle-weighted normals inside each patch, where none were given. */
  normals() {
    const sum = this.vertices.map(() => v3())
    for (const { v } of this.faces) {
      const p = v.map(i => this.vertices[i].p), n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize()
      v.forEach((i, k) => sum[i].addScaledVector(n, p[(k + 1) % 3].clone().sub(p[k]).angleTo(p[(k + 2) % 3].clone().sub(p[k]))))
    }
    this.vertices.forEach((v, i) => { v.n ??= sum[i].lengthSq() ? sum[i].normalize() : v3(0, 1, 0) })
  }

  /** Round or oval tube. `size` gives the half widths along `side` and across it. Ends are drawn to a point, or left open where they are sunk. */
  tube(m: string, path: Vector3[], size: (t: number) => [number, number], sides: number, dress: Dress, o: { colour?: (t: number, a: number) => Vector3; side?: Vector3; start?: boolean; end?: boolean; closed?: boolean } = {}) {
    const n = path.length, rows: number[][] = []
    let side = o.side ?? (Math.abs(tangent(path, 0).y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0).cross(tangent(path, 0)))
    const count = o.closed ? n + 1 : n
    const firstSide = side.clone()
    for (let i = 0; i < count; i++) {
      const at = path[i % n], way = tangent(path, i % n, o.closed)
      side = (o.closed && i === n ? firstSide.clone() : side).addScaledVector(way, -side.dot(way)).normalize()
      const up = way.clone().cross(side), t = i / (count - 1), [a, b] = size(t)
      rows.push(Array.from({ length: sides }, (_, j) => {
        const f = j / sides * 2 * Math.PI
        const p = at.clone().addScaledVector(side, Math.cos(f) * a).addScaledVector(up, Math.sin(f) * b)
        return this.add(p, dress(p), o.colour?.(t, f))
      }))
    }
    this.weave(m, rows, true)
    const cap = (row: number[], flip: boolean) => {
      for (let j = 1; j + 1 < sides; j++) flip ? this.face(m, row[0], row[j + 1], row[j]) : this.face(m, row[0], row[j], row[j + 1])
    }
    if (o.start) cap(rows[0], true)
    if (o.end) cap(rows[count - 1], false)
  }

  /** Flat band along points on a skin, edges sunk into it. `out` are the normals of the skin. */
  strap(m: string, path: Vector3[], out: Vector3[], width: number, thick: number, dress: Dress, o: { closed?: boolean; colour?: (t: number) => Vector3; sink?: number } = {}) {
    const n = path.length, rows = Array.from({ length: o.closed ? n + 1 : n }, (_, i) => {
      const k = i % n, across = out[k].clone().cross(tangent(path, k, o.closed)).normalize()
      return ([[-1, -(o.sink ?? thick)], [-0.8, thick], [0.8, thick], [1, -(o.sink ?? thick)]] as const).map(([a, h]) => {
        const p = path[k].clone().addScaledVector(across, a * width / 2).addScaledVector(out[k], h)
        return this.add(p, dress(path[k]), o.colour?.(i / n))
      })
    })
    this.weave(m, rows.map(r => r.toReversed()))
  }

  /** Cloth over a skin: a grid of points with normals, `thick` above them, its hem folded down to the skin. Every cell has one colour. */
  cloth(m: string, points: Vector3[][], out: Vector3[][], thick: number, dress: Dress, colour: (u: number, v: number) => Vector3, sink = 0.012) {
    const nu = points.length - 1, nv = points[0].length - 1, made = new Map<string, number>()
    const at = (i: number, j: number, c: Vector3, h: number, n?: Vector3) => {
      const key = [i, j, h, n ? 1 : 0, ...c.toArray()].join()
      if (!made.has(key)) made.set(key, this.add(points[i][j].clone().addScaledVector(out[i][j], h), dress(points[i][j]), c, n))
      return made.get(key)!
    }
    const cell = (i: number, j: number) => colour((i + 0.5) / nu, (j + 0.5) / nv)
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const c = cell(i, j), v = ([[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]] as const).map(([a, b]) => at(a, b, c, thick, out[a][b]))
      this.quad(m, v[0], v[1], v[2], v[3])
    }
    const hem = (a: [number, number], b: [number, number], c: Vector3) => this.quad(m, at(...a, c, -sink), at(...b, c, -sink), at(...b, c, thick), at(...a, c, thick))
    for (let j = 0; j < nv; j++) { hem([0, j], [0, j + 1], cell(0, j)); hem([nu, j + 1], [nu, j], cell(nu - 1, j)) }
    for (let i = 0; i < nu; i++) { hem([i + 1, 0], [i, 0], cell(i, 0)); hem([i, nv], [i + 1, nv], cell(i, nv - 1)) }
  }

  /** Tassel hanging from a point. */
  tassel(m: string, at: Vector3, long: number, dress: Dress, colour = shade(1), sides = 5) {
    const w = dress(at)
    this.turned(m, at.clone().add(v3(0, -long, 0)), v3(0, 1, 0), [[long * 0.2, 0], [long * 0.17, long * 0.45], [long * 0.09, long * 0.66], [long * 0.13, long * 0.8], [long * 0.02, long]], sides, () => w, colour)
  }

  /** Lock of hair along a path: a ridge between two edges, pointed at the end. `out` looks away from the skin. */
  lock(m: string, path: Vector3[], out: Vector3[], width: (t: number) => number, thick: (t: number) => number, dress: Dress, colour: (t: number) => Vector3, back = false) {
    const n = path.length, front: number[][] = [], behind: number[][] = []
    for (let i = 0; i < n - 1; i++) {
      const t = i / (n - 1), across = out[i].clone().cross(tangent(path, i)).normalize(), w = width(t) / 2, h = thick(t), c = colour(t), at = dress(path[i])
      const l = path[i].clone().addScaledVector(across, w), r = path[i].clone().addScaledVector(across, -w), ridge = path[i].clone().addScaledVector(out[i], h)
      front.push([l, ridge, r].map((p, k) => this.add(p, at, k === 1 ? c : c.clone().multiplyScalar(0.72), out[i].clone().addScaledVector(across, (1 - k) * 1.1).normalize())))
      if (back) behind.push([r, l].map(p => this.add(p, at, c.clone().multiplyScalar(0.5))))
    }
    this.weave(m, front)
    this.weave(m, behind)
    const last = path[n - 1], tip = this.add(last, dress(last), colour(1), out[n - 1].clone()), e = front[n - 2]
    this.face(m, e[0], e[1], tip); this.face(m, e[1], e[2], tip)
    if (back) this.face(m, behind[n - 2][0], behind[n - 2][1], this.add(last, dress(last), colour(1).multiplyScalar(0.5)))
  }

  /** Ear from base to tip, hollow on the side it faces. */
  ear(base: Vector3, tip: Vector3, face: Vector3, width: number, dress: Dress, inner: Vector3, outer: Vector3, o: { rows?: number; broad?: number; deep?: number; droop?: Vector3 } = {}) {
    const rows = o.rows ?? 4, way = tip.clone().sub(base), f = face.clone().addScaledVector(way, -face.dot(way) / way.lengthSq()).normalize(), across = way.clone().normalize().cross(f), broad = o.broad ?? 0.4, deep = o.deep ?? 0.5
    const make = (inside: boolean) => Array.from({ length: rows }, (_, i) => {
      const t = i / rows, w = width / 2 * (t < broad ? 0.62 + 0.38 * Math.sin(t / broad * Math.PI / 2) : Math.cos((t - broad) / (1 - broad) * Math.PI / 2) ** 0.8)
      const at = base.clone().addScaledVector(way, t).addScaledVector(o.droop ?? v3(), t * t)
      return [-1, -0.55, 0.55, 1].map(a => {
        const back = (1 - a * a) * deep * w * 2 * (inside ? 0.45 : 1) * (1 - 0.4 * t)
        const p = at.clone().addScaledVector(across, a * w).addScaledVector(f, -back)
        return this.add(p, dress(p), (inside ? inner : outer).clone().multiplyScalar(inside ? 0.6 + 0.4 * t : 1))
      })
    })
    const end = tip.clone().add(o.droop ?? v3())
    const front = make(true), back = make(false).map(r => r.toReversed())
    for (const side of [front, back]) {
      this.weave('hide', side)
      const point = this.add(end, dress(end), (side === front ? inner : outer).clone())
      for (let j = 0; j < 3; j++) this.face('hide', side[rows - 1][j], side[rows - 1][j + 1], point)
    }
  }

  /** Dome of an eye that looks along `way`. */
  eye(at: Vector3, way: Vector3, r: number, bone: string, colour = shade(1), sides = 7, m = 'eye') {
    const f = way.clone().normalize(), side = v3(0, 1, 0).cross(f).normalize(), up = f.clone().cross(side), w = { [bone]: 1 }
    const rows = [[1.62, 1], [0.8, 1]].map(([a]) => Array.from({ length: sides }, (_, j) => {
      const b = j / sides * 2 * Math.PI, n = f.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a) * Math.cos(b)).addScaledVector(up, Math.sin(a) * Math.sin(b))
      return this.add(at.clone().addScaledVector(n, r), w, colour, n)
    }))
    this.weave(m, rows, true)
    const top = this.add(at.clone().addScaledVector(f, r), w, colour, f)
    for (let j = 0; j < sides; j++) this.face(m, rows[1][j], rows[1][(j + 1) % sides], top)
  }

  /** Horn shoe standing on the ground round (x, z). The outline is given in half widths, heel at the back. */
  hoof(at: Vector3, outline: [number, number][], height: number, top: number, back: number, dress: Dress, colour: Vector3, m = 'hoof') {
    // walls: ground, just under the crown, crown drawn in
    const ring = (k: number, y: number, dz: number) => outline.map(([x, z]) => { const p = v3(at.x + x * k, at.y + y, at.z + z * k + dz); return this.add(p, dress(p), colour) })
    this.weave(m, [ring(1, 0, 0), ring(top, height, -back), ring(top * 0.7, height * 1.12, -back)], true)
    const sole = ring(1, 0, 0)
    for (let j = 1; j + 1 < sole.length; j++) this.face(m, sole[0], sole[j + 1], sole[j])
  }

  /** Turned solid: rows of [radius, height] along an axis. */
  turned(m: string, at: Vector3, axis: Vector3, profile: [number, number][], sides: number, dress: Dress, colour = shade(1)) {
    const q = new Quaternion().setFromUnitVectors(v3(0, 1, 0), axis.clone().normalize())
    const rows = profile.map(([r, h]) => Array.from({ length: sides }, (_, j) => {
      const a = j / sides * 2 * Math.PI, p = v3(Math.sin(a) * r, h, Math.cos(a) * r).applyQuaternion(q).add(at)
      return this.add(p, dress(p), colour)
    }))
    this.weave(m, rows, true)
  }
}
