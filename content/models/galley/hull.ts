// The lines of a ship as knots of stem, keel, sheer and breadth, and everything that lies on its skin.
import { Shape, add, clamp, curve, lerp, steps, sweep, table, unit, cross, sub, type Material, type P, type Tint, type V } from './kit.ts'

/** One station: its foot on the keel and its head on the sheer as [z, y] in metres, half breadth at the sheer, 0 sharp to 1 full, width of the painted bands. */
export interface Knot { keel: P; sheer: P; half: number; full: number; band?: number }
/** A step of the section on the way up: depth below the sheer (or, as `h`, share of the height), projection, and the material up to the next step. */
export interface Course { d?: number; h?: number; out: number; material: Material; tint?: Tint }

const keelHalf = 0.1

export class Hull {
  readonly knots: Knot[]
  readonly last: number
  private readonly read: Record<'kz' | 'ky' | 'sz' | 'sy' | 'half' | 'full' | 'band', (u: number) => number>

  constructor(knots: Knot[]) {
    this.knots = knots
    this.last = knots.length - 1
    const column = (f: (k: Knot) => number) => table(knots.map((k, i): P => [i, f(k)]))
    this.read = {
      kz: column(k => k.keel[0]), ky: column(k => k.keel[1]), sz: column(k => k.sheer[0]), sy: column(k => k.sheer[1]),
      half: column(k => k.half), full: column(k => k.full), band: column(k => k.band ?? 1),
    }
  }

  station(u: number) {
    const r = this.read, keel: P = [r.kz(u), r.ky(u)], sheer: P = [r.sz(u), r.sy(u)], e = 0.02
    const across = r.half(u + e) - r.half(u - e), ahead = r.sz(u + e) - r.sz(u - e)
    return { keel, sheer, half: r.half(u), full: r.full(u), band: r.band(u), length: Math.hypot(sheer[0] - keel[0], sheer[1] - keel[1]), normal: unit([ahead, 0, -across]) }
  }

  /** Point of the port side at height share h, moved outwards in plan. */
  point(u: number, h: number, out = 0): V {
    const s = this.station(u), round = (1 - (1 - clamp(h)) ** 3) ** 0.4545, sharp = Math.max(0, h) ** 0.95
    const x = keelHalf + (s.half - keelHalf) * lerp(sharp, round, s.full), k = clamp(h / 0.3)
    return add([x, lerp(s.keel[1], s.sheer[1], h), lerp(s.keel[0], s.sheer[0], h)], s.normal, out * k)
  }

  /** Station and height share of the skin at a place of the side view. */
  locate(z: number, y: number) {
    let h = 0.8, u = this.last / 2
    for (let i = 0; i < 24; i++) {
      let [a, b] = [0, this.last]
      for (let k = 0; k < 22; k++) { u = (a + b) / 2; if (lerp(this.read.kz(u), this.read.sz(u), h) < z) a = u; else b = u }
      const next = (y - this.read.ky(u)) / (this.read.sy(u) - this.read.ky(u))
      if (Math.abs(next - h) < 1e-4) break
      h = clamp(lerp(h, next, 0.7), -0.2, 1.4)
    }
    return { u, h }
  }

  half(z: number, y: number) { const { u, h } = this.locate(z, y); return this.point(u, h)[0] }
  sheer(z: number) {
    let [a, b] = [0, this.last]
    for (let k = 0; k < 30; k++) { const u = (a + b) / 2; if (this.read.sz(u) < z) a = u; else b = u }
    return this.station(a)
  }

  /** Point and outward normal of the port skin at a place of the side view. */
  skin(z: number, y: number): { at: V; normal: V } {
    const e = 0.04, p = (dz: number, dy: number): V => [this.half(z + dz, y + dy), y + dy, z + dz]
    return { at: p(0, 0), normal: unit(cross(sub(p(0, e), p(0, -e)), sub(p(e, 0), p(-e, 0)))) }
  }

  /** Lays a relief (x forward, y up, z out of the skin) on the port side round a place of the side view. */
  lay(shape: Shape, z: number, y: number, tilt = 0) {
    const c = Math.cos(tilt), s = Math.sin(tilt)
    return shape.map(([a, b, h]) => { const { at, normal } = this.skin(z + a * c - b * s, y + a * s + b * c); return add(at, normal, h) }, true)
  }

  /** The skin of the port side, course by course from the keel over the cap to the deck. */
  shell(courses: (u: number) => Course[], stations: number[]) {
    const shape = Object.assign(new Shape(), { crease: 38 }), list = stations.toReversed()
    const rows = list.map(u => { const { length } = this.station(u); return courses(u).map(c => this.point(u, c.h ?? 1 - c.d! / length, c.out)) })
    const kinds = courses(list[0]), steps = kinds.map((_, j) => rows.map(r => r[j]))
    return shape.grid(j => kinds[j].material, steps, { tint: j => kinds[j].tint ?? 1 })
  }

