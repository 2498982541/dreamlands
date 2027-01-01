// The hall, in a frame whose origin is the dome's axis at ground level; both long sides and both vaults are one mesh turned round.
import { curve, leaf, lay, vine } from './ginkgo.ts'
import { Profile, Shape, arch, checker, coffer, degrees, flags, lathe, lerp, mirrored, random, run, steps, tiles, trim, wall, type Material, type P, type Tint, type V } from './kit.ts'
import { arcade as A, bays, body, door, floor, hall as H } from './measures.ts'

const next = random(31), glaze = checker(next)
/** Fields run this far behind the vault that frames them, so that no crack opens between the two polygons. */
const hidden = 0.08
const greatArch = (u: number) => H.spring + H.rise * Math.sqrt(Math.max(0, 1 - (u / H.square) ** 2))

/** Pier or pilaster seen in plan: plain base, sunk shaft, gold capital up to the springing line. */
const order = () => new Profile(0.13, floor).line('marble', [0.13, floor + 0.36]).cavetto('marble', 0.05, floor + 0.46, 2).line('marble', [0.05, floor + 0.5]).roll('marble', floor + 0.6, 0.04, 3).line('marble', [0, floor + 0.64], [0, H.spring - 0.68])
  .line('gold', [0.02, H.spring - 0.68]).roll('gold', H.spring - 0.58, 0.04, 3).line('gold', [0.01, H.spring - 0.56]).cavetto('gold', 0.13, H.spring - 0.22, 3).line('gold', [0.17, H.spring - 0.2], [0.17, H.spring - 0.04], [0.15, H.spring], [0, H.spring])

