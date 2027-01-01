import { part, face, join, courses, turn, seq, sides, sin, cos, PI, tau, type P, type XY, type Mat } from './stone.ts'
import { plane, stem, fan, bud } from './ginkgo.ts'

export function sanctuary() {
  const outline = (r: number, z: number): P[] => [[-r, 3.2, z],
    ...seq<P>(33, i => [-r * cos(i * PI / 32), 9.2 + r * sin(i * PI / 32), z]), [r, 3.2, z]]
  courses([[3.69, .36], [3.69, .55, 'bronze'], [3.78, .65, 'gold'], [3.92, .65, 'gold'],
    [3.99, .53, 'bronze'], [4.09, .53], [4.19, .61], [4.19, .78], [4.37, .78],
    [4.54, .6], [4.54, .41, 'gold'], [4.64, .34, 'gold'], [4.75, .34], [4.87, 0]], outline, false)
  const edge = outline(3.69, .36)
  face('tile', [edge[0], edge[34], edge[33], edge[1]], .86)
  for (let i = 1; i < 33; i++) face('tile', [edge[i + 1], edge[i], [0, 9.2, .36]], .9)
  const wall = plane(.36)
  const branch = (pts: XY[], w: number) => stem(wall, pts, w)
  branch([[0, 3.2], [0, 5.1], [-.08, 6.6], [.1, 7.9], [0, 9.52]], .25)
  fan(wall, 0, 9.37, 3.49, 3.06, 0, 14)
  for (const s of sides) {
    const twig = (pts: XY[], w: number) => branch(pts.map(([x, y]) => [s * x, y]), w)
    twig([[.01, 7.39], [.29, 8.03], [.67, 8.52], [1.11, 8.85], [1.64, 9.02], [2.06, 9.23]], .134)
    fan(wall, s * 2, 9.19, 1.98, 1.48, s * .44, 10)
    twig([[0, 6.28], [.28, 6.95], [.86, 7.44], [1.35, 7.6], [2.08, 7.51], [2.5, 7.62], [2.81, 7.96]], .117)
    fan(wall, 2.76 * s, 7.9, 1.17, .97, .22 * s, 8)
    twig([[.03, 5.55], [.56, 6.1], [1.16, 6.35], [1.75, 6.32], [2.23, 6.61], [2.26, 7], [1.97, 7.22], [1.69, 7.11]], .094)
    fan(wall, 1.29 * s, 7.62, 1.23, 1, -s * .45, 8)
    twig([[.04, 4.14], [.46, 4.96], [1.02, 5.33], [1.85, 5.43], [2.53, 5.34], [2.91, 5.56]], .164)
    fan(wall, s * 2.86, 5.51, 1.06, 1.34, .12 * s, 6)
    for (let i = 0; i < 9; i++) {
      const a = .2 + i * .141
      bud(wall, s * 3.18 * sin(a), 9.2 + 3.18 * cos(a), .22, .35, s * a)
    }
  }
}

function dais() {
  turn(36, [[3.92, 3.2], [3.92, 3.38], [3.84, 3.43], [3.53, 3.43, 'floor'], [3.53, 3.61],
    [3.46, 3.66], [3.15, 3.66, 'floor'], [3.15, 3.84], [3.08, 3.89], [1.91, 3.89, 'floor'],
    [1.91, 3.99, 'gold'], [1.67, 4.04, 'bronze'], [1.44, 4.04], [1.44, 4.19],
    [1.14, 4.26, 'gold'], [.89, 4.48, 'turquoise'], [.79, 4.81, 'turquoise'], [.91, 4.93, 'gold'],
    [1.23, 5.04, 'bronze'], [1.67, 5.32, 'gold'], [1.95, 5.64, 'gold'], [2, 5.73, 'bronze'],
    [2, 5.82, 'gold'], [1.84, 5.82, 'gold'], [1.55, 5.51, 'bronze'], [1.13, 5.24, 'bronze'], [0, 5.24, 'tile']])
}

export function hall(axis: number) {
  part('sanctuary', sanctuary, [[0, 0, -23.65]])
  part('votive basin', dais, [[0, 0, -18.92]])
  part('transverse rib', () => {
    const profile = (z: number, h: number) => seq<P>(19, i => {
      const u = (i - 9) / 9
      return [u * 9.57, 14.1 + 2.39 * (1 - u * u) - h, z]
    })
    courses([[-.46, 0], [-.46, .13, 'gold'], [-.34, .19, 'gold'], [-.27, .19], [-.24, .26, 'gold'],
      [.24, .26, 'tile'], [.27, .19, 'gold'], [.34, .19], [.46, .13, 'gold'], [.46, 0, 'gold']], profile, false)
  }, [5.58, 10.18, 14.22, -15.78, -19.24, -23.09].map(z => [0, 0, z]))
  part('drum petals', () => {
    const wall = (x: number, h: number, d: number): P => [(9.5 - d) * sin(-x / 9.5), h, axis + (9.5 - d) * cos(x / 9.5)]
    for (let i = 0; i < 24; i++) {
      const x = i * tau * 9.5 / 24
      bud(wall, x, 18.32, 1.73, 1.51)
      bud(wall, x + tau * 9.5 / 48, 18.69, .63, .77)
    }
  })
}

