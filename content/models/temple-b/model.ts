import {
  part, write, turn, face, fill, courses, join, rect, unit, tau, seq, sides, sin, cos, PI,
  type Mat, type XY, type P, type Placement, type Profile
} from './stone.ts'
import { bud, fan, stem, plane, garland, type Ground } from './ginkgo.ts'
import { blindArch, anta, masonry } from './masonry.ts'
import { hall, pavement } from './hall.ts'
import { door, portal, tiles } from './portal.ts'
import { shaft, capital, engaged } from './order.ts'

const stations = [-11.05, -6.77, -2.57, 2.57, 6.77, 11.05]
const bays = [10.2, 2.9, -4.4, -11.7, -19]
const spring = 9.6
const axis = -5.1
const colonnade = stations.map<Placement>(x => [x, 0, 19.8])

const deck = 3.2
part('podium', () => {
  courses([[.87, 0], [.87, .45], [.79, .55], [.68, .575], [.62, .68], [.62, 2.54], [.76, 2.59],
    [.76, 2.81], [.87, 2.9], [.87, 3.02], [.81, 3.12], [.77, deck]], (r, y) =>
    [[11.8, y, 21.3], [13.6 + r, y, 21.3], [13.6 + r, y, -24.43 - r],
      [-13.6 - r, y, -24.43 - r], [-13.6 - r, y, 21.3], [-11.8, y, 21.3]], false)
  face('marble', rect(0, 0, -2, 14.47, 23.3).reverse())
  face('marble', rect(0, 0, 23.3, 11.8, 2).reverse())
  pavement(axis)
  const steps = 13
  for (let i = 1; i <= steps; i++) {
    const h = deck * i / steps, z = 25.3 - 4 * (i - 1) / steps
    courses([[z, h - deck / steps], [z, h - .068, 'marble-shade'], [z + .022, h - .052], [z + .022, h - .024],
      [z - .008, h], [z - 4 / steps, h, 'floor']], (d, y) => seq<P>(17, k => [-11.8 + 23.6 * k / 16, y, d]), false)
  }
})

part('cheek', () => {
  const path: XY[] = [[21.3, 0], [25.3, 0], [25.3, 1.1], [24.45, 1.1], [21.3, 3.35]]
  fill('marble', path, (z, y) => [.76, y, z], true)
  fill('marble', path, (z, y) => [-.76, y, z])
  face('marble', [[-.76, 0, 25.3], [.76, 0, 25.3], [.76, 1.1, 25.3], [-.76, 1.1, 25.3]])
  face('marble-shade', rect(0, 0, 23.3, .76, 2).reverse())
  face('marble', [[.76, 0, 21.3], [-.76, 0, 21.3], [-.76, 3.35, 21.3], [.76, 3.35, 21.3]])
  const coping = (w: number, h: number): P[] => [[w, 3.35 + h, 21.3], [w, 1.1 + h, 24.45], [w, 1.1 + h, 25.3],
    [-w, 1.1 + h, 25.3], [-w, 1.1 + h, 24.45], [-w, 3.35 + h, 21.3]]
  courses([[.76, 0], [.83, .08], [.83, .23], [.78, .28], [.63, .266], [.58, .245]], (w, h) => coping(w, h).reverse(), false)
  face('marble', rect(0, 1.345, 24.875, .58, .425))
  face('marble', [[.58, 3.595, 21.3], [-.58, 3.595, 21.3], [-.58, 1.345, 24.45], [.58, 1.345, 24.45]], .94)
  face('marble', [[.78, 3.35, 21.3], [-.78, 3.35, 21.3], [-.78, 3.63, 21.3], [.78, 3.63, 21.3]])
}, sides.map(s => [12.56 * s, 0, 0]))
part('walls', () => {
  masonry(-13.6, deck, -24.85, 27.2, 10.9, 13, 7, true)
  masonry(-10.9, deck, -23.65, 21.8, 10.9, 11, 7, false)
  for (const [w, z] of [[13.6, 15.95], [10.9, 14.75]]) {
    for (const s of sides) masonry(s < 0 ? -w : 3.24, deck, z, w - 3.24, 10.9, 5, 7, z < 15)
    masonry(-3.24, 9.45, z, 6.48, 4.65, 3, 3, z < 15)
  }
  const reveal = (z: number): P[] => [[-3.24, deck, z], [-3.24, 9.45, z], [3.24, 9.45, z], [3.24, deck, z]]
  join('marble-shade', reveal(14.75), reveal(15.95), 1, false)
  for (const s of sides) {
    turn(16, [[.151, 3.2], [.151, 9.45, 'bronze']], 15.05, 3.089 * s)
  }
})