export function side() {
  const shape = new Shape(), W = H.wall, q = H.square
  /** Wall frame: u along the hall, y up, d out of the wall towards the axis. */
  const at = (u: number, y: number, d = 0): V => [W - d, y, u]
  const pierHalf = bays.pitch / 2 - A.hall
  // Wall over and between the three middle arches, up to the string course.
  for (const k of [-1, 0, 1]) {
    const c = k * bays.pitch, bow = arch(A.hall, A.innerCentre, 22).reverse(), top = bow.map(([x]) => Math.min(H.string, greatArch(c + x) + hidden))
    shape.grid('marble', [bow.map(([x, y]) => at(c + x, y)), bow.map(([x], i) => at(c + x, top[i]))], { tint: () => 0.97 })
  }
  for (const s of [-1, 1]) {
    const c = s * bays.pitch / 2
    shape.grid('marble', [floor, A.innerCentre, H.string].map(y => [at(c - pierHalf, y), at(c + pierHalf, y)]), { tint: () => 0.97 })
    // Pilaster with its capital; a fan opens above it between the arches.
    const p = W - 0.38, h = 0.62
    run(shape, order(), [[W, c - h], [p, c - h], [p, c + h], [W, c + h]])
    shape.face('gold', [[W, H.spring, c - h], [p, H.spring, c - h], [p, H.spring, c + h], [W, H.spring, c + h]])
    const fan = leaf({ width: 2.3, height: 1.9, relief: 0.12, lobes: 10, facets: 2, rows: [0, 0.4, 0.75, 0.94, 1], stalk: 0.22 }), stem = vine([[0, 0], [0, 0.6]], 0.2, 0.22, 0.09)
    for (const [part, y] of [[stem, H.spring], [fan, H.spring + 0.55]] as const) shape.add(part.map(([x, v, d]) => at(c + x, y + v, d)))
  }
  // String course and the tiled lunette above it.
  const end = q * Math.sqrt(1 - ((H.string - H.spring) / H.rise) ** 2)
  run(shape, new Profile(0, H.string - 0.12).line('gold', [0.05, H.string - 0.1]).roll('gold', H.string, 0.05, 3).line('marble', [0.07, H.string + 0.02]).cavetto('marble', 0.2, H.string + 0.16, 3).line('marble', [0.22, H.string + 0.16], [0.22, H.string + 0.28], [0, H.string + 0.32]), [[W, -end], [W, end]])
  const half = (y: number) => (q + hidden) * Math.sqrt(1 - ((y - H.spring) / (H.rise + hidden)) ** 2), field = new Shape()
  const crownY = H.spring + H.rise, heights = [H.string + 0.3, 13.3, 13.95, 14.6, 15.25, 15.9, 16.5, 17.0, 17.35, crownY + 0.05]
  tiles(field, heights, half, 0.72, 0, glaze)
  shape.add(field.map(([x, y, z]) => at(x, y, z)))

  // Soffit of the great arch: a border on each side, coffers between, gold thread on the arris.
  soffit(shape, arch(q, H.spring, 18, { rise: H.rise }), ([x, y], d) => [d, y, x], q, W)

  // Piers of the crossing and the corner pilasters.
  for (const s of [-1, 1]) for (const [a, b] of [[H.square, H.pier], [H.corner, H.end]]) {
    const last = b === H.end ? b + 0.05 : b, path: P[] = [[W, a], [q, a], [q, last], [W, last]], placed = (s > 0 ? path : path.map(([x, z]): P => [x, -z]).reverse())
    run(shape, order(), b === H.end ? (s > 0 ? placed.slice(0, 3) : placed.slice(1)) : placed)
    // Base and capital end flush with the jambs of the arches, where they are seen from outside.
    const points = order().points, shaft = points.findIndex(([d, y]) => !d && y > floor)
    for (const [u, out] of b === H.pier ? [[a, -1], [b, 1]] : [[a, -1]]) for (const [m, end] of [['marble', [[0, floor], ...points.slice(0, shaft + 1)]], ['gold', points.slice(shaft + 1)]] as [Material, P[]][])
      shape.plate(m, end.map(([d, y]): P => [-s * (u + out * d), y]), ([x, y]) => [W, y, -x])
    // Sunk panel with a gold thread on the broad faces.
    if (b === H.pier) {
      const m = s * (a + b) / 2, h = (b - a) / 2 - 0.42, y0 = floor + 1.05, y1 = H.spring - 1.1
      const frame = (k: number, d: number): V[] => [[q - d, y0 + k, m - h + k], [q - d, y0 + k, m + h - k], [q - d, y1 - k, m + h - k], [q - d, y1 - k, m - h + k]]
      shape.grid('gold', [frame(-0.05, 0), frame(-0.03, 0.035), frame(0.01, 0.035), frame(0.03, 0)], { closed: true })
    }
  }
  return shape
}

/** Coffered soffit between two depths; `place` turns a point of the curve and a depth into space, seen from below. */
function soffit(shape: Shape, curve: P[], place: (p: P, depth: number) => V, from: number, to: number) {
  const edge = 0.22, last = curve.length - 1
  for (let i = 0; i < last; i++) {
    const cell = (d0: number, d1: number) => [place(curve[i], d0), place(curve[i + 1], d0), place(curve[i + 1], d1), place(curve[i], d1)]
    shape.face('marble', cell(from, from + edge)); shape.face('marble', cell(to - edge, to))
    coffer(shape, cell(from + edge, to - edge), 0.1, 0.13, ['marble', i % 2 ? 'marble-shade' : 'tile'], 1, 0.16)
  }
}

const crescent = { rx: 7.4, ry: 7.1, r: 4.8, centre: 8.9 }

