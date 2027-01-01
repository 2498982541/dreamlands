// Drum, outer dome and crown, and the shell seen from the hall. Origin: the dome's axis at ground level.
import { curve, leaf, vine } from './ginkgo.ts'
import { Profile, Shape, checker, degrees, lathe, lerp, mix, random, steps, type P, type V } from './kit.ts'
import { crown, dome, drum as D, hall } from './measures.ts'

const fold = 2 * Math.PI / D.folds
/** Point on a drum or dome: angle from the middle of the fold (which faces +z), radius, height. */
const around = (a: number, r: number, y: number): V => [r * Math.sin(a), y, r * Math.cos(a)]

/** Splits a polyline (radius, height) into n pieces of equal length. */
function even(line: P[], n: number) {
  const length = [0]
  line.slice(1).forEach((p, i) => length.push(length[i] + Math.hypot(p[0] - line[i][0], p[1] - line[i][1])))
  return steps(0, length[length.length - 1], n).map((s): P => {
    const i = Math.min(line.length - 2, Math.max(0, length.findIndex(l => l >= s - 1e-9) - 1)), t = (s - length[i]) / (length[i + 1] - length[i])
    return [lerp(line[i][0], line[i + 1][0], t), lerp(line[i][1], line[i + 1][1], t)]
  })
}

export function drumRings() {
  const shape = new Shape(), n = D.folds * 2
  lathe(shape, new Profile(D.base, 17.7).line('marble', [D.base, 18.42]).cavetto('marble', D.base - 0.12, 18.52, 2).roll('marble', 18.76, 0.07, 3).line('marble', [D.wall + 0.1, 18.82])
    .roll('gold', 18.93, 0.05, 2).line('gold', [D.wall, D.frieze]), n)
  lathe(shape, new Profile(D.wall, D.cornice).line('gold', [D.wall + 0.05, D.cornice]).roll('gold', D.cornice + 0.11, 0.05, 2).line('marble', [D.wall + 0.07, D.cornice + 0.12]).cavetto('marble', 11.94, 20.46, 3)
    .line('marble', [11.98, 20.46], [11.98, 20.66]).ovolo('marble', 12.08, 20.8, 2).line('marble', [12.08, 20.86], [dome[0][0] - 0.05, D.top]), n)
  return shape
}

const eye = (width: number, bottom: number, top: number, n: number) => steps(0, 360, n).slice(0, -1).map((d): P => {
  const a = d * degrees, s = Math.sin(a)
  return [width / 2 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 1.25, (bottom + top) / 2 + (top - bottom) / 2 * s]
})

/** One of 32 folds of the frieze: tiles, half a fan's ground on each side, and a gold-rimmed eye that lights the hall. */
export function drumFold() {
  const shape = new Shape(), n = 16, outer = eye(0.5, D.frieze + 0.13, D.cornice - 0.12, n), w = fold * D.wall / 2
  const next = random(8), wrap = (r: number) => ([x, y]: P): V => around(x / D.wall, r, y)
  // Tiles right and left of the eye, and a frame of four-sided faces around it.
  const box: P[] = outer.map(([x, y], i) => { const a = i / n * 2 * Math.PI, m = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [Math.cos(a) * m * 0.42, (D.frieze + D.cornice) / 2 + Math.sin(a) * m * (D.cornice - D.frieze) / 2] })
  const rim = eye(0.59, D.frieze + 0.07, D.cornice - 0.06, n), hole = eye(0.42, D.frieze + 0.17, D.cornice - 0.16, n)
  shape.grid('tile', [box.map(wrap(D.wall)), rim.map(wrap(D.wall))], { closed: true, tint: () => 0.88 + 0.08 * next() })
  const y = steps(D.frieze, D.cornice, 3)
  for (const side of [-1, 1]) {
    const x = side < 0 ? steps(-w, -0.415, 2) : steps(0.415, w, 2)
    shape.grid('tile', y.map(b => x.map(a => wrap(D.wall)([a, b]))), { tint: checker(next) })
  }
  // Rim, then the reveal widening towards the hall with a steep sill.
  shape.grid('gold', [rim.map(wrap(D.wall)), outer.map(wrap(D.wall + 0.06)), hole.map(wrap(D.wall + 0.03)), hole.map(wrap(D.wall - 0.12))], { closed: true })
  // Glazed near the outside, so that the eye reads as part of the frieze; white where it opens to the hall.
  const inner = window(n).map(([a, b]): V => around(a / hall.drum, hall.drum, b)), outside = hole.map(wrap(D.wall - 0.12))
  shape.grid(j => j ? 'marble' : 'tile', [outside, outside.map((p, i) => mix(p, inner[i], 0.45)), inner], { closed: true, tint: (j, i) => j ? i > n / 2 ? 0.8 : 0.65 : 0.6 })
  return shape
}