part('seal', () => blindArch(true), [[0, 0, -24.85, PI]])
part('niche', () => blindArch(false), sides.map(s => [s * 8.51, 0, -24.85, PI]))
part('anta', anta, sides.flatMap(s => [[s * 12.86, 0, 15.95], [s * 12.86, 0, -24.85, PI]] as Placement[]))
part('jamb', portal, [[0, 0, 15.95], [0, 0, 14.75, PI]])
part('door', door, [[-3.089, 3.217, 15.05, PI / 4, 'door-left'], [3.089, 3.217, 15.05, 3 * PI / 4, 'door-right']])
const arches = sides.flatMap(s => bays.map<Placement>(z => [s * 13.6, 0, z, s * PI / 2]))
const arc = (r: number, y: number, z: number): P[] =>
  seq(21, i => [-r * cos(i * PI / 20), y + r * sin(i * PI / 20), z])
part('arcade', () => {
  const outline = (r: number, y: number, z: number): P[] => [[-r, deck, z], ...arc(r, y, z), [r, deck, z]]
  for (const s of sides) {
    masonry(s < 0 ? -3.65 : 3, deck, 0, .65, 7.08, 1, 5, false)
    const p: P[] = [[s * 2.76, deck, -2.7], [s * 3.65, deck, -2.7], [s * 3.65, spring, -2.7], [s * 2.76, spring, -2.7]]
    face('marble', s > 0 ? p.reverse() : p)
  }
  for (const [r, h, z] of [[3, 10.28, 0], [2.76, spring, -2.7]]) {
    const inner = arc(r, h, z)
    const frame = seq<P>(21, i => [3.65 * Math.max(-1, Math.min(1, (i - 10) / 5)),
      h + (14.1 - h) * Math.min(1, i / 5, (20 - i) / 5), z])
    if (z === 0) join('marble', inner, frame, 1, false)
    else join('marble', frame, inner, 1, false)
  }
  courses([[2.76, -2.7], [2.76, -2.89, 'gold'], [2.62, -2.89, 'gold'],
    [2.6, -2.78, 'bronze'], [2.35, -2.78], [2.26, -2.7, 'marble-shade'],
    [2.26, -2.49], [2.32, -2.43], [2.32, -.36], [2.26, -.3], [2.26, .04]],
    (r, z) => outline(r, spring, z), false)
  courses([[2.26, .04], [2.31, .12, 'gold'], [2.37, .12, 'gold'], [2.4, .04, 'bronze']],
    (r, z) => arc(r, spring, z), false)
  const ground = plane(.04)
  fan(ground, 0, 12.04, 1.4, .92, 0, 6)
  for (const s of sides) {
    bud(ground, s * 1.71, 11.53, .56, .57, s * .63)
  }
  const border = (r: number, z: number): P[] => [[-r, spring, z], ...arc(r, 10.28, z), [r, spring, z]]
  const low = arc(2.4, spring, .04), high = arc(2.73, 10.28, .04)
  const joint = (i: number, t: number): P => [low[i][0] * (1 - t) + high[i][0] * t, low[i][1] * (1 - t) + high[i][1] * t, .04]
  for (let j = 0; j < 3; j++) for (let i = 0; i < 20; i++) {
    const b = j / 3, t = (j + 1) / 3
    face('turquoise', [joint(i, b), joint(i + 1, b), joint(i + 1, t), joint(i, t)], .82 + .13 * sin(1.4 * i + 4 * j))
  }
  for (const i of [0, 20]) {
    const p = [low[i], high[i], [high[i][0], spring, .04] as P]
    face('tile', i === 0 ? p : p.reverse())
  }
  courses([[2.73, .04], [2.78, .1, 'gold'], [2.84, .1, 'gold'], [2.84, .06, 'bronze'],
    [2.94, .06], [3, 0]], border, false)
  for (const s of sides) {
    const jamb: P[] = [[s * 2.26, deck, .04], [s * 3, deck, 0], [s * 3, spring, 0], [s * 2.26, spring, .04]]
    face('marble-shade', s > 0 ? jamb : jamb.reverse(), .8)
    const support = (w: number, y: number) => rect(2.56 * s, y, .35, w, w)
    courses([[.31, 9.58], [.374, 9.62, 'gold'], [.374, 9.7, 'gold']], support)
    face('gold', support(.374, 9.7))
    turn(14, [[.34, deck], [.34, 3.47], [.3, 3.54, 'gold'], [.31, 3.69, 'bronze'], [.26, 3.78, 'gold'],
      [.23, 3.78, 'gold'], [.227, 4.04, 'gold'], [.205, 8.93], [.205, 9.16, 'gold'],
      [.25, 9.16, 'bronze'], [.26, 9.29, 'gold'], [.22, 9.32, 'bronze'],
      [.31, 9.45, 'gold'], [.32, 9.58, 'gold']], .34, 2.56 * s)
  }
}, arches)
part('end courses', () => masonry(-1.05, deck, 0, 2.1, 10.9, 1, 7, false), sides.flatMap(s =>
  [14.9, -23.7].map<Placement>(z => [s * 13.6, 0, z, s * PI / 2])))
