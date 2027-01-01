// A body as a list of soft shapes, and the way from there to a thin skinned mesh.
// Metres, front to +Z, the animal's left to +X. Only the left half is described; the right one is its mirror image.
import { MeshoptSimplifier } from 'meshoptimizer'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { gradient, polygonize, smin, type Field } from '../shantak/field.ts'
import { type Mesh, type Weights } from './mesh.ts'

await MeshoptSimplifier.ready
const deg = Math.PI / 180
export const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** x, y, z of the axis, then the reach above it (in front of it, on a limb running down), below it and to the side. */
export type Station = [x: number, y: number, z: number, up: number, down: number, wide: number]
/** Bones along a loft: each takes over from the one before at a station, within a number of stations. */
export type Chain = [bone: string, at?: number, within?: number][]
export interface Shape { d: Field; k: number; cut?: boolean; weights?: (x: number, y: number, z: number) => Weights; tag?: string }

const spline = (p: number[], q: number[], r: number[], s: number[], t: number) => q.map((_, i) =>
  0.5 * (2 * q[i] + (r[i] - p[i]) * t + (2 * p[i] - 5 * q[i] + 4 * r[i] - s[i]) * t * t + (3 * q[i] - p[i] - 3 * r[i] + s[i]) * t ** 3))

export class Loft {
  rows: number[][] = []
  lo = [Infinity, Infinity, Infinity]
  hi = [-Infinity, -Infinity, -Infinity]
  fine = 5
  stations: Station[]
  constructor(stations: Station[]) {
    this.stations = stations
    const at = (i: number) => stations[Math.min(stations.length - 1, Math.max(0, i))]
    for (let i = 0; i < stations.length - 1; i++) for (let s = 0; s < this.fine; s++) this.rows.push(spline(at(i - 1), at(i), at(i + 1), at(i + 2), s / this.fine))
    this.rows.push([...at(stations.length - 1)])
    this.rows.forEach((r, i) => {
      const a = this.rows[Math.max(0, i - 1)], b = this.rows[Math.min(this.rows.length - 1, i + 1)], l = Math.hypot(b[1] - a[1], b[2] - a[2])
      r.push((b[1] - a[1]) / l, (b[2] - a[2]) / l)
      const reach = Math.max(r[3], r[4], r[5])
      for (let k = 0; k < 3; k++) { this.lo[k] = Math.min(this.lo[k], r[k] - reach); this.hi[k] = Math.max(this.hi[k], r[k] + reach) }
    })
  }
  /** Values of the table at a station, between stations if need be. */
  at(s: number) {
    const f = Math.min(this.rows.length - 1.001, Math.max(0, s * this.fine)), i = Math.floor(f)
    return this.rows[i].map((v, k) => mix(v, this.rows[i + 1][k], f - i))
  }
  /** Nearest place on the axis, in stations. */
  nearest(x: number, y: number, z: number) {
    let best = Infinity, where = 0
    for (let i = 0; i < this.rows.length - 1; i++) {
      const a = this.rows[i], b = this.rows[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
      const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)))
      const ex = x - a[0] - t * dx, ey = y - a[1] - t * dy, ez = z - a[2] - t * dz, d = ex * ex + ey * ey + ez * ez
      if (d < best) { best = d; where = i + t }
    }
    return where / this.fine
  }
  d: Field = (x, y, z) => {
    const ox = Math.max(this.lo[0] - x, 0, x - this.hi[0]), oy = Math.max(this.lo[1] - y, 0, y - this.hi[1]), oz = Math.max(this.lo[2] - z, 0, z - this.hi[2])
    const outside = Math.sqrt(ox * ox + oy * oy + oz * oz)
    if (outside > 0.25) return outside
    const f = this.nearest(x, y, z) * this.fine, i = Math.min(this.rows.length - 2, Math.floor(f)), t = f - i, a = this.rows[i], b = this.rows[i + 1]
    const m = (k: number) => a[k] + (b[k] - a[k]) * t
    const ty = m(6), tz = m(7), py = y - m(1), pz = z - m(2), u = x - m(0), v = py * tz - pz * ty, o = f <= 0 || f >= this.rows.length - 1 ? py * ty + pz * tz : 0
    const r = v > 0 ? m(3) : m(4), w = m(5), c = Math.min(r, w)
    const k0 = Math.sqrt((u / w) ** 2 + (v / r) ** 2 + (o / c) ** 2), k1 = Math.sqrt((u / w / w) ** 2 + (v / r / r) ** 2 + (o / c / c) ** 2)
    return k1 ? k0 * (k0 - 1) / k1 : -c
  }
  weights(chain: Chain) {
    return (x: number, y: number, z: number) => {
      const s = this.nearest(x, y, z), out: Weights = {}
      let left = 1
      for (let i = chain.length - 1; i > 0; i--) {
        const [bone, at, within = 0.5] = chain[i], w = left * step(at! - within, at! + within, s)
        if (w > 0) out[bone] = w
        left -= w
      }
      if (left > 0) out[chain[0][0]] = left
      return out
    }
  }
}

