// Cloth cut from flat patterns and dropped on the body: positions, rest lengths, gravity, wind, friction.
import { Vector3 } from 'three'
import { clamp, type Field, type P } from './sdf.ts'

/** A moving round limb. */
export interface Rod { a: Vector3; b: Vector3; r1: number; r2: number }
export interface Hold { i: number; at: P | ((t: number) => Vector3); strength?: number }
export interface Air { wind?: (x: number, y: number, z: number, t: number) => P; gravity?: number; drag?: number }

export class Cloth {
  p: Float64Array; was: Float64Array; free: Float64Array
  index: number[] = []
  private links: number[] = []; private rests: number[] = []; private give: number[] = []
  /** Rows held to the body like a belt: vertex, height, clearance. */
  belt: { i: number; y: number; gap: number }[] = []
  /** The floor from which the heights of the belt are measured, if the body moves. */
  level?: (t: number) => { at: Vector3; up: Vector3 }
  holds: Hold[] = []
  /** Edges that lie against the skin. */
  cling: number[] = []
  /** Where each vertex lies on the flat cloth. */
  flat: number[][]
  gap = 0.008
  spacing: number

  /** `own`: rest lengths are those of the flat pattern, whatever its shape, instead of the spacing. */
  constructor(points: P[], flat: number[][], quads: number[][], spacing: number, stiff = 0.12, own = false) {
    this.p = Float64Array.from(points.flat()); this.was = this.p.slice(); this.free = new Float64Array(points.length).fill(1); this.flat = flat; this.spacing = spacing
    const edges = new Set<string>(), add = (a: number, b: number, rest: number, give: number) => {
      const key = a < b ? a + ',' + b : b + ',' + a
      if (a === b || edges.has(key)) return
      edges.add(key); this.links.push(a, b); this.rests.push(rest); this.give.push(give)
    }
    const far = (a: number, b: number) => Math.hypot(...flat[a].map((x, k) => x - flat[b][k]))
    const across = new Map<string, number[]>()
    for (const [a, b, c, d] of quads) {
      this.index.push(a, b, c, a, c, d)
      for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) add(p, q, own ? far(p, q) : spacing, 1)
      const l = far(a, c)
      add(a, c, own ? l : Math.min(l, spacing * 1.7), 0.35); add(b, d, own ? far(b, d) : Math.min(far(b, d), spacing * 1.7), 0.35)
      for (const [e, o] of [[[a, b], [d, c]], [[b, c], [a, d]], [[c, d], [b, a]], [[d, a], [c, b]]]) {
        const key = Math.min(...e) + ',' + Math.max(...e), flip = e[0] > e[1]
        if (!across.has(key)) across.set(key, [])
        across.get(key)!.push(...flip ? [o[1], o[0]] : o)
      }
    }
    // resistance to folding: a vertex wants to stay two steps from the one across the edge
    for (const o of across.values()) if (o.length === 4) { add(o[0], o[2], own ? far(o[0], o[2]) : spacing * 2, stiff); add(o[1], o[3], own ? far(o[1], o[3]) : spacing * 2, stiff) }
  }

  /** Scales the rest lengths, for pleats, flares and gathers; the measure is taken in the middle of a link. */
  ease(f: (u: number, v: number) => [across: number, along: number]) {
    for (let l = 0; l < this.rests.length; l++) {
      const a = this.flat[this.links[l * 2]], b = this.flat[this.links[l * 2 + 1]], du = Math.abs(a[0] - b[0]), dv = Math.abs(a[1] - b[1]), s = Math.hypot(du, dv) || 1
      const [x, y] = f((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
      this.rests[l] *= Math.hypot(du / s * x, dv / s * y)
    }
    return this
  }

  run(seconds: number, solid: Field, rods: (t: number) => Rod[] = () => [], air: Air = {}, friction = 0.5) {
    const { p, was, free, links, rests, give } = this, n = free.length, sub = 1 / 420, steps = Math.round(seconds / sub), g = (air.gravity ?? 9.8) * sub * sub
    const e = 0.006, slack = this.gap, normal = new Float64Array(n * 3), v = new Vector3(), close = this.spacing * 0.85
    let before = rods(0)
    for (let step = 0; step < steps; step++) {
      const t = step * sub, drag = 1 - (air.drag ?? 1.6) * sub
      if (step % 7 === 0 && air.wind) this.normals(normal)
      for (let i = 0; i < n; i++) {
        if (!free[i]) continue
        const o = i * 3, w = air.wind?.(p[o], p[o + 1], p[o + 2], t)
        const push = w ? (w[0] * normal[o] + w[1] * normal[o + 1] + w[2] * normal[o + 2]) * sub * sub : 0
        for (let k = 0; k < 3; k++) {
          const x = p[o + k], move = clamp((x - was[o + k]) * drag, -0.012, 0.012)
          was[o + k] = x
          p[o + k] = x + move + (k === 1 ? -g : 0) + push * normal[o + k]
        }
      }
      for (let l = 0; l < rests.length; l++) {
        const a = links[l * 2], b = links[l * 2 + 1], i = a * 3, j = b * 3, wa = free[a], wb = free[b], w = wa + wb
        if (!w) continue
        const dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9
        const s = give[l] * (d - rests[l]) / d / w
        p[i] += dx * s * wa; p[i + 1] += dy * s * wa; p[i + 2] += dz * s * wa
        p[j] -= dx * s * wb; p[j + 1] -= dy * s * wb; p[j + 2] -= dz * s * wb
      }
      const floor = this.level?.(Math.min(1, (t + sub) / seconds))
      for (const { i, y, gap } of this.belt) {
        const o = i * 3, d = solid(p[o], p[o + 1], p[o + 2]) - gap
        if (floor) {
          const { at, up } = floor, miss = (y - (p[o] - at.x) * up.x - (p[o + 1] - at.y) * up.y - (p[o + 2] - at.z) * up.z) * 0.08
          p[o] += up.x * miss; p[o + 1] += up.y * miss; p[o + 2] += up.z * miss
        } else p[o + 1] += (y - p[o + 1]) * 0.08
        if (d > 0) {
          const gx = solid(p[o] + e, p[o + 1], p[o + 2]) - solid(p[o] - e, p[o + 1], p[o + 2]), gz = solid(p[o], p[o + 1], p[o + 2] + e) - solid(p[o], p[o + 1], p[o + 2] - e), l = Math.hypot(gx, gz) || 1
          p[o] -= gx / l * Math.min(d, 0.03) * 0.25; p[o + 2] -= gz / l * Math.min(d, 0.03) * 0.25
        }
      }
      for (const i of this.cling) {
        const o = i * 3, d = solid(p[o], p[o + 1], p[o + 2]) - slack
        if (d < 0) continue
        const gx = solid(p[o] + e, p[o + 1], p[o + 2]) - solid(p[o] - e, p[o + 1], p[o + 2]), gy = solid(p[o], p[o + 1] + e, p[o + 2]) - solid(p[o], p[o + 1] - e, p[o + 2]), gz = solid(p[o], p[o + 1], p[o + 2] + e) - solid(p[o], p[o + 1], p[o + 2] - e), l = Math.hypot(gx, gy, gz) || 1, s = Math.min(d, 0.03) * 0.08 / l
        p[o] -= gx * s; p[o + 1] -= gy * s; p[o + 2] -= gz * s
      }
      for (const { i, at, strength = 1 } of this.holds) {
        if (typeof at === 'function') v.copy(at(Math.min(1, (t + sub) / seconds))); else v.set(...at)
        for (let k = 0; k < 3; k++) p[i * 3 + k] += (v.getComponent(k) - p[i * 3 + k]) * strength
      }
      const now = rods(Math.min(1, (t + sub) / seconds)), reach = now.map(({ a, b, r1, r2 }) => (a.distanceTo(b) + Math.max(r1, r2) + slack) ** 2)
      for (let i = 0; i < n; i++) {
        const o = i * 3
        for (let r = 0; r < now.length; r++) {
          const { a, b, r1, r2 } = now[r], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, px = p[o] - a.x, py = p[o + 1] - a.y, pz = p[o + 2] - a.z
          if (px * px + py * py + pz * pz > reach[r]) continue
          const u = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1e-9)), qx = px - u * dx, qy = py - u * dy, qz = pz - u * dz, d = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1e-9, want = r1 + (r2 - r1) * u + slack
          if (d >= want) continue
          const s = (want - d) / d, old = before[r]
          p[o] += qx * s; p[o + 1] += qy * s; p[o + 2] += qz * s
          // the skin carries the cloth along
          const mx = (a.x - old.a.x) * (1 - u) + (b.x - old.b.x) * u, my = (a.y - old.a.y) * (1 - u) + (b.y - old.b.y) * u, mz = (a.z - old.a.z) * (1 - u) + (b.z - old.b.z) * u
          was[o] += (p[o] - mx - was[o]) * friction; was[o + 1] += (p[o + 1] - my - was[o + 1]) * friction; was[o + 2] += (p[o + 2] - mz - was[o + 2]) * friction
        }
        const d = solid(p[o], p[o + 1], p[o + 2])
        if (d < slack) {
          const x = p[o], y = p[o + 1], z = p[o + 2], gx = solid(x + e, y, z) - solid(x - e, y, z), gy = solid(x, y + e, z) - solid(x, y - e, z), gz = solid(x, y, z + e) - solid(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1, s = Math.min(slack - d, 0.02) / l
          p[o] += gx * s; p[o + 1] += gy * s; p[o + 2] += gz * s
          for (let k = 0; k < 3; k++) was[o + k] += (p[o + k] - was[o + k]) * friction
        }
        if (p[o + 1] < 0.006) { p[o + 1] = 0.006; for (let k = 0; k < 3; k++) was[o + k] += (p[o + k] - was[o + k]) * 0.6 }
      }
      if (step % 5 === 0) this.apart(close)
      before = now
    }
    return this
  }

  /** Folds do not pass through one another. */
  private apart(reach: number) {
    const { p, flat, free } = this, n = free.length, table = new Map<number, number[]>(), at = (x: number) => Math.floor(x / reach) + 512
    for (let i = 0; i < n; i++) {
      const key = at(p[i * 3]) + 1024 * (at(p[i * 3 + 1]) + 1024 * at(p[i * 3 + 2])), cell = table.get(key)
      if (cell) cell.push(i); else table.set(key, [i])
    }
    const near = (this.spacing * 1.6) ** 2
    for (const [key, cell] of table) for (const step of HALF) {
      const other = step ? table.get(key + step) : cell
      if (!other) continue
      for (const i of cell) for (const j of other) {
        if (other === cell && j <= i) continue
        const a = i * 3, b = j * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d2 = dx * dx + dy * dy + dz * dz
        if (d2 >= reach * reach || d2 === 0) continue
        let f = 0
        for (let k = 0; k < flat[i].length; k++) f += (flat[i][k] - flat[j][k]) ** 2
        if (f < near) continue
        const d = Math.sqrt(d2), s = (reach - d) / d * 0.25
        p[a] -= dx * s; p[a + 1] -= dy * s; p[a + 2] -= dz * s; p[b] += dx * s; p[b + 1] += dy * s; p[b + 2] += dz * s
      }
    }
  }

  private normals(out: Float64Array) {
    const { p, index } = this
    out.fill(0)
    for (let t = 0; t < index.length; t += 3) {
      const a = index[t] * 3, b = index[t + 1] * 3, c = index[t + 2] * 3
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
      for (const o of [a, b, c]) { out[o] += x; out[o + 1] += y; out[o + 2] += z }
    }
    for (let o = 0; o < out.length; o += 3) { const l = Math.sqrt(out[o] ** 2 + out[o + 1] ** 2 + out[o + 2] ** 2) || 1; out[o] /= l; out[o + 1] /= l; out[o + 2] /= l }
  }
}
const HALF = [0, 1, 1024, 1025, 1023, 1048576, 1048577, 1048575, 1049600, 1049601, 1049599, 1047552, 1047553, 1047551]