part('returns', () => {
  for (const s of sides) for (const [x, z, Z] of [[13.6, -24.85, -24.75],
    [10.9, 13.85, 14.75], [10.9, -23.65, -22.65]]) {
    const p: P[] = [[s * x, deck, Z], [s * x, deck, z], [s * x, 14.1, z], [s * x, 14.1, Z]]
    face('marble', (x > 11) === (s > 0) ? p : p.reverse())
  }
})

part('pier', () => {
  courses([[.85, deck], [.85, 3.52], [.74, 3.64], [.74, 3.82], [.63, 3.91],
    [.63, 9.11], [.68, 9.16, 'gold'], [.68, 9.32, 'bronze'], [.76, 9.52, 'gold'],
    [.85, 9.58], [.85, 9.78], [.66, 9.78], [.66, 13.82], [.84, 14.1]],
    (r, y) => [[-r, y, 0], [-r, y, r * 1.42], [r, y, r * 1.42], [r, y, 0]], false)
}, sides.flatMap(s => seq<Placement>(6, i => [s * 10.9, 0, 13.85 - 7.3 * i, -s * PI / 2])))
part('pilaster', engaged, sides.map(s => [s * 11.05, 0, 15.95]))
part('shaft', shaft, colonnade)
part('capital', capital, stations.map(x => [x, 0, 19.8, 0, x === -2.57 ? 'capital' : 'bell']))
const roofY = 17.18
const drum = 11.1
part('cornice', () => {
  courses([[0, 14.1], [.14, 14.14], [.14, 14.31], [.06, 14.37], [.06, 14.63], [.22, 14.7],
    [.22, 14.86], [.07, 14.86], [.07, 14.97, 'gold'], [.02, 15], [.02, 16.02, 'tile'], [.18, 16.02, 'gold'],
    [.18, 16.15, 'gold'], [.25, 16.18, 'bronze'], [.25, 16.26], [.49, 16.55], [.6, 16.6, 'gold'],
    [.6, 16.69, 'gold'], [.72, 16.72], [.72, 16.88], [.54, 16.92]],
    (r, y) => [[-12.38 - r, y, 21.22 + r], [12.38 + r, y, 21.22 + r], [12.38 + r, y, 15.95 + r],
    [13.6 + r, y, 15.95 + r], [13.6 + r, y, -24.85 - r], [-13.6 - r, y, -24.85 - r],
    [-13.6 - r, y, 15.95 + r], [-12.38 - r, y, 15.95 + r]])
  face('marble', rect(0, 14.1, 18.585, 12.38, 2.635).reverse(), .72)
  courses([[.54, 16.92], [0, 16.92], [0, 17.8], [.11, 17.8], [.11, 18.04], [.04, 18.09], [-.4, 18.09], [-.4, roofY]],
    (r, y) => [[12.91, y, 15.95 + r], [13.6 + r, y, 15.95 + r], [13.6 + r, y, -24.85 - r],
    [-13.6 - r, y, -24.85 - r], [-13.6 - r, y, 15.95 + r], [-12.91, y, 15.95 + r]], false)
  const hole = seq<P>(108, i => [drum * sin(i * tau / 108), roofY, axis + drum * cos(i * tau / 108)])
  const terrace = seq<P>(108, i => {
    const j = i <= 54 ? i : 108 - i
    return [Math.min(1, j / 10, (54 - j) / 10) * (i <= 54 ? 13.2 : -13.2), roofY,
      15.55 - 40 * Math.max(0, Math.min(1, (j - 10) / 34))]
  })
  join('marble', terrace, hole, .87)
})