export class Body {
  shapes: Shape[] = []
  frame = new Matrix4()

  loft(stations: Station[], k: number, chain?: Chain, tag?: string) {
    const loft = new Loft(stations)
    this.shapes.push({ d: loft.d, k, weights: chain && loft.weights(chain), tag })
    return loft
  }
  /** The frame may enlarge. */
  size() { const e = this.frame.elements; return Math.hypot(e[0], e[1], e[2]) }
  /** Ellipsoid; turned by degrees about x, y, z. */
  egg(c: number[], r: number[], k: number, [tx = 0, ty = 0, tz = 0]: number[] = [], more: Partial<Shape> = {}) {
    const q = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), tx * deg)
      .premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), ty * deg)).premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), tz * deg))
    const m = new Matrix4().multiplyMatrices(this.frame, new Matrix4().compose(new Vector3(...c), q, new Vector3(1, 1, 1))).invert().elements
    const [a, b, e] = r, small = Math.min(...r), size = this.size()
    this.shapes.push({
      k, ...more, d: (x, y, z) => {
        const px = m[0] * x + m[4] * y + m[8] * z + m[12], py = m[1] * x + m[5] * y + m[9] * z + m[13], pz = m[2] * x + m[6] * y + m[10] * z + m[14]
        const k0 = Math.sqrt((px / a) ** 2 + (py / b) ** 2 + (pz / e) ** 2), k1 = Math.sqrt((px / a / a) ** 2 + (py / b / b) ** 2 + (pz / e / e) ** 2)
        return (k1 ? k0 * (k0 - 1) / k1 : -small) * size
      },
    })
  }
  rod(a: number[], b: number[], from: number, to: number, k: number, more: Partial<Shape> = {}) {
    const r1 = from * this.size(), r2 = to * this.size()
    const [p, q] = [a, b].map(v => new Vector3(...v).applyMatrix4(this.frame)), d = q.clone().sub(p), l = d.lengthSq()
    this.shapes.push({
      k, ...more, d: (x, y, z) => {
        const px = x - p.x, py = y - p.y, pz = z - p.z, t = Math.min(1, Math.max(0, (px * d.x + py * d.y + pz * d.z) / l))
        const ex = px - t * d.x, ey = py - t * d.y, ez = pz - t * d.z
        return Math.sqrt(ex * ex + ey * ey + ez * ez) - (r1 + (r2 - r1) * t)
      },
    })
  }

  d: Field = (x, y, z) => {
    let out = 1e3
    const ax = Math.abs(x)
    for (const s of this.shapes) {
      const d = s.d(ax, y, z)
      out = s.cut ? -smin(-out, d, s.k) : smin(out, d, s.k)
    }
    return out
  }
  /** Distance to the shapes with one tag alone, or to those without any. */
  only(tag?: string): Field {
    const own = this.shapes.filter(s => s.tag === tag && !s.cut)
    return (x, y, z) => own.reduce((m, s) => smin(m, s.d(Math.abs(x), y, z), s.k), 1e3)
  }
  normal(p: Vector3, e = 0.006) { const [x, y, z] = gradient(this.d, p.x, p.y, p.z, e); return new Vector3(x, y, z) }

  /** Bones by nearness of their shapes; `soft` is the width of the passage between shapes in metres. */
  weights(p: Vector3, soft = 0.03): Weights {
    const own = this.shapes.filter(s => s.weights), d = own.map(s => s.d(Math.abs(p.x), p.y, p.z)), least = Math.min(...d), out: Weights = {}
    own.forEach((s, i) => {
      const share = Math.exp(-(d[i] - least) / soft)
      if (share < 0.02) return
      for (const [bone, w] of Object.entries(s.weights!(Math.abs(p.x), p.y, p.z))) out[bone] = (out[bone] ?? 0) + w * share
    })
    const sum = Object.values(out).reduce((a, b) => a + b, 0)
    return Object.fromEntries(Object.entries(out).map(([bone, w]) => [p.x < 0 ? bone.replace('_L', '_R') : bone, w / sum]))
  }

  /** Goes from far outside towards `from` against `way` and stops `off` metres above the skin. */
  cast(from: Vector3, way: Vector3, off = 0, far = 1.2) {
    const w = way.clone().normalize(), p = from.clone().addScaledVector(w, far)
    for (let i = 0; i < 80; i++) {
      const d = this.d(p.x, p.y, p.z) - off
      if (Math.abs(d) < 3e-4) break
      p.addScaledVector(w, -d * 0.8)
    }
    return p
  }
}