  /** Straight planks between two ends in z at a height, cut by the skin; every plank has its own tone. */
  planks(y: number, [z0, z1]: P, width: number, inset: number, next: () => number, { half = Infinity, material = 'wood' as Material, seam = 0.018, longest = 6 } = {}) {
    const shape = new Shape(), edge = (z: number) => Math.min(half, this.half(z, y) - inset)
    const cuts = steps(z0, z1, Math.max(2, Math.round((z1 - z0) / 1.1))), widest = Math.max(...cuts.map(edge))
    const under = (side: number) => cuts.map((z): V => [side * edge(z), y - 0.022, z])
    shape.grid('wood-dark', [under(-1), under(1)].map(r => r), { tint: () => 0.5 })
    const n = Math.ceil(widest / width - 0.5)
    for (let i = -n; i <= n; i++) {
      const [left, right] = [(i - 0.5) * width + seam / 2, (i + 0.5) * width - seam / 2]
      let butt = z0 + (1 + next() * 3)
      let tone = 0.72 + 0.28 * next()
      const strip = (a: number, b: number) => {
        const line = [a, ...cuts.filter(z => z > a + 0.05 && z < b - 0.05), b]
        const rows = [left, right].map(x => line.map((z): V => { const e = Math.max(0, edge(z)); return [clamp(x, -e, e), y, z] }))
        shape.grid(material, rows, { tint: () => tone })
      }
      let from = z0
      while (from < z1 - 0.05) {
        const to = butt > z1 - 1 ? z1 : butt
        strip(from, to - (to < z1 ? seam : 0))
        from = to; butt = to + 3 + next() * (longest - 3); tone = 0.72 + 0.28 * next()
      }
    }
    return shape
  }
}

export interface Leaf { width: number; height: number; relief: number; lobes?: number; facets?: number; rows?: number[]; stalk?: number; material?: Material }

/** The ginkgo fan of the city, as on the temple: veins leave the stalk and bend outwards, lobes hollow between raised ribs. */
export function leaf({ width, height, relief, lobes = 8, facets = 1, rows = [0, 0.55, 1], stalk = width * 0.07, material = 'gold' }: Leaf) {
  const shape = Object.assign(new Shape(), { crease: 55 }), n = lobes * facets, spread = 1.55, middle = 0.44 * height
  const point = (i: number, t: number): V => {
    const s = i / n * 2 - 1, hollow = facets > 1 ? Math.abs(Math.sin(Math.PI * i / facets)) : i % 2
    const reach = 1 - 0.06 * (1 - hollow) - (Math.abs(s) < 1e-6 ? 0.13 : 0), a = s * spread
    const rim: P = [width / 2 * Math.sin(a) * reach, middle + (height - middle) * Math.cos(a) * reach], bend: P = [width * 0.05 * s, height * 0.4]
    const at = (k: 0 | 1, from: number) => (1 - t) ** 2 * from + 2 * t * (1 - t) * bend[k] + t * t * rim[k]
    return [at(0, s * stalk / 2), at(1, 0), relief * lerp(0.8, 1, t) * (1 - 0.6 * hollow * Math.min(1, t * 1.6))]
  }
  const front = rows.map(t => Array.from({ length: n + 1 }, (_, i) => point(i, t))), top = front[rows.length - 1], ground = ([x, y]: V): V => [x, y, -0.01]
  shape.grid(material, front, { vertexTint: (j, i) => 1 - 0.22 * (facets > 1 ? Math.abs(Math.sin(Math.PI * i / facets)) : i % 2) * Math.min(1, rows[j] * 2) })
  shape.grid(material, [top, top.map(ground)], { tint: () => 0.62 })
  shape.grid(material, [front.map(r => ground(r[0])), front.map(r => r[0])].map(r => r.reverse()), { tint: () => 0.62 })
  return shape.grid(material, [front.map(r => ground(r[n])), front.map(r => r[n])], { tint: () => 0.62 })
}

/** Timber along the middle line, given as [z, y]; `depth` lies below the line. */
export function middleTimber(material: Material, line: P[], half: number, depth: number, spans = 2) {
  const path = curve(line, spans).map(([z, y]): V => [0, y, z])
  return sweep(material, path, () => [[half, 0.05], [-half, 0.05], [-half, -depth * 0.7], [-half * 0.5, -depth], [half * 0.5, -depth], [half, -depth * 0.7]], () => [1, 0, 0], { crease: 50 })
}

/** Frames on the inside of the bulwark: from the floor to the cap. */
export function frames(hull: Hull, places: number[], floor: (z: number) => number, wall: number, material: Material, tint: Tint = 0.85) {
  const shape = new Shape()
  for (const z of places) {
    const s = hull.sheer(z), top = s.sheer[1] - 0.06, low = floor(z), heights = steps(low, top, 3)
    const at = (y: number, dz: number, out: number): V => add([hull.half(z + dz, y), y, z + dz], s.normal, -wall - out)
    shape.grid(material, heights.map(y => [at(y, 0.06, -0.01), at(y, 0.05, 0.09), at(y, -0.05, 0.09), at(y, -0.06, -0.01)].reverse()), { tint: () => tint })
  }
  return shape
}
