// A growing mesh. Vertices are shared only inside one smooth patch; patches meet at equal positions.
import { Vector3 } from 'three'
import { mix } from './sheet.ts'

export type Weights = Record<string, number>
export type Material = 'scales' | 'hide' | 'membrane' | 'rime' | 'claw' | 'eye'
export interface Vertex { p: Vector3; w: Weights; c: Vector3; n?: Vector3 }

/** Base colour (linear) and roughness. Vertex colours multiply it, so the brightest part of each sets the base. */
export const MATERIALS: Record<Material, [number[], number]> = {
  scales: [[0.17, 0.205, 0.245], 0.72], hide: [[0.232, 0.226, 0.22], 0.8], membrane: [[0.3, 0.275, 0.275], 0.78],
  rime: [[0.82, 0.9, 0.96], 0.4], claw: [[0.05, 0.05, 0.055], 0.35], eye: [[0.085, 0.05, 0.03], 0.08],
}
/** Slate that turns into hide with t, as a vertex colour of either material, so that they can meet without a border. */
export function tint(m: 'scales' | 'hide', value: number, t: number) {
  const [a, b, own] = [MATERIALS.scales[0], MATERIALS.hide[0], MATERIALS[m][0]]
  return new Vector3().fromArray(own.map((x, k) => Math.min(1, value * mix(a[k], b[k], t) / x)))
}

export const shade = (value: number, warm = 0) => new Vector3(value * (1 + warm), value, value * (1 - warm))
export function blend(a: Weights, b: Weights, t: number): Weights {
  const out: Weights = {}
  for (const k in a) out[k] = a[k] * (1 - t)
  for (const k in b) out[k] = (out[k] ?? 0) + b[k] * t
  return out
}

export class Mesh {
  vertices: Vertex[] = []
  faces: { v: [number, number, number]; m: Material }[] = []

  add(p: Vector3, w: Weights, c = shade(1), n?: Vector3) { return this.vertices.push({ p, w, c, n }) - 1 }
  copy(i: number, change: Partial<Vertex> = {}) { return this.vertices.push({ ...this.vertices[i], n: undefined, ...change }) - 1 }
  face(m: Material, a: number, b: number, c: number) { this.faces.push({ v: [a, b, c], m }) }
  quad(m: Material, a: number, b: number, c: number, d: number) {
    const p = [a, b, c, d].map(i => this.vertices[i].p)
    if (p[0].distanceToSquared(p[2]) <= p[1].distanceToSquared(p[3])) { this.face(m, a, b, c); this.face(m, a, c, d) }
    else { this.face(m, a, b, d); this.face(m, b, c, d) }
  }

  /** Open borders as closed rings of vertices, in the direction of their faces. */
  rings(from = 0, to = this.faces.length) {
    const key = (i: number) => this.vertices[i].p.toArray().map(x => Math.round(x * 2e4)).join()
    const edges = new Map<string, { a: number; b: number; ka: string; kb: string } | null>()
    for (const { v } of this.faces.slice(from, to)) for (let k = 0; k < 3; k++) {
      const a = v[k], b = v[(k + 1) % 3], ka = key(a), kb = key(b)
      if (ka === kb) continue
      if (edges.get(kb + '|' + ka)) edges.delete(kb + '|' + ka)
      else edges.set(ka + '|' + kb, { a, b, ka, kb })
    }
    const next = new Map([...edges.values()].map(e => [e!.ka, e!]))
    const rings: number[][] = []
    while (next.size) {
      const ring: number[] = []
      for (let e = next.values().next().value; e; e = next.get(e.kb)) { next.delete(e.ka); ring.push(e.a) }
      rings.push(ring)
    }
    return rings
  }

  /** Distance from the middle of a ring to a point. */
  away(ring: number[], p: Vector3) {
    return ring.reduce((s, i) => s.add(this.vertices[i].p), new Vector3()).divideScalar(ring.length).distanceTo(p)
  }

  /** Closes the gap between two open rings that belong to neighbouring patches; `dress` gives its colour and, if known, its normal. */
  bridge(m: Material, first: number[], second: number[], dress: (p: Vector3) => Partial<Vertex>) {
    const [a, b] = [first, second.toReversed()].map(ring => ring.map(i => this.copy(i, dress(this.vertices[i].p))))
    const at = (i: number) => this.vertices[i].p
    let start = 0
    b.forEach((v, i) => { if (at(v).distanceTo(at(a[0])) < at(b[start]).distanceTo(at(a[0]))) start = i })
    b.push(...b.splice(0, start))
    a.push(a[0]); b.push(b[0])
    for (let i = 0, j = 0; i < a.length - 1 || j < b.length - 1;) {
      const stepA = i < a.length - 1 ? at(a[i + 1]).distanceTo(at(b[j])) : Infinity
      const stepB = j < b.length - 1 ? at(b[j + 1]).distanceTo(at(a[i])) : Infinity
      if (stepA < stepB) this.face(m, a[i + 1], a[i++], b[j])
      else this.face(m, b[j], b[++j], a[i])
    }
  }

  /** Mirror image on the other side; bone names swap _L for _R. */
  mirror(fromFace: number) {
    const map = new Map<number, number>()
    const other = (i: number) => {
      if (!map.has(i)) {
        const v = this.vertices[i]
        if (Math.abs(v.p.x) < 1e-7) return i
        const flip = (q: Vector3) => new Vector3(-q.x, q.y, q.z)
        const w = Object.fromEntries(Object.entries(v.w).map(([k, x]) => [k.replace('_L', '_R'), x]))
        map.set(i, this.add(flip(v.p), w, v.c, v.n && flip(v.n)))
      }
      return map.get(i)!
    }
    for (const { v, m } of this.faces.slice(fromFace)) this.face(m, other(v[0]), other(v[2]), other(v[1]))
  }

  /** Angle-weighted normals inside each patch, where none were given. */
  normals() {
    const sum = this.vertices.map(() => new Vector3())
    for (const { v } of this.faces) {
      const p = v.map(i => this.vertices[i].p)
      const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize()
      v.forEach((i, k) => {
        const e = p[(k + 1) % 3].clone().sub(p[k]), f = p[(k + 2) % 3].clone().sub(p[k])
        sum[i].addScaledVector(n, e.lengthSq() && f.lengthSq() ? e.angleTo(f) : 0)
      })
    }
    this.vertices.forEach((v, i) => { v.n ??= sum[i].lengthSq() ? sum[i].normalize() : new Vector3(0, 1, 0) })
  }
}