const sill = 18.32, head = 20.1
/** Outline of the window towards the hall, arch-headed, counted like the eye. */
function window(n: number): P[] {
  return Array.from({ length: n }, (_, i): P => {
    const a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), half = 0.52
    if (s >= -1e-9) return [half * c, head - half + half * s]
    const m = 1 / Math.max(Math.abs(c), Math.abs(s))
    return [half * c * m, lerp(head - half, sill, Math.abs(s) * m)]
  })
}

const pieces = 13
/** One of 32 gores: gold rib on the left edge, tiles swelling between the ribs and darker beside them. */
export function gore() {
  const shape = new Shape(), glaze = checker(random(21)), across = [-1, -0.5, 0, 0.5, 1]
  shape.crease = 60
  const line = even(dome, pieces), normal = line.map((_, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(pieces, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
  })
  const rib = (r: number) => 0.05 + 0.045 * r / 11
  const at = (i: number, offset: number, side: number, lift: number): V => {
    const r = line[i][0], a = side * fold / 2 + offset / r
    return around(a, r + normal[i][0] * lift, line[i][1] + normal[i][1] * lift)
  }
  shape.grid('tile', line.map(([r], i) => across.map(s => {
    const half = fold * r / 2 - rib(r)
    return at(i, 0, s * half / (fold * r / 2), 0.11 * fold * r * (1 - s * s))
  })), { tint: (j, i) => glaze(j, i) * (i % 3 ? 1 : 0.88) })
  shape.grid('gold', line.map(([r], i) => [[-1, 0], [-0.55, 0.085], [0.55, 0.085], [1, 0]].map(([o, h]) => at(i, o * rib(r), -1, h * (0.55 + 0.45 * r / 11)))))
  return shape
}

/** Pointed petal with a rolled rim round a hollow; its foot stands on the crown ring, facing +z. */
export function petal() {
  const shape = new Shape(), n = 14, h = crown.height, w = 1.2
  shape.crease = 50
  const outline = steps(0, 1, n).map((t): P => {
    const s = Math.abs(t * 2 - 1), v = 1 - s ** 1.5
    return [Math.sign(0.5 - t) * w / 2 * (v < 0.4 ? 1 : (1 - ((v - 0.4) / 0.6) ** 2.1) ** 0.8), v * h]
  })
  const lean = (x: number, y: number, z: number): V => [x, y, z + crown.radius - x * x * 0.22 + 0.1 * (y / h) ** 2]
  const loop = (k: number, z: number) => outline.map(([x, y]) => lean(x * k, y > 0 ? Math.max(0, h * 0.35 + (y - h * 0.35) * k) : 0, z))
  const spine = outline.map(([, y]) => lean(0, y * 0.45, -0.22))
  shape.grid('gold', [loop(1, -0.08), loop(1, 0.03), loop(0.93, 0.08), loop(0.84, 0.03), loop(0.8, -0.08), loop(0.45, -0.19), spine], { tint: (j, i) => j < 3 ? 1 : [0.5, 0.62, 0.8][j - 3] * (i < n / 2 ? 0.92 : 1) })
  shape.grid('gold', [spine.map(([x, y, z]): V => [x, y, z - 0.03]), loop(1, -0.07)], { tint: () => 0.72 })
  return shape
}

export function crownCore() {
  const shape = new Shape(), f = crown.foot
  shape.crease = 50
  lathe(shape, new Profile(2.36, f - 0.06).line('gold', [2.44, f - 0.05]).roll('gold', f + 0.13, 0.08, 3).line('gold', [2.36, f + 0.14], [1.95, f + 0.16])
    .line('gold', [1.55, f + 0.42], [1.05, f + 0.82], [0.6, f + 1.12], [0.34, f + 1.3], [0.2, f + 1.45]), 32, { tint: j => j > 4 ? 0.8 : 1 })
  lathe(shape, new Profile(0.2, 29.45).roll('gold', 29.57, 0.06, 3).roll('gold', 29.68, 0.045, 3).line('gold', [0.15, 29.74], [0.24, 29.84], [0.34, 29.99], [0.36, 30.1], [0.31, 30.23], [0.2, 30.36], [0.12, 30.5], [0.075, 30.72], [0, crown.tip]), 16)
  return shape
}

const shellFoot: P = [10.3, hall.drumTop + 0.1], shellRise = 6.3
const shell: P[] = steps(0, 86, 24).map(d => [shellFoot[0] * Math.cos(d * degrees), shellFoot[1] + shellRise * Math.sin(d * degrees)])

/** Mouldings seen from below: the great ring over the pendentives and the cornice under the shell. */
export function hallRings() {
  const shape = new Shape(), y = hall.spring + hall.rise, r = hall.square, n = 64
  // Drawn downwards because the visible side looks at the axis.
  lathe(shape, new Profile(shellFoot[0], hall.drumTop + 0.12).line('gold', [10.16, hall.drumTop + 0.12]).roll('gold', hall.drumTop, -0.05, 3).line('marble', [10.2, hall.drumTop - 0.03]).cavetto('marble', 10.45, 20.55, 2).line('marble', [hall.drum, 20.52], [hall.drum, 20.44]), n)
  lathe(shape, new Profile(hall.drum, 18.24).line('marble', [r - 0.3, 18.2]).line('gold', [r - 0.32, 18.18]).roll('gold', 18.04, -0.05, 2).line('marble', [r - 0.28, 18.02], [r - 0.28, 17.82]).cavetto('marble', r - 0.05, 17.56, 2).line('gold', [r - 0.05, 17.53]).roll('gold', 17.4, -0.045, 2).line('gold', [r, 17.38], [r + 0.1, y - 0.02]), n)
  return shape
}

/** One of 32 folds of the inner drum wall, with the window's opening. */
export function hallFold() {
  const shape = new Shape(), w = fold * hall.drum / 2, hole = window(16), y0 = 18.23, y1 = 20.46
  const wrap = ([x, y]: P): V => around(x / hall.drum, hall.drum, y)
  const frame = hole.map(([x, y], i): P => { const a = i / 16 * 2 * Math.PI, m = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [Math.cos(a) * m * w, Math.sin(a) > 0.99 * Math.SQRT1_2 ? y1 : Math.sin(a) < -0.99 * Math.SQRT1_2 ? y0 : y] })
  shape.grid('marble', [hole.map(wrap), frame.map(wrap)], { closed: true })
  // Gold thread round the opening.
  const ring = (k: number, r: number) => hole.map(([x, y]) => around(x * k / hall.drum, r, 19.2 + (y - 19.2) * k))
  shape.grid('gold', [ring(1, hall.drum), ring(1.05, hall.drum - 0.06), ring(1.12, hall.drum)], { closed: true })
  return shape
}

/** One of 16 fields of the shell: gold rib, tiles deep at the foot and light at the top, a fan and leaves rising to the eye. */
export function shellField() {
  const shape = new Shape(), next = random(5), wide = 2 * Math.PI / 16, rows = 11
  shape.crease = 60
  const line = even(shell, rows), across = steps(-1, 1, 4)
  const height = (s: number) => { const f = Math.min(rows - 1e-6, Math.max(0, s / total * rows)), i = Math.floor(f); return [lerp(line[i][0], line[i + 1][0], f - i), lerp(line[i][1], line[i + 1][1], f - i)] as P }
  const total = line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0)
  // Seen from inside, so columns run the other way round.
  shape.grid('tile', line.map(([r, y]) => across.map(s => around(-s * wide / 2, r, y))), { tint: j => { const t = 0.62 + 0.33 * j / rows; return t + 0.08 * (next() - 0.5) } })
  shape.grid('gold', line.map(([r, y], i) => {
    const w = 0.05 + 0.08 * r / 10, [a, b] = [line[Math.max(0, i - 1)], line[Math.min(rows, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
    return [[-1, 0], [-0.6, 0.12], [0.6, 0.12], [1, 0]].map(([o, h]) => around(wide / 2 - o * w / r, r + nx * h * (0.4 + 0.6 * r / 10), y + ny * h * (0.4 + 0.6 * r / 10)))
  }))
  const on = (part: Shape, start: number) => shape.add(part.map(([u, v, h]) => {
    const [r, y] = height(start + v), [r2, y2] = height(start + v + 0.05), l = Math.hypot(r2 - r, y2 - y) || 1
    return around(-u / r, r - (y2 - y) / l * h, y + (r2 - r) / l * h)
  }))
  on(vine(curve([[0, 0], [0, 0.75]], 2), 0.13, 0.18, 0.07), 0)
  on(leaf({ width: 2.7, height: 2.1, relief: 0.12, lobes: 10, facets: 2, rows: [0, 0.45, 0.88, 1], stalk: 0.2 }), 0.7)
  on(leaf({ width: 1.35, height: 1.1, relief: 0.09, lobes: 8, rows: [0, 0.5, 0.88, 1], stalk: 0.11 }), 3.6)
  on(leaf({ width: 0.85, height: 0.75, relief: 0.07, lobes: 6, rows: [0, 0.55, 1], stalk: 0.09 }), 5.6)
  on(leaf({ width: 0.5, height: 0.5, relief: 0.05, lobes: 4, rows: [0, 0.6, 1], stalk: 0.07 }), 7.2)
  return shape
}

/** Boss at the top of the shell. */
export function boss() {
  const top = shellFoot[1] + shellRise, shape = new Shape()
  shape.crease = 50
  lathe(shape, new Profile(0, top - 0.56).line('gold', [0.2, top - 0.5], [0.36, top - 0.34], [0.5, top - 0.16], [0.8, top - 0.12], [0.88, top - 0.22], [0.98, top - 0.2], [1.02, top - 0.02]), 24)
  return shape
}

/** Curved triangle between two great arches, corner towards +x +z, with a fan growing out of the pier. */
export function pendentive() {
  const shape = new Shape(), q = hall.square, k = hall.rise / q, m = 6
  const height = (r: number) => hall.spring + k * Math.sqrt(Math.max(0, 2 * q * q - r * r))
  // Columns meet the arches in the same points as their soffits do.
  const eighth = steps(90, 0, 9).map(d => Math.atan(Math.cos(d * degrees))), columns = [...eighth, ...eighth.slice(0, -1).reverse().map(a => Math.PI / 2 - a)]
  const at = (a: number, t: number): V => {
    const edge = q / Math.max(Math.cos(a), Math.sin(a)), low = height(edge), high = hall.spring + hall.rise, y = lerp(low, high, t)
    const r = Math.sqrt(2 * q * q - ((y - hall.spring) / k) ** 2)
    return [r * Math.sin(a), y, r * Math.cos(a)]
  }
  shape.grid('marble', steps(0, 1, m).map(t => [...columns].reverse().map(a => at(a, t))))
  const on = (part: Shape, y0: number) => shape.add(part.map(([u, v, h]) => {
    const y = Math.min(y0 + v * 0.86, hall.spring + hall.rise - 0.05), r = Math.sqrt(2 * q * q - ((y - hall.spring) / k) ** 2) - h * 0.8, a = Math.PI / 4 - u / r
    return [r * Math.sin(a), y - h * 0.6, r * Math.cos(a)]
  }))
  on(vine([[0, 0], [0, 1.6], [0, 3.3]], 0.14, 0.22, 0.12), 11.8)
  on(leaf({ width: 3.7, height: 3, relief: 0.17, lobes: 12, facets: 3, rows: [0, 0.3, 0.6, 0.85, 0.96, 1], stalk: 0.24 }), 14.6)
  return shape
}
