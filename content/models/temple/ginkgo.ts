// The ginkgo ornament, always in relief: x across, y up, z out of the ground it lies on.
import { Shape, degrees, lerp, mix, steps, type Material, type P, type Tint, type V } from './kit.ts'

export interface Leaf {
  width: number; height: number; relief: number
  /** Ribs per blade, facets per lobe, and where the rows lie between stalk and rim. */
  lobes?: number; facets?: number; rows?: number[]
  stalk?: number; material?: Material
}

/** Fan-shaped blade: veins leave the stalk upright and bend outwards, lobes are hollow between raised ribs. */
export function leaf({ width, height, relief, lobes = 8, facets = 2, rows = [0, 0.5, 0.86, 1], stalk = width * 0.07, material = 'gold' }: Leaf) {
  const shape = new Shape(), n = lobes * facets, spread = 106 * degrees, middle = 0.5 * height
  shape.crease = 55
  const point = (i: number, t: number): V => {
    const s = i / n * 2 - 1, hollow = Math.abs(Math.sin(Math.PI * i / facets))
    const cleft = Math.abs(s) < 1e-6 ? 0.09 : 0
    const reach = 1 - (facets > 1 ? 0.07 * (1 - hollow) ** 2 : 0) - cleft, a = s * spread
    const rim: P = [width / 2 * Math.sin(a) * reach, middle + (height - middle) * Math.cos(a) * reach]
    const bend: P = [width * 0.05 * s, height * 0.4], base = s * stalk / 2
    const at = (k: 0 | 1, from: number) => (1 - t) ** 2 * from + 2 * t * (1 - t) * bend[k] + t * t * rim[k]
    const swell = lerp(0.75, 1, t) * (1 - (0.62 * hollow) * Math.min(1, t * 1.6)) * (1 - 0.3 * (1 - t) * s * s)
    return [at(0, base), at(1, 0), relief * swell]
  }
  const front = rows.map(t => Array.from({ length: n + 1 }, (_, i) => point(i, t)))
  const flat = ([x, y]: V): V => [x, y, 0]
  // Rib crests catch the light, the hollows keep a deeper gold.
  shape.grid(material, front, { vertexTint: (j, i) => facets > 1 ? lerp(1, 0.8, Math.abs(Math.sin(Math.PI * i / facets)) * Math.min(1, rows[j] * 2)) : 1 })
  const top = front[rows.length - 1]
  shape.grid(material, [top, top.map(flat)], { tint: () => 0.7 })
  shape.grid(material, [front.map(r => flat(r[0])), front.map(r => r[0])].map(r => r.reverse()), { tint: () => 0.7 })
  shape.grid(material, [front.map(r => flat(r[n])), front.map(r => r[n])], { tint: () => 0.7 })
  return shape
}

/** Smooth curve through points, n pieces per span. */
export function curve(points: P[], n: number): P[] {
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))], out: P[] = []
  for (let i = 0; i + 1 < points.length; i++) for (const t of steps(0, 1, n).slice(i ? 1 : 0)) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)
    out.push([f(0), f(1)])
  }
  return out
}

/** Raised stem along a curve; round = false gives a plain ridge for far ornaments. */
export function vine(points: P[], from: number, to: number, relief: number, { round = false, material = 'gold' as Material, tint = 1 as Tint } = {}) {
  const shape = new Shape(), n = points.length - 1, across = round ? [-1, -0.6, 0, 0.6, 1] : [-1, 0, 1]
  shape.crease = round ? 60 : 40
  const rows = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const w = lerp(from, to, i / n) / 2, side: P = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
    return across.map((s): V => [p[0] + side[0] * s * w, p[1] + side[1] * s * w, relief * Math.sqrt(1 - s * s)])
  })
  return shape.grid(material, rows, { tint: () => tint })
}

/** Places a leaf at a point, its axis turned from upright by `angle` (positive leans to +x). */
export function lay(shape: Shape, blade: Shape, [x, y]: P, angle: number, z = 0) {
  const [s, c] = [Math.sin(angle), Math.cos(angle)]
  return shape.add(blade.map(([u, v, h]) => [x + u * c + v * s, y - u * s + v * c, h + z]))
}

export interface Spray { height: number; reach: number; relief: number; lobes: number; facets: number; side?: number; rows?: number[]; span?: number; stem?: number; sideLobes?: number; lean?: number }

/** The sheet's motif: a large fan on a short stem and two smaller ones on tendrils. Origin at the root. */
export function spray({ height, reach, relief, lobes, facets, side = 0.5, rows, span = 3, stem = 0.2, sideLobes = Math.max(4, lobes - 2), lean = 34 }: Spray) {
  const shape = new Shape(), h = height, w = h * 0.032
  const blade = leaf({ width: h * 1.42 * (0.99 - stem), height: h * (0.98 - stem), relief, lobes, facets, rows, stalk: h * 0.07 })
  lay(shape, blade, [0, h * stem], 0)
  if (stem > 0.05) shape.add(vine(curve([[-h * 0.025, 0], [0, h * (stem + 0.01)]], span), w * 1.3, w * 2, relief * 0.75, { round: facets > 2 }))
  const small = leaf({ width: h * side * 1.35, height: h * side, relief: relief * 0.85, lobes: sideLobes, facets, rows: sideLobes > 4 ? rows : [0, 1], stalk: h * 0.05 })
  const path = curve([[0.1, 0], [0.19, 0.11], [0.36, 0.155], [0.56, 0.135], [0.72, 0.2], [0.8, 0.29]].map(([x, y]): P => [x * reach, y * h]), span)
  for (const mirror of [1, -1]) {
    const half = new Shape().add(vine(path, w, w * 1.5, relief * 0.6, { round: facets > 2 }))
    lay(half, small, path[path.length - 1], lean * degrees)
    shape.add(mirror > 0 ? half : half.map(([x, y, z]) => [-x, y, z], true))
  }
  return shape
}

export const shade = (base: V, amount: number, random: () => number): V => mix(base, [base[0] * (1 - amount), base[1] * (1 - amount), base[2] * (1 - amount)], random())