/** Vault of an end bay: transverse arch, coffered barrel, the side tunnels that cut into it, and the end wall's lunette. */
export function vault() {
  const shape = new Shape(), a = H.vault, b = H.vaultRise, middle = 2 * bays.pitch
  const barrel = (y: number) => a * Math.sqrt(Math.max(0, 1 - ((y - H.spring) / b) ** 2))
  soffit(shape, arch(H.square, H.spring, 18, { rise: H.rise }), ([x, y], d) => [-x, y, d], H.square, H.pier)
  // Back face of the transverse arch, from the arch up to the barrel.
  const ring = (r: number, h: number) => arch(r, H.spring, 18, { rise: h }).map(([x, y]): V => [-x, y, H.pier])
  shape.grid('marble', [ring(H.square, H.rise), ring(a + hidden, b + hidden)])

  // The barrel runs on behind the end wall, so that no light creeps through the joint.
  const split = 13.1, behind = H.end + 0.12, half = new Shape(), bow = arch(A.hall, A.innerCentre, 22)
  // Lower part of the barrel with the tunnel's edge, then the tunnel itself.
  const foot = bow.map(([x, y]): P => [middle + x, Math.max(y, H.spring)])
  const columns: P[] = [[H.pier, H.spring], ...foot.reverse(), [H.corner, H.spring], [behind, H.spring]]
  half.grid('marble', steps(0, 1, 3).map(t => columns.map(([u, y0]): V => { const y = lerp(y0, split + 0.01, t); return [barrel(y), y, u] })))
  half.grid('marble', [bow.map(([x, y]): V => [H.wall, y, middle + x]), bow.map(([x, y]): V => [barrel(Math.max(y, H.spring)), y, middle + x])].map(r => r.reverse()), { tint: (_, i) => Math.floor(i / 2) % 2 ? 0.85 : 1 })
  shape.add(half).add(mirrored(half))
  // Coffers over the crown.
  const start = Math.asin((split - H.spring) / b) / degrees, rows = steps(start, 180 - start, 7).map((d): P => [a * Math.cos(d * degrees), H.spring + b * Math.sin(d * degrees)]), lines = steps(H.pier, behind, 3)
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
    const at = ([x, y]: P, z: number): V => [x, y, z]
    coffer(shape, [at(rows[i], lines[j]), at(rows[i], lines[j + 1]), at(rows[i + 1], lines[j + 1]), at(rows[i + 1], lines[j])], 0.2, 0.24, ['marble', 'tile'], 1, 0.24)
  }
  // Lunette of the end wall.
  // The crescent of the arcades returns here at full size, its leaves standing round the inner arch.
  const wallFrame = ([x, y, d]: V): V => [-x, y, H.end - d], n = 28, { rx, ry, r, centre } = crescent, relief = new Shape()
  const outer = arch(rx, H.spring, n, { rise: ry }), inner = arch(r, centre, n, { from: Math.asin((H.spring - centre) / r) / degrees })
  relief.grid('marble', [arch(a + hidden, H.spring, n, { rise: b + hidden }), outer].map(c => c.map(([x, y]): V => [x, y, 0])), { tint: () => 0.95 })
  relief.grid('tile', steps(1, 0, 4).map(t => inner.map(([x, y], i): V => [lerp(x, outer[i][0], t), lerp(y, outer[i][1], t), 0.03])), { tint: glaze })
  const bead = (x: number) => new Profile(x + 0.24, 0).line('gold', [x + 0.24, 0.09], [x + 0.18, 0.13], [x + 0.06, 0.13], [x, 0.09], [x, 0.02])
  trim(relief, bead(-0.12), outer); trim(relief, bead(-0.12), inner)
  for (const [angle, k] of [[0, 1], [27, 1], [-27, 1], [52, 0.95], [-52, 0.95], [73, 0.9], [-73, 0.9]]) {
    const [s, c] = [Math.sin(angle * degrees), Math.cos(angle * degrees)]
    let out = r; while (Math.hypot(out * s / rx, (centre + out * c - H.spring) / ry) < 1) out += 0.02
    const size = (out - r - 0.5) * k
    lay(relief, leaf({ width: size * 1.15, height: size, relief: 0.05 + size * 0.045, lobes: 10, rows: [0, 0.45, 0.88, 1], stalk: size * 0.1 }), [(r + 0.28) * s, centre + (r + 0.28) * c], angle * degrees, 0.03)
  }
  shape.add(relief.map(wallFrame))
  return shape
}