export function pavement(axis: number) {
  const y = 3.2
  const circle = (r: number) => seq<XY>(96, i => [r * sin(i * PI / 48), axis + r * cos(i * PI / 48)])
  const panel = (x: number, z: number, w: number, h: number, n: number, m: number) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const X = x + i * w / n, Z = z + j * h / m
      const edge = (r: number): P[] => [[X + r, y, Z + h / m - r], [X + w / n - r, y, Z + h / m - r], [X + w / n - r, y, Z + r], [X + r, y, Z + r]]
      const tint = .94 + .045 * sin(i * 7 + j * 2.8)
      join('floor', edge(0), edge(.012), .46)
      face('floor', edge(.012), tint)
    }
  }
  face('marble', [[-14.37, y, -24.73], [14.37, y, -24.73], [14.37, y, -25.2], [-14.37, y, -25.2]])
  for (const s of sides) {
    const edge = (x: number) => seq<P>(33, i => [s * x, y, -1.715 - s * 23.015 * (i / 16 - 1)])
    join('marble', edge(14.37), edge(13.8))
  }
  const radius = 8.98
  function end(x: number, w: number, n: number) {
    panel(x, axis + radius, w, 21.3 - axis - radius, n, 13)
    panel(x, -24.73, w, axis - radius + 24.73, n, 8)
  }
  end(-3.1, 6.2, 4)
  for (const s of sides) {
    panel(s > 0 ? radius : -13.8, axis - radius, 13.8 - radius, radius * 2, 4, 12)
    end(s > 0 ? 3.45 : -13.8, 10.35, 7)
    for (const [z, h] of [[axis + radius, 21.3 - axis - radius], [-24.73, axis - radius + 24.73]]) {
      const band = (w: number) => seq<P>(15, i => [s * (3.1 + w), y, z + h * (s * i / 14 + (1 - s) / 2)])
      courses([[0, 0], [.06, 0, 'gold'], [.29, 0, 'tile'], [.35, 0, 'gold']], band, false)
    }
  }
  const ring = circle(8.71)
  const rim = ring.map<P>(([x, z]) => [x, y, z])
  const square = ring.map<P>(([x, z]) => {
    const scale = radius / Math.max(Math.abs(x), Math.abs(z - axis))
    return [x * scale, y, axis + (z - axis) * scale]
  })
  join('floor', square, rim, .94)
  const band = (a: number, b: number, m: Mat) => {
    const ring = (r: number) => circle(r).map<P>(([x, z]) => [x, y, z])
    join(m, ring(a), ring(b))
  }
  band(8.71, 8.55, 'gold')
  band(8.55, 8.08, 'tile')
  band(8.08, 7.98, 'gold')
  band(7.98, 7.79, 'floor')
  band(7.79, 7.62, 'turquoise')
  for (let i = 0; i < 24; i++) {
    const point = (u: number, r: number): P => [r * sin((i + u) * PI / 12), y, axis + r * cos((i + u) * PI / 12)]
    const tip = i % 2 ? 5.13 : 7.12
    const petal = [point(-.5, 1.59), point(.5, 1.59), point(0, tip)]
    face(i % 2 ? 'marble-shade' : 'turquoise', petal.reverse())
    const edge = [point(-.5, 1.59), point(0, tip), point(.5, 1.59)]
    const fan = seq(5, j => point(.5 - j / 4, 7.62))
    face('floor', [edge[1], edge[0], fan[4]])
    face('floor', [edge[2], edge[1], fan[0]])
    for (let j = 0; j < 4; j++) face('floor', [fan[j + 1], fan[j], edge[1]])
  }
  const inner = seq<P>(24, i => [1.59 * sin((i - .5) * PI / 12), y, axis + 1.59 * cos((i - .5) * PI / 12)])
  const disk = seq<P>(24, i => [1.37 * sin((i - .5) * PI / 12), y, axis + 1.37 * cos((i - .5) * PI / 12)])
  join('gold', inner, disk)
  for (let i = 0; i < 24; i++) face('tile', [disk[i], disk[(i + 1) % 24], [0, y, axis]])
}
