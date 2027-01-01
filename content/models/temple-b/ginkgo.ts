import { face, join, seq, cos, sin, PI, hypot, type P, type XY } from './stone.ts'

// Each rib starts in the stem, cups outwards, then turns over at the scalloped lip.
export type Ground = (x: number, y: number, d: number) => P
export const plane = (z: number): Ground => (x, y, d) => [x, y, z + d]

export function fan(ground: Ground, x: number, y: number, w: number, h: number, a: number, lobes: number) {
  const dense = lobes >= 8
  const n = lobes * (dense ? 4 : 2)
  const point = (u: number, v: number, lip = false) => {
    const ridge = .5 - .5 * cos((u + 1) * PI * lobes)
    const scallop = (.022 + .04 * (u === 0 ? 1 : 0)) * (1 - ridge) * v ** 4
    const s = sin(1.29 * u) / sin(1.29)
    const t = 1 - cos(1.61 * u)
    const flap = v * (1 - t) + .53 * (1 - (1 - v) ** 2.06) * t
    const dx = .5 * w * s * (.052 + .948 * v ** 2.55) * (1 - scallop)
    const dy = h * (flap - scallop)
    const depth = (.038 + .027 * v + .026 * ridge * v ** 1.3 - .017 * t * v) * w
    return ground(x + dx * cos(a) + dy * sin(a), y + dy * cos(a) - dx * sin(a), lip ? 0 : depth)
  }
  const row = (v: number, lip = false) => seq(n + 1, i => point(2 * i / n - 1, v, lip))
  const rows = dense ? [0, .32, .56, .77, .92, 1] : lobes >= 6 ? [0, .38, .68, .9, 1] : [0, .44, .76, 1]
  let prev = [-1, 0, 1].map(u => point(u, 0))
  const root = [-1, 0, 1].map(u => point(u, 0, true))
  join('gold', root, prev, .67, false)
  for (const v of rows.slice(1)) {
    const next = row(v)
    for (let i = 0; i < n; i++) {
      const tint = dense ? [.68, 1, 1, .8][i % 4] : i % 2 ? 1 : .76
      if (prev.length === 3) {
        const k = i < n / 2 ? 0 : 2
        face('gold', [prev[k], next[i + 1], next[i]], tint)
        if (i === n / 2 - 1) {
          face('gold', [prev[0], prev[1], next[n / 2]])
          face('gold', [prev[1], prev[2], next[n / 2]])
        }
      } else face('gold', [prev[i], prev[i + 1], next[i + 1], next[i]], tint)
    }
    prev = next
  }
  join('gold', prev, row(1, true), .91, false)
  for (const sign of [-1, 1]) {
    const edge = rows.map(v => point(sign, v))
    const bed = rows.map(v => point(sign, v, true))
    join('gold', sign > 0 ? bed : edge, sign > 0 ? edge : bed, .68, false)
  }
}

export function stem(ground: Ground, points: XY[], w: number) {
  const rings = points.map(([x, y], i) => {
    const [x0, y0] = points[Math.max(0, i - 1)]
    const [x1, y1] = points[Math.min(points.length - 1, i + 1)]
    const r = .5 * w / hypot(x1 - x0, y1 - y0)
    const p = (u: number, d: number) => ground(x + (y1 - y0) * r * u, y - (x1 - x0) * r * u, w * d)
    return w < .06 ? [p(-1, 0), p(0, .77), p(1, 0)] : [p(-1, 0), p(-.77, .53), p(0, .77), p(.77, .53), p(1, 0)]
  })
  for (let i = 1; i < rings.length; i++) join('gold', rings[i - 1], rings[i], 1, false)
}

export function bud(ground: Ground, x: number, y: number, w: number, h: number, a = 0) {
  const project = (u: number, v: number, d: number) =>
    ground(x + u * w * cos(a) + v * h * sin(a), y + v * h * cos(a) - u * w * sin(a), d * w)
  const row = (d: number) => seq(11, i => {
    const b = (i - 5) * .274
    return project(.51 * sin(b), .44 + .56 * cos(b), d * (i % 2 ? .83 : .57))
  })
  const top = row(.15), back = row(0)
  const tip = project(0, 0, .053)
  const path = [tip, project(-.104, .337, .095), ...top, project(.104, .337, .095)]
  const bed = [project(0, 0, 0), project(-.104, .337, 0), ...back, project(.104, .337, 0)]
  join('gold', path, bed, .74)
  const heart = project(0, .4, .096)
  for (let i = 0; i < path.length; i++) face('gold', [path[(i + 1) % path.length], path[i], heart], i % 2 ? .8 : 1)
}

export function garland(ground: Ground, count: number, length: number) {
  const pitch = length / count
  for (let i = 0; i < count; i++) {
    const x = pitch * (i + .5) - length / 2
    bud(ground, x, .055, 1.14, .915)
    if (i === 0 || i === count - 1) {
      const sign = i === 0 ? -1 : 1
      bud(ground, x + .73 * sign, .24, .36, .48, sign * .24)
    }
    if (i > 0) {
      bud(ground, x - pitch * .5, .3, .52, .61, -.08)
      stem(ground, [[x - .14, .38], [x - .36, .35], [x - .54, .21], [x - .71, .18], [x - .84, .24], [x - pitch / 2, .35]], .055)
    }
  }
}