/** Points for a cloth over a body, u from hem to hem and v across, lifted until its cells clear the skin. */
export function drape(body: Body, rows: number, columns: number, place: (u: number, v: number) => Vector3, off: number) {
  const points = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: columns + 1 }, (_, j) => place(i / rows, j / columns))), out = points.map(r => r.map(p => body.normal(p, 0.05)))
  for (let round = 0; round < 3; round++) for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) {
    const cell = [[i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]], middle = cell.reduce((m, [a, b]) => m.addScaledVector(points[a][b], 0.25), new Vector3())
    const short = off - body.d(middle.x, middle.y, middle.z)
    if (short > 0) for (const [a, b] of cell) points[a][b].addScaledVector(out[a][b], short * 0.6)
  }
  return { points, out }
}

export interface Zone { material: string; colour: (p: Vector3, n: Vector3) => Vector3 }
export interface SkinOptions {
  lo: number[]; hi: number[]; cell: number; triangles: number
  /** Above 1 keeps more triangles near a point. */
  care: Field
  /** The skin is cut along the zeros of these; bit i of a zone's number tells whether cut i is negative there. */
  cuts: Field[]
  zone: (bits: number) => Zone
  soft?: number
}

/** The skin of the whole body: left half made, thinned and mirrored. */
export function skin(mesh: Mesh, body: Body, o: SkinOptions) {
  const raw = polygonize((a, b, c) => body.d(c, b, a), [o.lo[2], o.lo[1], 0], [o.hi[2], o.hi[1], o.hi[0]], o.cell, true)
  let position = [...raw.position], faces: { v: number[]; bits: number }[] = []
  for (let i = 0; i < position.length; i += 3) [position[i], position[i + 2]] = [position[i + 2], position[i]]
  for (let t = 0; t < raw.index.length; t += 3) faces.push({ v: [raw.index[t], raw.index[t + 2], raw.index[t + 1]], bits: 0 })
  o.cuts.forEach((cut, bit) => {
    const count = position.length / 3, side = Array.from({ length: count }, (_, i) => cut(position[i * 3], position[i * 3 + 1], position[i * 3 + 2])), made = new Map<string, number>(), next: typeof faces = []
    const between = (a: number, b: number) => {
      const [p, q] = a < b ? [a, b] : [b, a], key = p + ',' + q
      if (!made.has(key)) {
        const t = side[p] / (side[p] - side[q])
        made.set(key, position.length / 3)
        for (let k = 0; k < 3; k++) position.push(mix(position[p * 3 + k], position[q * 3 + k], t))
      }
      return made.get(key)!
    }
    for (const { v, bits } of faces) {
      const parts: number[][] = [[], []]
      v.forEach((a, k) => {
        const b = v[(k + 1) % 3], s = side[a] < 0 ? 1 : 0, r = side[b] < 0 ? 1 : 0
        parts[s].push(a)
        if (s !== r) { const m = between(a, b); parts[0].push(m); parts[1].push(m) }
      })
      parts.forEach((ring, s) => { for (let k = 1; k + 1 < ring.length; k++) next.push({ v: [ring[0], ring[k], ring[k + 1]], bits: bits | s << bit }) })
    }
    faces = next
  })

  // one vertex for each place and zone, so that the simplifier treats borders of zones as seams
  const ids = new Map<string, number>(), from: { i: number; bits: number }[] = []
  const index = faces.flatMap(({ v, bits }) => v.map(i => {
    const key = i + ',' + bits
    if (!ids.has(key)) { ids.set(key, from.length); from.push({ i, bits }) }
    return ids.get(key)!
  }))
  const place = Float32Array.from(from.flatMap(({ i }) => position.slice(i * 3, i * 3 + 3))), normal = new Float32Array(place.length)
  for (let i = 0; i < from.length; i++) {
    const p = [place[i * 3], place[i * 3 + 1], place[i * 3 + 2]] as const, g = gradient(body.d, ...p, o.cell * 0.7), c = o.care(...p)
    for (let k = 0; k < 3; k++) normal[i * 3 + k] = g[k] * c
  }
  const [thin] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(index), place, 3, normal, 3, [0.5, 0.5, 0.5], null, Math.round(o.triangles / 2) * 3, 1, ['Regularize'])
  const first = mesh.faces.length, map = new Map<number, number>()
  const vertex = (i: number) => {
    if (!map.has(i)) {
      const p = new Vector3(place[i * 3], place[i * 3 + 1], place[i * 3 + 2]), n = body.normal(p, o.cell * 0.7)
      if (p.x < 1e-6) { p.x = 0; n.x = 0; n.normalize() }
      map.set(i, mesh.add(p, body.weights(p, o.soft), o.zone(from[i].bits).colour(p, n), n))
    }
    return map.get(i)!
  }
  for (let t = 0; t < thin.length; t += 3) mesh.face(o.zone(from[thin[t]].bits).material, vertex(thin[t]), vertex(thin[t + 1]), vertex(thin[t + 2]))
  mesh.mirror(first)
}