/** Moulding at the springing line of the end walls. */
const impost = () => new Profile(0, H.spring - 0.24).line('gold', [0.03, H.spring - 0.24]).roll('gold', H.spring - 0.14, 0.04, 3).cavetto('marble', 0.15, H.spring - 0.02, 2).line('marble', [0.17, H.spring - 0.02], [0.17, H.spring + 0.08], [0, H.spring + 0.12])
const plinth = () => new Profile(0.13, floor).line('marble', [0.13, floor + 0.36]).cavetto('marble', 0.05, floor + 0.46, 2).line('marble', [0.05, floor + 0.5]).roll('marble', floor + 0.6, 0.04, 3).line('marble', [0, floor + 0.64])
const courses = [floor + 0.64, 5.4, 7.2, H.spring - 0.24], stone = (): Tint => 0.92 + 0.08 * next()
const bond = (c: number, l: number) => [0, 1, 2, 3, 4, 5].map(i => (i + (c % 2) / 2) * 2.6 + 0.4).filter(x => x < l)

/** Entrance wall from within, with the frame of the doorway. */
export function entranceWall() {
  const shape = new Shape(), z = H.end, i = door.half, o = i + 0.45
  for (const [a, b] of [[H.square, o], [-o, -H.square]]) { for (const moulding of [plinth(), impost()]) run(shape, moulding, [[a, z], [b, z]]); wall(shape, [[a, z], [b, z]], courses, bond, stone) }
  const frame = new Shape()
  trim(frame, new Profile(o - i, -0.02).line('gold', [o - i, 0.08], [0.38, 0.12], [0.3, 0.12], [0.26, 0.06]).line('tile', [0.12, 0.05]).line('gold', [0.09, 0.09], [0.03, 0.09], [0, 0.05], [0, -0.05]), [[i, floor], [i, door.top], [-i, door.top], [-i, floor]])
  // Plain field inside the crescent, for a spray.
  const field = arch(crescent.r, crescent.centre, 20, { from: Math.asin((H.spring - crescent.centre) / crescent.r) / degrees })
  shape.plate('marble', field, ([x, y]) => [-x, y, z], 0.97)
  return shape.add(frame.map(([x, y, d]) => [-x, y, z - d]))
}

