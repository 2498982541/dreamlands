// Constrained Delaunay triangulation: a cloth whose painted figures share their border with the ground, so wind cannot part them.
import { lerp, random, type P } from './kit.ts'

const area = (a: P, b: P, c: P) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

export class Net {
  points: P[] = []
  private known = new Map<string, number>()
  private borders: [number, number][] = []

  point(p: P) {
    const key = p.map(v => Math.round(v * 1e4)).join()
    if (!this.known.has(key)) { this.known.set(key, this.points.length); this.points.push(p) }
    return this.known.get(key)!
  }
  /** Line that no triangle may cross. */
  border(line: P[], closed = true) {
    const ids = line.map(p => this.point(p))
    ids.forEach((a, i) => { const b = ids[(i + 1) % ids.length]; if ((closed || i + 1 < ids.length) && a !== b) this.borders.push([a, b]) })
    return this
  }
  distance([x, y]: P) {
    return Math.min(...this.borders.map(([i, j]) => {
      const [a, b] = [this.points[i], this.points[j]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)))
      return Math.hypot(x - lerp(a[0], b[0], t), y - lerp(a[1], b[1], t))
    }))
  }

  triangles(): [number, number, number][] {
    const next = random(5), n = this.points.length, p: P[] = this.points.map(([x, y]) => [x + (next() - 0.5) * 2e-4, y + (next() - 0.5) * 2e-4])
    p.push([-900, -500], [900, -500], [0, 900])
    /** Third corner of the triangle on the left of a directed edge. */
    const left = new Map<number, number>(), id = (a: number, b: number) => a * 65536 + b
    const put = (a: number, b: number, c: number) => { left.set(id(a, b), c); left.set(id(b, c), a); left.set(id(c, a), b) }
    const drop = (a: number, b: number, c: number) => { left.delete(id(a, b)); left.delete(id(b, c)); left.delete(id(c, a)) }
    const all = () => [...left].map(([e, c]) => [Math.floor(e / 65536), e % 65536, c] as [number, number, number]).filter(([a, b, c]) => a < b && a < c)
    const inside = (a: P, b: P, c: P, d: P) => {
      const [ax, ay, bx, by, cx, cy] = [a[0] - d[0], a[1] - d[1], b[0] - d[0], b[1] - d[1], c[0] - d[0], c[1] - d[1]]
      return (ax * ax + ay * ay) * (bx * cy - cx * by) - (bx * bx + by * by) * (ax * cy - cx * ay) + (cx * cx + cy * cy) * (ax * by - bx * ay) > 0
    }
    put(n, n + 1, n + 2)
    for (let i = 0; i < n; i++) {
      const cavity = all().filter(([a, b, c]) => inside(p[a], p[b], p[c], p[i])), rim = new Map<number, [number, number]>()
      for (const [a, b, c] of cavity) for (const [u, v] of [[a, b], [b, c], [c, a]]) if (!rim.delete(id(v, u))) rim.set(id(u, v), [u, v])
      for (const t of cavity) drop(...t)
      for (const [u, v] of rim.values()) put(u, v, i)
    }
    const crosses = (a: number, b: number, u: number, v: number) => new Set([a, b, u, v]).size === 4 && area(p[a], p[b], p[u]) * area(p[a], p[b], p[v]) < 0 && area(p[u], p[v], p[a]) * area(p[u], p[v], p[b]) < 0
    for (const [a, b] of this.borders) {
      for (let guard = 0; !left.has(id(a, b)) && !left.has(id(b, a)); guard++) {
        if (guard > 200) throw new Error('border cannot be kept')
        for (const e of [...left.keys()]) {
          const u = Math.floor(e / 65536), v = e % 65536
          if (u > v || !left.has(e) || !left.has(id(v, u)) || !crosses(a, b, u, v)) continue
          const w = left.get(e)!, x = left.get(id(v, u))!
          if (area(p[x], p[v], p[w]) <= 0 || area(p[x], p[w], p[u]) <= 0) continue
          drop(u, v, w); drop(v, u, x); put(x, v, w); put(x, w, u)
        }
      }
    }
    return all().filter(t => t.every(i => i < n))
  }
}

export const within = (polygon: P[], [x, y]: P) => {
  let odd = false
  polygon.forEach((a, i) => { const b = polygon[(i + 1) % polygon.length]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) odd = !odd })
  return odd
}
