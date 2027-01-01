// Marble plinths: a moulded foot, a die with a sunk panel and the ginkgo leaf of the city in bronze, a cornice.
import { leaf } from '../temple/ginkgo.ts'
import { normals, type Surface } from '../people/grid.ts'

/** Half width, half depth and height above the ground; the profile is drawn from these. */
export function plinth(x: number, z: number, high: number, panels: { side: boolean; front: boolean }) {
  const marble: Surface = { position: [], index: [], normal: [] }, bronze: Surface = { position: [], index: [], normal: [] }
  const face = (points: number[][]) => {
    const a = points[0], b = points[1], c = points[2], u = b.map((q, k) => q - a[k]), v = c.map((q, k) => q - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n), o = marble.position.length / 3
    if (l < 1e-9) return
    for (const p of points) { marble.position.push(...p); marble.normal.push(...n.map(q => q / l)) }
    for (let i = 1; i < points.length - 1; i++) marble.index.push(o, o + i, o + i + 1)
  }
  // [height, how far inside the foot]: two steps, torus, cyma, die, astragal, cornice, crown
  const k = high < 1.6 ? 0.62 : 1, inset = 0.24 * k, foot = 0.62 * k, top = high - 0.52 * k, chamfer = 0.018
  const profile = [[0, 0], [0.24, 0], [0.26, 0.02], [0.26, 0.06], [0.4, 0.06], [0.44, 0.075], [0.48, 0.11], [0.5, 0.16], [0.52, 0.2], [0.58, 0.215], [0.62, 0.24]].map(([h, i]) => [h * k, i * k])
    .concat([[top, inset]], [[0, 0.24], [0.03, 0.2], [0.07, 0.19], [0.1, 0.13], [0.16, 0.06], [0.2, 0.03], [0.2, 0.0], [0.34, 0.0], [0.36, 0.02], [0.36, 0.12], [0.5, 0.12], [0.52, 0.14]].map(([h, i]) => [top + h * k, i * k]))
  const ring = (h: number, i: number) => { const a = x - i, b = z - i, c = chamfer; return [[a, h, b - c], [a, h, -b + c], [a - c, h, -b], [-a + c, h, -b], [-a, h, -b + c], [-a, h, b - c], [-a + c, h, b], [a - c, h, b]] }
  for (let j = 0; j < profile.length - 1; j++) {
    const [low, up] = [ring(...profile[j] as [number, number]), ring(...profile[j + 1] as [number, number])], die = profile[j][0] === foot && profile[j + 1][0] === top
    for (let i = 0; i < 8; i++) {
      const n = (i + 1) % 8, broad = i % 2 === 0, alongX = i === 2 || i === 6
      if (die && broad && (alongX ? panels.front : panels.side)) panel([low[i], low[n], up[n], up[i]], alongX ? x - inset : z - inset, i)
      else face([low[i], low[n], up[n], up[i]])
    }
  }
  face(ring(high, 0.14 * k))
  /** A frame, a slope inwards and the ground with its leaf. */
  function panel(c: number[][], half: number, i: number) {
    const at = (s: number, t: number, sink: number) => { const p = [0, 1, 2].map(q => c[0][q] + (c[1][q] - c[0][q]) * s + (c[3][q] - c[0][q]) * t); p[i % 4 === 0 ? 0 : 2] -= sink * (i === 0 || i === 6 ? 1 : -1); return p }
    const high = c[3][1] - c[0][1], m = high < 0.6 ? 0.075 : 0.17, s = m / (2 * half), t = m / high, d = 0.045, e = 0.03 * k, rows = (a: number, b: number, q: number) => [at(a, b, q), at(1 - a, b, q), at(1 - a, 1 - b, q), at(a, 1 - b, q)]
    const outer = rows(0, 0, 0), edge = rows(s, t, 0), inner = rows(s + e / (2 * half), t + e / high, d)
    for (let q = 0; q < 4; q++) { const n = (q + 1) % 4; face([outer[q], outer[n], edge[n], edge[q]]); face([edge[q], edge[n], inner[n], inner[q]]) }
    face(inner)
    const size = Math.min(2 * half - 2 * m, high - 2 * m) * 0.86, count = Math.max(1, Math.round((half - m) * 2 / size / 1.7)), shape = leaf({ width: size * 1.12, height: size, relief: 0.035 + 0.03 * size, lobes: count > 1 ? 4 : 6, facets: 2, rows: [0, 0.35, 0.7, 1], stalk: size * 0.07, material: 'bronze' })
    const middle = at(0.5, 0.5, d), right = c[1].map((v, n) => (v - c[0][n]) / (2 * half)), out = [-right[2], 0, right[0]]
    for (let q = 0; q < count; q++) for (const f of shape.faces) for (const [u, b, w] of f.points) {
      const a = u + ((q + 0.5) / count - 0.5) * 2 * (half - m)
      bronze.index.push(bronze.position.length / 3)
      bronze.position.push(middle[0] + right[0] * a + out[0] * w, middle[1] + b - size / 2, middle[2] + right[2] * a + out[2] * w)
    }
  }
  // leaves: weld equal corners, so that the blade is smooth
  const seen = new Map<string, number>(), position: number[] = [], index: number[] = []
  for (const i of bronze.index) { const p = bronze.position.slice(i * 3, i * 3 + 3), key = p.map(q => Math.round(q * 1e4)).join(); if (!seen.has(key)) { seen.set(key, position.length / 3); position.push(...p) } index.push(seen.get(key)!) }
  return { marble, bronze: { position, index, normal: normals(position, index) } }
}