/** Altar wall: an arched field of tile with the golden tree, steps, altar and two braziers. */
export function sanctuary() {
  const shape = new Shape(), z = -H.end
  const half = 3.7, spring = 8.9, face = 0.42
  for (const [a, b] of [[-H.square, -half - 1], [half + 1, H.square]]) { for (const moulding of [plinth(), impost()]) run(shape, moulding, [[a, z], [b, z]]); wall(shape, [[a, z], [b, z]], courses, bond, stone) }
  // Everything below stands in the plane of the wall, d out of it.
  const relief = new Shape(), path = arch(half, spring, 26, { foot: floor + 0.75 })
  trim(relief, new Profile(1.1, 0).line('marble', [1.1, face]).line('marble', [1.02, face + 0.06], [0.72, face + 0.06], [0.66, face]).line('marble', [0.44, face]).line('gold', [0.42, face + 0.05], [0.36, face + 0.09], [0.28, face + 0.05], [0.26, face - 0.02], [0.2, face - 0.02], [0.17, face + 0.04], [0.08, face + 0.04], [0, face - 0.06], [0, 0.12]), path, { tint: (_, i) => i && i < 27 && Math.floor((i - 1) / 2) % 2 ? 0.88 : 1 })
  const wide = half + 0.06, chord = (y: number) => y <= spring ? wide : Math.sqrt(wide * wide - (y - spring) ** 2)
  tiles(relief, [floor + 0.75, ...steps(4.5, spring, 7), 9.55, 10.2, 10.85, 11.45, 12.0, 12.4, spring + half + 0.03], chord, 0.62, 0.12, (j, i) => 0.8 * glaze(j, i))
  relief.add(tree().map(([x, y, h]) => [x, y + floor + 1.1, h + 0.12]))
  relief.face('marble', [[-half, floor + 0.75, face], [half, floor + 0.75, face], [half, floor + 0.75, 0.12], [-half, floor + 0.75, 0.12]])
  run(shape, new Profile(0.1, floor).line('marble', [0.1, floor + 0.55]).cavetto('marble', 0, floor + 0.7, 2).line('marble', [0, floor + 0.75]), [[-half - 1.1, z], [-half - 1.1, z + face], [half + 1.1, z + face], [half + 1.1, z]])
  shape.add(relief.map(([x, y, d]) => [x, y, z + d]))

  // Two steps, the altar and its slab.
  const step = (r: number, d: number, y: number, h: number) => {
    run(shape, new Profile(0, y).line('marble', [0, y + h - 0.05], [0.03, y + h - 0.04], [0.03, y + h]), [[-r, z], [-r, z + d], [r, z + d], [r, z]])
    shape.face('marble', [[-r - 0.03, y + h, z + d + 0.03], [r + 0.03, y + h, z + d + 0.03], [r + 0.03, y + h, z], [-r - 0.03, y + h, z]], 0.94)
  }
  step(5.6, 4.4, floor, 0.2); step(4.9, 3.7, floor + 0.2, 0.2)
  const y = floor + 0.4, block: P[] = [[-1.5, z + 1.3], [-1.5, z + 2.5], [1.5, z + 2.5], [1.5, z + 1.3]]
  run(shape, new Profile(0.14, y).line('marble', [0.14, y + 0.12]).cavetto('marble', 0.02, y + 0.24, 3).line('marble', [0, y + 0.24], [0, y + 0.82]).line('gold', [0.03, y + 0.83]).roll('gold', y + 0.91, 0.03, 3).cavetto('marble', 0.18, y + 1.02, 3).line('marble', [0.2, y + 1.02], [0.2, y + 1.14]), block, { closed: true })
  shape.face('marble', [[-1.7, y + 1.14, z + 2.7], [1.7, y + 1.14, z + 2.7], [1.7, y + 1.14, z + 1.1], [-1.7, y + 1.14, z + 1.1]])
  const front = leaf({ width: 0.62, height: 0.5, relief: 0.04, lobes: 8, rows: [0, 0.55, 1] })
  for (const x of [-0.95, 0, 0.95]) shape.add(front.map(([u, v, h]) => [u + x, v + y + 0.28, z + 2.5 + h]))
  for (const x of [-3.3, 3.3]) {
    const bowl = new Shape()
    lathe(bowl, new Profile(0.42, 0).line('bronze', [0.42, 0.06]).cavetto('bronze', 0.1, 0.3, 3).line('bronze', [0.07, 0.8]).roll('bronze', 0.92, 0.05, 3).line('bronze', [0.09, 1.2], [0.3, 1.32], [0.48, 1.5], [0.55, 1.68], [0.58, 1.7], [0.52, 1.7]).line('gold', [0.4, 1.62], [0, 1.58]), 16)
    shape.add(bowl.map(([a, b, c]) => [a + x, b + y, c + z + 2.6]))
  }
  return shape
}

/** The tree of the temple: trunk, six boughs and their leaves, about 7.6 m high. */
function tree() {
  const shape = new Shape(), round = { round: true }
  const big = leaf({ width: 1.75, height: 1.55, relief: 0.13, lobes: 10, facets: 2, rows: [0, 0.45, 0.88, 1], stalk: 0.15 })
  const mid = leaf({ width: 1.25, height: 1.12, relief: 0.1, lobes: 8, facets: 2, rows: [0, 0.45, 0.88, 1], stalk: 0.12 })
  shape.add(vine(curve([[0, 0], [0.05, 1.6], [-0.04, 3.4], [0, 6.1]], 3), 0.5, 0.16, 0.16, round))
  lay(shape, big, [0, 6.0], 0)
  const bough = (points: P[], w: number, leaves: [t: number, angle: number, size: Shape][]) => {
    const half = new Shape(), line = curve(points, 4)
    half.add(vine(line, w, 0.1, 0.11, round))
    for (const [t, angle, size] of leaves) lay(half, size, line[Math.round(t * (line.length - 1))], angle * degrees)
    shape.add(half).add(mirrored(half))
  }
  bough([[0.02, 0.9], [0.7, 1.5], [1.5, 1.6], [2.2, 1.35]], 0.2, [[1, 118, mid], [0.55, 20, mid]])
  bough([[0.02, 2.2], [0.6, 3.0], [1.4, 3.35], [2.1, 3.3]], 0.2, [[1, 82, mid], [0.6, 12, mid]])
  bough([[0, 3.6], [0.45, 4.5], [1.1, 5.0], [1.75, 5.15]], 0.18, [[1, 62, big], [0.5, 2, mid]])
  return shape
}