part('frieze', () => garland(plane(0), 22, 40.8), sides.map(s => [s * 13.62, 15, -4.45, s * PI / 2]))
part('front frieze', () => garland(plane(0), 13, 24.76), [[0, 15, 21.24]])
part('porch returns', () => garland(plane(0), 3, 5.27), sides.map(s => [s * 12.4, 15, 18.585, s * PI / 2]))
part('rear frieze', () => garland(plane(0), 14, 27.2), [[0, 15, -24.87, PI]])
part('frieze ends', () => bud(plane(0), 0, .055, 1.07, .89), sides.map(s => [13 * s, 15, 15.97]))
part('diadem', () => {
  const wrap: Ground = (x, y, d) => [(11.1 + d) * sin(x / 11.1), 18.9 + y, axis + (11.1 + d) * cos(x / 11.1)]
  garland(wrap, 32, tau * 11.1)
})

part('pediment', () => {
  const frame = (h: number, base: number, z: number): P[] => {
    const x = (h - base) / .426
    return [[-x, base, z], [x, base, z], [0, h, z]]
  }
  const outer = 22.43
  fill('marble', [[-12.92, 16.92], [0, 19.94], [12.92, 16.92], [0, outer]], (x, y) => [x, y, 20.94], true)
  courses([[22.43, 21.95], [22.22, 22.12], [22.06, 22.12, 'gold'], [22.01, 22.05, 'bronze'],
    [21.95, 22.05], [21.85, 21.9], [21.74, 21.9, 'gold'], [21.65, 21.75, 'bronze']],
    (h, z) => frame(h, 16.92 + (outer - h) * .46, z))
  const pitch = .426
  const end = (h: number) => (outer - 16.92) / pitch + (h - outer) * .72
  const coping: Profile = [[20.94, outer], [20.94, 23.02], [21.02, 23.22], [21.92, 23.22], [22.08, 23.06],
    [22.08, 22.93, 'gold'], [21.96, 22.83, 'bronze'], [21.96, 22.61, 'turquoise'], [21.95, outer, 'gold']]
  courses(coping, (z, h) => {
    const x = end(h)
    return [[x, h - pitch * x, z], [0, h, z], [-x, h - pitch * x, z]]
  }, false)
  for (const s of sides) fill('marble', coping.map(([z, h]) => [z, h]),
    (z, h) => [s * end(h), h - pitch * end(h), z], s > 0)
  const foot = 16.92 + (outer - 21.65) * .46
  const w = (21.65 - foot) / .426, dy = (21.65 - foot) / 8
  for (let row = 0; row < 8; row++) {
    const n = 8 - row, half = w * n / 8, span = w * (n - 1) / 8
    const y = foot + row * dy
    if (n > 1) tiles(-span, y, 21.75, 2 * span, dy, 4 * (n - 1), 1)
    for (const s of sides) {
      const edge: P[] = [[span * s, y, 21.75], [half * s, y, 21.75], [span * s, y + dy, 21.75]]
      face('turquoise', s > 0 ? edge : edge.reverse(), .78)
    }
  }
  const ground = plane(21.75)
  fan(ground, 0, foot, 4.08, 3.8, 0, 12)
  for (const s of sides) {
    stem(ground, [[.39, 17.31], [.61, 17.57], [.96, 17.78], [1.36, 17.88], [1.86, 17.86], [2.39, 17.74],
      [2.86, 17.71], [3.24, 17.77], [3.46, 17.88], [3.56, 17.96]].map(([x, y]) => [x * s, y]), .137)
    // The side leaves bend with the rake, leaving a bead of tile above their lobes.
    fan((u, v, d) => [s * (3.5 + 1.21 * v) + 1.39 * u, 17.94 + 1.38 * v - .775 * u * s, 21.75 + 1.52 * d],
      0, 0, 2, 1, 0, 10)
  }
  const roof = (u: number, v: number): P => [12.92 * u, 19.94 - 3.02 * Math.abs(u), 6.08 + (20.94 - 6.08) * v]
  for (let i = -18; i < 18; i++) for (let j = 0; j < 20; j++) {
    const u = i / 18, U = (i + 1) / 18, v = j / 20, V = (j + 1) / 20
    face('turquoise', [roof(u, V), roof(U, V), roof(U, v), roof(u, v)], .86 + .063 * sin(i * 9.8 + j * 5.8) + .035 * cos(2 * i - j))
  }
  face('turquoise', [roof(-1, 0), roof(0, 0), roof(1, 0)])
  for (const s of sides) {
    const corner: P[] = [[s * 12.92, 16.92, 15.55], [s * 11.808, 17.18, 15.55], [s * 12.92, 17.18, 15.55]]
    face('marble', s > 0 ? corner : corner.reverse())
    const points: XY[] = [[15.55, 16.92], [15.95, 16.92], [15.95, 17.8], [16.06, 17.8], [16.06, 18.04],
      [15.99, 18.09], [15.55, 18.09]]
    fill('marble', points, (z, y) => [s * 12.91, y, z], s < 0)
  }
})
// A shallow elliptical shell, with raised gold seams following the meridians.
function shell(inside: boolean) {
  const count = inside ? 24 : 36, n = 16
  const R = inside ? 9.42 : 10.85, H = inside ? 6.92 : 7.35
  const tile: Mat = inside ? 'tile' : 'turquoise'
  const width = inside ? .093 : .068
  const slope = Math.acos(2.08 / R)
  for (let j = 0; j < n; j++) {
    const ring = (row: number, u: number) => {
      const a = slope * row / n
      const r = R * cos(a)
      const d = Math.abs(u - Math.round(u * count / tau) * tau / count) * r
      const height = d < .001 ? (inside ? -.13 : .097) * Math.min(1, row, n - row) : 0
      const p: P = [(r + height * cos(a)) * sin(u), 20.8 + (H + height) * sin(a), axis + (r + height * cos(a)) * cos(u)]
      // Both sides of the joint must follow the chords of the moulding.
      if (row === 0 || row === n) {
        const segments = row === 0 ? count * 3 : count
        const index = u * segments / tau
        const base = Math.floor(index), f = index - base
        const a0 = base * tau / segments, a1 = (base + 1) * tau / segments
        p[0] = r * ((1 - f) * sin(a0) + f * sin(a1))
        p[2] = axis + r * ((1 - f) * cos(a0) + f * cos(a1))
      }
      const normal = unit(sin(u) * cos(a) / R, sin(a) / H, cos(u) * cos(a) / R)
      return { p, normal }
    }
    for (let i = 0; i < count; i++) {
      const row = (v: number) => {
        const a = i * tau / count, b = (i + 1) * tau / count, w = width / (R * cos(slope * v / n))
        return [a, a + w, (2 * a + b) / 3, (a + 2 * b) / 3, b - w, b].map(u => ring(v, u))
      }
      const lo = row(j), hi = row(j + 1)
      for (let f = 0; f < 5; f++) {
        const rib = f === 0 || f === 4
        const corners = [lo[f], lo[f + 1], hi[f + 1], hi[f]]
        if (inside) corners.reverse()
        const t = .857 + .075 * sin(4 * i + j * 2 + 4.2 * f) + .064 * cos(3 * i - j * 2 + .8 * f)
        face(rib ? 'gold' : tile, corners.map(c => c.p), rib ? 1 : t,
          rib ? undefined : corners.map(c => inside ? [-c.normal[0], -c.normal[1], -c.normal[2]] : c.normal))
      }
    }
  }
}
part('lantern', () => {
  turn(108, [[drum, roofY], [drum, 18.24], [11.31, 18.24], [11.31, 18.57], [11.1, 18.73],
    [11.1, 18.9, 'gold'], [11.1, 20.02, 'tile'], [11.25, 20.08, 'gold'], [11.25, 20.21, 'gold'],
    [11.39, 20.29], [11.39, 20.52], [11.26, 20.61], [10.85, 20.8]], axis)
  shell(false)
})