export interface Pattern {
  /** Metres: from shoulder to hem, half of the width of front and back at the chest, half the span with sleeves, depth of the sleeve. */
  long: number; wide: number; span: number; sleeve: number
  /** Half width of the neck opening, its depth in front and behind. */
  neck: P
  spacing: number
  stiff?: number
}
/** A shirt of any length: front and back in one, sewn under the sleeves and down the sides. */
export function shirt(pat: Pattern, place: (u: number, v: number, front: boolean) => P) {
  const h = pat.spacing, n = Math.round(pat.span / h), rows = Math.round(pat.long / h), deep = Math.round(pat.sleeve / h), body = Math.round(pat.wide / h), nw = Math.round(pat.neck[0] / h)
  // the armpit is cut in a curve
  const half = (j: number) => j < deep ? n : Math.min(n, body + Math.max(0, Math.round((n - body) * 0.25) - (j - deep) * 2))
  const open = (i: number, j: number, front: boolean) => {
    const x = Math.abs(i + 0.5), depth = pat.neck[front ? 1 : 2] / h
    return x >= half(j) || (x < nw && j + 0.5 < depth * Math.sqrt(1 - (x / nw) ** 2))
  }
  const points: P[] = [], flat: number[][] = [], quads: number[][] = [], ids = new Map<string, number>(), neck = new Set<number>()
  const vertex = (i: number, j: number, front: boolean) => {
    const a = Math.abs(i), sleeveEnd = a === n && j > 0 && j < deep
    const side = a >= half(j) || (j > 0 && a >= half(j - 1)) || (j === deep && a > half(j)), sewn = (j === 0 && a >= nw) || (side && !sleeveEnd)
    const key = i + ',' + j + ',' + (sewn ? 0 : front ? 1 : -1)
    if (!ids.has(key)) {
      ids.set(key, points.length)
      const p = place(i * h, j * h, front)
      points.push(sewn ? [p[0], p[1], j === 0 ? 0 : p[2] * 0.2] : p); flat.push([i * h, j * h, sewn ? 0 : front ? 0.5 : -0.5])
    }
    return ids.get(key)!
  }
  for (const front of [true, false]) for (let j = 0; j < rows; j++) for (let i = -n; i < n; i++) if (!open(i, j, front)) {
    if (Math.abs(i + 0.5) < nw + 1 && j * h < pat.neck[front ? 1 : 2] + h) for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) if (open(a - 1, b - 1, front) || open(a, b - 1, front) || (b < rows && (open(a - 1, b, front) || open(a, b, front)))) neck.add(vertex(a, b, front))
    const q = [vertex(i, j, front), vertex(i, j + 1, front), vertex(i + 1, j + 1, front), vertex(i + 1, j, front)]
    quads.push(front ? q : q.reverse())
  }
  const cloth = new Cloth(points, flat, quads, h, pat.stiff)
  cloth.cling = [...neck]
  return cloth
}
/** A plain length of cloth, u across and v along, both in metres from a corner. */
export function length(wide: number, long: number, spacing: number, place: (u: number, v: number) => P, stiff?: number) {
  const n = Math.round(wide / spacing), m = Math.round(long / spacing), points: P[] = [], flat: number[][] = [], quads: number[][] = []
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { points.push(place(i * spacing, j * spacing)); flat.push([i * spacing, j * spacing, 0]) }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; quads.push([a, a + n + 1, a + n + 2, a + 1]) }
  return new Cloth(points, flat, quads, spacing, stiff)
}