/** Pavement: a rosette with lobed gold lines under the dome, square slabs around it, sills under the arches. */
export function pavement() {
  const shape = new Shape(), n = 96, y = floor, q = H.square
  type Ring = [radius: number, lobes: number, swing: number]
  const rings: [Ring, 'floor' | 'gold' | 'turquoise' | 'marble-shade'][] = [
    [[0.55, 0, 0], 'gold'], [[0.68, 0, 0], 'floor'], [[1.75, 16, 0.32], 'gold'], [[1.83, 16, 0.32], 'turquoise'], [[2.55, 16, 0.32], 'gold'], [[2.63, 16, 0.32], 'floor'],
    [[5.0, 16, 0.7], 'gold'], [[5.1, 16, 0.7], 'marble-shade'], [[6.3, 16, 0.7], 'gold'], [[6.4, 16, 0.7], 'floor'],
    [[8.75, 0, 0], 'gold'], [[8.85, 0, 0], 'turquoise'], [[9.25, 0, 0], 'gold'], [[9.35, 0, 0], 'floor'],
  ]
  const point = ([r, lobes, swing]: Ring, i: number): V => { const a = i / n * 2 * Math.PI, k = r + (lobes ? swing * (Math.abs(Math.cos(a * lobes / 2)) - 0.5) : 0); return [k * Math.cos(a), y, -k * Math.sin(a)] }
  const line = (ring: Ring) => Array.from({ length: n }, (_, i) => point(ring, i))
  shape.grid('turquoise', [line(rings[0][0]), line([0, 0, 0])], { closed: true })
  rings.slice(1).forEach(([ring], k) => {
    const material = rings[k][1]
    shape.grid(material, [line(ring), line(rings[k][0])], { closed: true, tint: material === 'floor' ? (_, i) => 0.9 + 0.1 * (Math.floor(i / 3) % 2) : undefined })
  })
  // From the circle to the crossing square.
  const last = line(rings[rings.length - 1][0]), square = last.map(([x, , z]): V => { const k = q / Math.max(Math.abs(x), Math.abs(z)); return [x * k, y, z * k] })
  shape.grid('floor', [square, last], { closed: true, tint: () => 0.95 })
  const slabs = (x0: number, x1: number, z0: number, z1: number, nx: number, nz: number) => shape.grid('floor', steps(z1, z0, nz).map(z => steps(x0, x1, nx).map((x): V => [x, y, z])), { tint: () => 0.84 + 0.16 * next() })
  // End bays: slabs, and a path inlaid between door, rosette and altar.
  const inlay = [-1.95, -1.88, -1.6, -1.53, 1.53, 1.6, 1.88, 1.95], strip = ['gold', 'turquoise', 'gold', 'floor', 'gold', 'turquoise', 'gold'] as const
  for (const z of [[q, H.end], [-H.end, -q]] as P[]) {
    for (const x of [[-q, inlay[0]], [inlay[7], q]] as P[]) flags(shape, 'floor', x, z, 4, 4, y, () => 0.86 + 0.14 * next())
    shape.grid((_, i) => strip[i], steps(z[1], z[0], 4).map(d => inlay.map((x): V => [x, y, d])), { tint: (j, i) => i === 3 ? 0.9 + 0.1 * (j % 2) : 1 })
  }
  slabs(q, body.half, -H.end, H.end, 2, 18); slabs(-body.half, -q, -H.end, H.end, 2, 18)
  return shape
}