part('crown', () => {
  turn(36, [[2.08, 20.8 + 7.35 * Math.sqrt(1 - (2.08 / 10.85) ** 2)], [2.23, 28.05, 'bronze'], [2.23, 28.16, 'gold'], [2.06, 28.2, 'gold'],
    [1.93, 28.2, 'bronze'], [1.25, 28.5, 'gold'], [.78, 28.63, 'gold'], [.62, 28.77, 'bronze'],
    [.54, 29.1, 'gold'], [.46, 29.21, 'gold'], [.39, 29.22, 'bronze'], [.36, 29.39, 'gold'],
    [.17, 29.48, 'gold'], [.16, 29.74, 'bronze'], [.27, 29.78, 'gold'], [.343, 29.95, 'gold'],
    [.29, 30.15, 'gold'], [.125, 30.39, 'gold'], [.055, 30.95, 'gold'], [0, 31, 'gold']], axis)
})

part('petal', () => {
  const arc = (r: number, f: number): P[] => seq(13, i => {
    const u = i / 6 - 1, arch = (1 - Math.abs(u) ** 1.45) ** .69
    const a = .292 * f * u
    return [(r + .23 * arch) * sin(a), 28.19 + f * (.21 + 1.15 * arch), (r + .23 * arch) * cos(a)]
  })
  const border = (r: number, f: number): P[] => [[-r * sin(.292 * f), 28.19, r * cos(.292 * f)], ...arc(r, f),
    [r * sin(.292 * f), 28.19, r * cos(.292 * f)]]
  courses([[1.93, 1], [2.06, 1, 'gold'], [2.14, .94, 'gold'], [2.14, .86, 'gold'], [2.03, .76, 'bronze'], [2.04, .64, 'gold'],
    [2.12, .55, 'gold'], [2.05, .49, 'bronze']], (r, f) => border(r, f).reverse(), false)
  for (const [r, f] of [[1.93, 1], [2.05, .49]]) {
    const path = border(r, f)
    for (let i = 1; i < path.length; i++) {
      const p: P[] = [[0, 28.19, r + .09], path[i], path[i - 1]]
      face('gold', f === 1 ? p.reverse() : p)
    }
  }
}, seq(10, i => [0, 0, axis, i * tau / 10]))
const vaultWidth = 9.57
const vaultDepth = 10.68
const springY = 14.1
const rise = 2.39
part('vault', () => {
  const w = vaultWidth, d = vaultDepth, y = springY
  const cross = (u: number, z: number): P => [w * u, y + rise * (1 - u * u), z]
  const section = (z: number) => seq(19, i => cross((i - 9) / 9, z))
  for (const s of sides) {
    const z = s > 0 ? 14.75 : -23.65
    const soffit = section(axis + s * d)
    const end = section(z)
    join('marble', s > 0 ? soffit : end, s > 0 ? end : soffit, .82, false)
    fill('marble', end.map(([x, h]) => [x, h]), (x, h) => [x, h, z], s > 0)
    const returnArch: XY[] = seq(19, i => {
      const u = (i - 9) / 9
      return [axis + d * u, y + rise * (1 - u * u)]
    })
    fill('marble', returnArch, (z, h) => [s * w, h, z], s < 0, .78)
    courses([[10.9, 13.48], [9.5, 13.48], [9.5, 13.68, 'gold'], [9.35, 13.74], [9.35, 13.85],
      [9.14, 14], [9.14, 14.1, 'gold'], [9.57, 14.1]],
      (x, h) => [[s * x, h, -23.65 * s - 4.45 * (1 - s)], [s * x, h, 14.75 * s - 4.45 * (1 - s)]], false)
  }
  // Four pendentives rise to a circular curb.
  for (let k = 0; k < 4; k++) {
    const edge = (i: number): P => {
      const u = (i - 9) / 9
      if (k === 0) return cross(u, axis + d)
      if (k === 2) return cross(-u, axis - d)
      const s = k === 1 ? 1 : -1
      return [s * w, y + rise * (1 - u * u), axis - s * d * u]
    }
    const row = (f: number) => seq<P>(19, i => {
      const [x, h, z] = edge(i), a = (k - .5 + i / 18) * PI / 2
      return [x * (1 - f) + 9.18 * sin(a) * f, h + (16.75 - h) * (1 - (1 - f) ** 2), z * (1 - f) + (axis + 9.18 * cos(a)) * f]
    })
    for (let j = 0; j < 4; j++) join('marble', row((j + 1) / 4), row(j / 4), .88, false)
  }
})

part('cupola', () => {
  turn(72, [[9.42, 20.8], [9.12, 20.62, 'gold'], [9.12, 20.39, 'gold'], [9.36, 20.33],
    [9.36, 20.14], [9.5, 20.06], [9.5, 18.07], [9.36, 18], [9.36, 17.75, 'gold'],
    [9.16, 17.61], [9.16, 17.51, 'gold'], [9.16, 17, 'tile'], [9.16, 16.88, 'gold'], [9.18, 16.75]], axis)
  shell(true)
  turn(24, [[0, 26.76], [.7, 26.98, 'gold'], [1.24, 27.11, 'turquoise'], [1.28, 27.18, 'gold'],
    [1.99, 27.28, 'gold'], [2.08, 20.8 + 6.92 * Math.sqrt(1 - (2.08 / 9.42) ** 2), 'gold']], axis)
})
hall(axis)
await write()
