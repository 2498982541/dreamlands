import { mirrorZ, courses, face, join, sin, cos, seq, sides, tau, turn, type P, type XY } from './stone.ts'
import { plane, fan, stem, bud, type Ground } from './ginkgo.ts'

export function tiles(x: number, y: number, z: number, w: number, h: number, n: number, m: number) {
  const dx = w / n, dy = h / m, gap = .014
  for (let j = 0; j < m; j++) {
    const b = y + j * dy, t = b + dy
    for (let i = 0; i < n; i++) {
      const l = x + i * dx, r = l + dx
      const v = .855 + .094 * sin(i * 3.52 + j * 14.21) + .05 * cos(6.89 * i - 2.3 * j)
      face('turquoise', [[l, b, z], [r - gap, b, z], [r - gap, t - gap, z], [l, t - gap, z]], v)
      face('marble-shade', [[r - gap, b, z], [r, b, z], [r, t - gap, z], [r - gap, t - gap, z]], .65)
      face('marble-shade', [[l, t - gap, z], [r, t - gap, z], [r, t, z], [l, t, z]], .65)
    }
  }
}

export function portal() {
  const trim = (r: number, z: number): P[] => {
    const w = 3.24 + r, h = 9.45 + r
    return [[-w, 3.2, z], [-w, h, z], [w, h, z], [w, 3.2, z]]
  }
  courses([[0, 0], [0, .14, 'bronze'], [.075, .23, 'gold'], [.14, .23, 'gold'], [.18, .16, 'bronze'],
    [.29, .16, 'gold'], [.31, .11, 'gold']], trim, false)
  courses([[1.1, .11], [1.14, .18, 'gold'], [1.23, .18, 'gold'], [1.28, .11, 'bronze'],
    [1.32, .1], [1.38, 0]], trim, false)
  const ground = plane(.11)
  for (const s of sides) {
    tiles(3.945 * s - .395, 3.2, .11, .79, 6.56, 3, 23)
    const vine: XY[] = []
    for (let i = 0; i < 6; i++) {
      const y = 3.28 + i * 1.076, sign = s * (i % 2 ? 1 : -1)
      const x = 3.945 * s
      vine.push([x, y], [x - .132 * sign, y + .25], [x - .14 * sign, y + .54], [x - .08 * sign, y + .82])
      bud(ground, x - .129 * sign, y + .26, .51, .64, sign * .3)
    }
    stem(ground, vine, .042)
  }
  tiles(-4.34, 9.76, .11, 8.68, .79, 31, 3)
  for (let i = -5; i <= 5; i++) {
    const w = i % 2 ? .54 : .792
    bud(ground, i * .774, 9.8, w, .71, i % 2 ? .21 : 0)
  }
}
function scroll(ground: Ground) {
  const branch = (path: XY[], width: number) => {
    const line: XY[] = []
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[Math.max(0, i - 1)], b = path[i], c = path[i + 1], d = path[Math.min(path.length - 1, i + 2)]
      const mid = (j: number) => .5625 * (b[j] + c[j]) - .0625 * (a[j] + d[j])
      line.push(b, [mid(0), mid(1)])
    }
    stem(ground, [...line, path[path.length - 1]], width)
  }
  branch([[2.45, .28], [2.54, .66], [2.64, 1.41], [2.67, 2.24], [2.64, 3.17],
    [2.64, 3.85], [2.55, 4.26], [2.34, 4.64], [2.07, 4.9]], .094)
  fan(ground, 2.11, 4.87, 1.51, 1.026, -.45, 8)
  fan(ground, 2.45, .53, .583, .73, -.42, 6)
  branch([[2.48, 4.42], [2.23, 4.58], [1.92, 4.64], [1.58, 4.6], [1.28, 4.45], [1.1, 4.21], [1.07, 3.92],
    [1.18, 3.7], [1.39, 3.61], [1.6, 3.65], [1.72, 3.8]], .073)
  fan(ground, 1.7, 3.78, .62, .59, -.17, 6)
  branch([[1.06, 4.07], [1, 4.36], [.91, 4.77], [.94, 5.17]], .069)
  fan(ground, .94, 5.12, .793, .697, -.19, 7)
  branch([[2.62, 3.74], [2.46, 3.57], [2.21, 3.44], [1.77, 3.33], [1.33, 3.31], [.97, 3.44], [.81, 3.6]], .09)
  fan(ground, .84, 3.56, .66, .92, -.25, 7)
  branch([[2.62, 3.46], [2.44, 3.26], [2.13, 3.1], [1.64, 2.99], [1.37, 2.79], [1.29, 2.55],
    [1.38, 2.34], [1.6, 2.25], [1.83, 2.31], [1.93, 2.48], [1.91, 2.61]], .067)
  bud(ground, 1.92, 2.58, .31, .31, -1)
  branch([[2.63, 2.31], [2.31, 2.09], [2, 1.97], [1.62, 1.92], [1.29, 2.02], [1.04, 2.22], [.89, 2.54]], .089)
  fan(ground, .89, 2.51, .84, .74, -.23, 7)
  branch([[2.65, 2.17], [2.47, 1.86], [2.21, 1.62], [1.74, 1.42], [1.36, 1.14]], .095)
  fan(ground, 1.4, 1.18, 1.18, .817, -2.5, 7)
  branch([[2.46, 1.87], [2.22, 1.77], [1.94, 1.71], [1.64, 1.72]], .069)
  fan(ground, 1.68, 1.72, .566, .972, -1.61, 6)
}

// The same chased leaf hangs on both jambs. Turning the second leaf presents its other face.
export function door() {
  const width = 3.058, height = 6.212
  const frame = (r: number, z: number): P[] => [[r, r, z], [width - r, r, z], [width - r, height - r, z], [r, height - r, z]]
  join('bronze', frame(0, -.108), frame(0, .108))
  for (const s of sides) {
    const rim = (r: number, d: number) => s > 0 ? frame(r, d) : frame(r, -d).reverse()
    courses([[0, .108], [.044, .155, 'gold'], [.155, .155, 'gold'], [.18, .122, 'bronze'],
      [.224, .159, 'gold'], [.268, .159, 'gold'], [.302, .097, 'bronze']], rim)
    face('gold', rim(.302, .097), .62)
    if (s > 0) scroll(plane(.097))
    else mirrorZ(() => scroll(plane(.097)))
    const x = 2.824
    for (const y of [2.21, 3.44]) {
      const ring = (r: number, z: number): P[] => seq(12, i => [x + r * cos(i * tau / 12), y + s * r * sin(i * tau / 12), s * z])
      courses([[.102, .155], [.102, .216, 'bronze'], [.066, .294, 'gold'], [.066, .36, 'gold']], ring)
      const end = ring(.066, .36)
      for (let i = 1; i + 1 < end.length; i++) face('gold', [end[0], end[i], end[i + 1]])
    }
    turn(12, [[.063, 2.21], [.063, 2.35, 'bronze'], [.054, 2.42, 'gold'], [.054, 3.24, 'bronze', .64],
      [.063, 3.31, 'gold'], [.063, 3.44, 'bronze']], s * .292, x)
  }
}
