// Podium, stairs, walls, entablature, attic, porch roof and pediment, in the temple's own frame.
import { leaf, spray } from './ginkgo.ts'
import { Profile, Shape, checker, coffer, flags, lerp, mirrored, move, random, run, steps, tiles, trim, wall, wallBase, type P, type V } from './kit.ts'
import { attic, bays, body, courses, dome, door, drum, entablature as E, floor, foot, podium as D, porch, roof, stairs } from './measures.ts'

const next = random(11), stone = () => 0.93 + 0.07 * next(), glaze = checker(next)
/** Butt joints at a pitch, shifted by half a block in every other course. */
const bond = (pitch: number) => (course: number, length: number) => Array.from({ length: 41 }, (_, i) => length / 2 + (i - 20 + (course % 2) / 2) * pitch)

export function podium() {
  const shape = new Shape(), low = 0.72, high = 2.45
  const path: P[] = [[D.porchHalf, D.porchFront], [D.porchHalf, D.front], [D.half, D.front], [D.half, D.back], [-D.half, D.back], [-D.half, D.front], [-D.porchHalf, D.front], [-D.porchHalf, D.porchFront]]
  const profile = new Profile(0.42, 0).line('marble', [0.42, 0.44], [0.39, 0.48]).cavetto('marble', 0.03, low - 0.04, 4).line('marble', [0.03, low], [0, low])
    .line(null, [0, high]).line('marble', [0.05, high], [0.05, high + 0.08]).cavetto('marble', 0.2, high + 0.24, 3).line('marble', [0.24, high + 0.24], [0.24, floor - 0.06], [0.21, floor])
  run(shape, profile, path)
  wall(shape, path, [low, 1.36, high], bond(2.6), stone)
  // Ends of plinth and cap beside the cheeks of the stairs.
  const gap = profile.materials.indexOf(null) + 1, ends: P[][] = [[[0, 0], ...profile.points.slice(0, gap)], [...profile.points.slice(gap), [0, floor]]]
  for (const s of [-1, 1]) for (const end of ends) shape.plate('marble', end.map(([a, b]): P => [s * (D.porchHalf + a), b]), ([a, b]) => [a, b, D.porchFront])

  // Pavement around the body and in the porch.
  const slab = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number) =>
    shape.grid('marble', steps(z1, z0, nz).map(z => steps(x0, x1, nx).map((x): V => [x, floor, z])), { tint: () => 0.88 + 0.1 * next() })
  const out = 0.21
  for (const s of [-1, 1]) {
    const across = (a: number, b: number) => s > 0 ? [a, b] as const : [-b, -a] as const
    const [x0, x1] = across(body.half, D.half + out), [x2, x3] = across(porch.recess, D.porchHalf + out)
    slab(x0, D.back - out, x1, D.front + out, 1, 14)
    slab(x2, D.front + out, x3, D.porchFront, 2, 3)
  }
  slab(-body.half, D.back - out, body.half, body.back + 0.95, 10, 1)
  flags(shape, 'marble', [-porch.recess, porch.recess], [porch.wall, D.porchFront], 12, 4, floor, () => 0.88 + 0.1 * next())
  return shape
}

export function flight() {
  const shape = new Shape(), n = stairs.count, rise = floor / n, going = (stairs.foot - stairs.top) / (n - 1), w = stairs.half
  for (let i = 0; i < n; i++) {
    const y = i * rise, z = stairs.foot - i * going, back = i === n - 1 ? z : z - going
    const cuts = steps(-w, w, 7).map((x, k) => k && k < 7 ? x + (i % 2 ? 0.8 : -0.8) : x), tint = cuts.map(() => 0.88 + 0.12 * next())
    const row = (depth: number, height: number) => cuts.map((x): V => [x, height, depth])
    // Riser, shadow line under the nosing, tread.
    shape.grid('marble', [row(z - 0.035, y), row(z - 0.035, y + rise - 0.07), row(z, y + rise - 0.055), row(z, y + rise - 0.012), row(z - 0.012, y + rise), row(back - 0.035, y + rise)], { tint: (_, k) => tint[k] })
  }
  // Sloping cheeks that end in a low block, as in the front elevation and the plan.
  const part = new Shape(), a = stairs.half, b = stairs.cheek, high = 1.44, z0 = stairs.top, z1 = 23.55, front = stairs.foot + 0.12, lip = 0.07
  const top = floor + 0.02, low = high - 0.1
  part.face('marble', [[b, 0, z1], [b, 0, z0], [b, top - 0.16, z0], [b, low - 0.16, z1]])
  const cap: P[] = [[b, -0.16], [b + lip, -0.13], [b + lip, -0.02], [b + lip - 0.02, 0], [a - lip + 0.02, 0], [a - lip, -0.02], [a - lip, -0.13], [a, -0.16], [a, -0.6]]
  part.grid('marble', cap.map(([x, y]) => [[x, low + y, z1], [x, top + y, z0]] as V[]))
  run(part, new Profile(0.12, 0).line('marble', [0.12, 0.3]).cavetto('marble', 0, 0.42, 2).line('marble', [0, high - 0.2]).cavetto('marble', 0.07, high - 0.1, 2).line('marble', [0.09, high - 0.1], [0.09, high - 0.02], [0.07, high]),
    [[a - 0.06, front], [b + 0.06, front], [b + 0.06, z1], [a - 0.06, z1]], { closed: true })
  part.face('marble', [[a - 0.13, high, front + 0.07], [b + 0.13, high, front + 0.07], [b + 0.13, high, z1 - 0.07], [a - 0.13, high, z1 - 0.07]])
  return shape.add(part).add(mirrored(part))
}

const reach = bays.count / 2 * bays.pitch, blind = 1.5 * bays.pitch, backWall = body.back + 0.35

export function walls() {
  const half = new Shape(), top = E.bottom, all = [...courses, 12.2, top]
  // Plan contour of the right half, outside on the right: porch wall, anta, corner strip; then the back corner.
  const inFront = body.front - body.strip, behind = body.back + body.strip
  const contours: P[][] = [
    [[door.frame, porch.wall], [porch.recess, porch.wall], [porch.recess, body.front], [body.corner, body.front], [body.corner, inFront], [body.half, inFront], [body.half, bays.centre + reach]],
    [[body.half, bays.centre - reach], [body.half, behind], [body.corner, behind], [body.corner, body.back], [body.corner - body.strip, body.back], [body.corner - body.strip, backWall], [blind, backWall]],
  ]
  for (const path of contours) {
    run(half, wallBase(floor, foot), path)
    wall(half, path, all, bond(3.8), stone)
  }
  // The joint at 12.2 ends where the plain spandrels of the arcades begin.
  const stop = (at: (depth: number) => P) => half.triangle('marble', [[0, 12.218], [0, 12.182], [0.022, 12.2]].map(([d, y]): V => { const [x, z] = at(d); return [x, y, z] }))
  stop(d => [body.half - d, bays.centre + reach]); stop(d => [blind, backWall + d])
  // Soffit between the wall plane and the corner strips that stand proud.
  half.face('marble', [[body.half, top, inFront], [body.corner, top, inFront], [body.corner, top, behind], [body.half, top, behind]].reverse() as V[], 0.85)
  half.face('marble', [[body.corner - body.strip, top, backWall], [0, top, backWall], [0, top, body.back], [body.corner - body.strip, top, body.back]], 0.85)
  const shape = new Shape().add(half).add(mirrored(half))
  // Wall over the door; reveal of the doorway.
  wall(shape, [[-door.frame, porch.wall], [door.frame, porch.wall]], [door.frameTop, 12.2, top], bond(4.5), stone)
  trim(shape, new Profile(0, porch.wall - 0.02).line('marble', [0, 13.6]), [[door.half, floor], [door.half, door.top], [-door.half, door.top], [-door.half, floor]], { tint: () => 0.95 })
  shape.grid('marble', [porch.wall, 13.6].map(z => steps(-door.half, door.half, 4).map((x): V => [x, floor, z])), { tint: stone })
  return shape
}

/** Contour of the entablature: body and porch in one line. */
const contour: P[] = [[porch.half, body.front], [body.corner, body.front], [body.corner, body.back], [-body.corner, body.back], [-body.corner, body.front], [-porch.half, body.front], [-porch.half, porch.front], [porch.half, porch.front]]
const tileTop = E.cornice

export function entablature() {
  const shape = new Shape(), y = E.bottom
  run(shape, new Profile(-0.01, y).line('marble', [0.03, y], [0.03, y + 0.26], [0.07, y + 0.275], [0.07, y + 0.53]).cavetto('marble', 0.13, y + 0.62, 2).line('marble', [0.14, y + 0.62], [0.14, y + 0.72])
    .line('gold', [0.07, y + 0.725]).roll('gold', y + 0.87, 0.06, 4).line('gold', [0.05, y + 0.875], [0.05, E.frieze], [0, E.frieze]).line(null, [0, tileTop])
    .line('gold', [0.05, tileTop], [0.05, tileTop + 0.03]).ovolo('gold', 0.17, tileTop + 0.13, 3).line('gold', [0.19, tileTop + 0.13], [0.19, tileTop + 0.17])
    .line('marble', [0.24, tileTop + 0.18], [0.24, tileTop + 0.27]).line('marble', [0.5, tileTop + 0.3], [0.5, tileTop + 0.52]).cyma('marble', 0.67, tileTop + 0.78, 2).line('marble', [0.68, tileTop + 0.8])
    .line('gold', [0.71, tileTop + 0.81]).roll('gold', E.top, 0.035, 3).line('marble', [-0.1, E.top + 0.05]), contour, { closed: true })
  contour.forEach((a, i) => {
    const b = contour[(i + 1) % contour.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(3, Math.round(l / 0.36))
    shape.grid('tile', steps(E.frieze, tileTop, 3).map(h => steps(0, 1, n).map((t): V => [lerp(a[0], b[0], t), h, lerp(a[1], b[1], t)])), { tint: glaze })
  })
  return shape
}

/** Where the frieze carries its motifs: plan point, direction of the wall's outside, full motif or single fan. */
export function friezePlaces() {
  const places: { at: P; angle: number; full: boolean }[] = [], along = (a: P, b: P, n: number, full: boolean) => {
    for (let i = 0; i < n; i++) places.push({ at: [lerp(a[0], b[0], (i + 0.5) / n), lerp(a[1], b[1], (i + 0.5) / n)], angle: Math.atan2(-(b[1] - a[1]), b[0] - a[0]), full })
  }
  const counts = [1, 19, 12, 19, 1, 3, 11, 3]
  contour.forEach((a, i) => along(a, contour[(i + 1) % contour.length], counts[i], counts[i] > 3))
  return places
}
const band = tileTop - E.frieze
export const friezeMotif = () => spray({ height: band * 0.95, reach: 0.98, relief: 0.055, lobes: 8, facets: 2, side: 0.36, sideLobes: 4, stem: 0.03, rows: [0, 0.6, 1], span: 1 })
export const friezeFan = () => leaf({ width: 1.02, height: 0.84, relief: 0.05, lobes: 8, facets: 2, rows: [0, 0.6, 1] })
export const friezeFoot = E.frieze + 0.02

export function atticAndDeck() {
  const shape = new Shape(), hidden = 10.9, y = attic.top
  const path: P[] = [[hidden, body.front], [body.corner, body.front], [body.corner, body.back], [-body.corner, body.back], [-body.corner, body.front], [-hidden, body.front]]
  run(shape, new Profile(-0.06, E.top + 0.04).line('marble', [-0.06, y - 0.34]).cavetto('marble', 0.03, y - 0.24, 2).line('marble', [0.05, y - 0.24], [0.05, y - 0.04], [0.01, y], [-0.6, y], [-0.6, attic.deck]), path)
  // Deck from the attic to the drum, left out where the porch roof covers it.
  const x = body.corner - 0.6, z0 = body.back + 0.6 - bays.centre, z1 = body.front - 0.6 - bays.centre, n = 64, r = drum.base - 0.02
  const corners = [Math.atan2(x, z1), Math.PI - Math.atan2(x, -z0)]
  const angles = [...new Set([...steps(0, Math.PI, n / 2), ...corners])].sort((a, b) => a - b).filter(a => a > 0.57)
  const edge = (a: number): V => { const [s, c] = [Math.sin(a), Math.cos(a)], k = Math.min(x / Math.max(1e-6, s), c > 0 ? z1 / c : z0 / Math.min(-1e-6, c)); return [s * k, attic.deck, c * k + bays.centre] }
  const half = new Shape().grid('marble-shade', [angles.map(edge), angles.map((a): V => [r * Math.sin(a), attic.deck, r * Math.cos(a) + bays.centre])], { tint: () => 0.92 + 0.08 * next() })
  return shape.add(half).add(mirrored(half))
}

const slope = (x: number) => roof.apex - roof.slope * Math.abs(x)
/** Section of the eave, x and height, from the cornice to the edge of the roof. */
const eave: P[] = [[13.06, E.top + 0.01], [13.3, 17.13], [13.4, 17.23], [roof.eave, 17.27], [roof.eave, slope(roof.eave)]]
/** Where a line of the raking cornice, `drop` below the roof, meets the eave or the cornice beneath. */
function eaveEnd(drop: number) {
  const ledge = (roof.apex - drop - E.top) / roof.slope
  if (ledge <= eave[0][0]) return ledge
  let x: number = roof.eave
  for (let i = 0; i < 80; i++) {
    const y = slope(x) - drop, k = Math.max(1, eave.findIndex(p => p[1] >= y - 1e-9)), [a, b] = [eave[k - 1], eave[k]]
    x = lerp(a[0], b[0], Math.max(0, (y - a[1]) / (b[1] - a[1])))
  }
  return x
}

export function pediment() {
  const shape = new Shape(), z = roof.front, plane = porch.front - 0.04, ledge = E.top
  // Raking cornice: height below the roof line, depth. Every line runs to the eave or dies on the cornice.
  const raking: { material: 'gold' | 'tile' | 'marble'; at: P[] }[] = [
    { material: 'gold', at: [[0, z - 0.4], [0, z - 0.03], [0.04, z], [0.23, z], [0.27, z - 0.05]] },
    { material: 'tile', at: [[0.3, z - 0.1], [0.44, z - 0.12], [0.6, z - 0.17], [0.7, z - 0.27], [0.73, z - 0.32]] },
    { material: 'gold', at: [[0.75, z - 0.27], [0.86, z - 0.25], [0.97, z - 0.27], [1.0, z - 0.33]] },
    { material: 'marble', at: [[1.02, z - 0.36], [1.17, z - 0.37]] },
    { material: 'gold', at: [[1.19, z - 0.31], [1.26, z - 0.32], [1.32, z - 0.42], [1.38, z - 0.55], [1.44, z - 0.63], [1.48, z - 0.68], [1.5, z - 0.76], [1.52, plane]] },
  ]
  const points = raking.flatMap(r => r.at), materials = raking.flatMap(r => r.at.map(() => r.material))
  const ends = points.map(([drop, depth]): V => { const x = eaveEnd(drop); return [x, slope(x) - drop, depth] })
  shape.grid(j => materials[j + 1], ends.map(([x, y, d]): V[] => [[x, y, d], [0, roof.apex + y - slope(x), d], [-x, y, d]]))
  // Its end turns into the moulding of the eave.
  const free = ends.slice(0, ends.findIndex(p => p[1] < ledge + 0.01) + 1)
  const cap = new Shape().grid(j => materials[free.length - 1 - j], free.map(([x, y, d]): V[] => [[x, y, d], [x, y, z - 0.4]]).reverse())
  shape.add(cap).add(mirrored(cap))
  // Tympanum.
  const apex = roof.apex - 1.52, half = (y: number) => (apex - y) / roof.slope
  tiles(shape, [...steps(ledge, apex - 0.35, 8)], half, 0.62, plane, glaze)
  shape.face('tile', [[-half(apex - 0.35), apex - 0.35, plane], [half(apex - 0.35), apex - 0.35, plane], [0, apex, plane]], 0.9)
  return shape
}
/** The great motif, used in the tympanum and again in the lunettes of the hall. */
export const greatSpray = () => spray({ height: 3.85, reach: 5.2, relief: 0.17, lobes: 12, facets: 3, side: 0.66, lean: 44, stem: 0.17, rows: [0, 0.3, 0.6, 0.85, 0.96, 1], span: 4 })
export const tympanum = move(0, E.top, porch.front - 0.04)

export function porchRoof() {
  const half = new Shape(), front = roof.front - 0.4, parapet = body.front - 0.35
  /** Radius of drum or dome at a height, a little inside the visible surface. */
  const core = (y: number) => {
    if (y <= drum.top) return drum.wall - 0.1
    const i = dome.findIndex(p => p[1] > y), [a, b] = [dome[i - 1], dome[i]]
    return lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])) - 0.12
  }
  const low = (roof.apex - attic.deck) / roof.slope, turn = 11
  const xs = [low, turn, ...steps(turn, 0, 11).slice(1)], back = (x: number) => x > turn ? 1.2 : bays.centre + Math.sqrt(Math.max(0, core(slope(x)) ** 2 - x * x))
  const at = (x: number, z: number): V => [x, slope(x), z]
  // Square courses, cut where they meet drum and dome.
  half.grid('tile', steps(front, back(turn), 20).map(z => xs.map(x => at(x, Math.max(z, back(x))))).map(r => r.reverse()), { tint: glaze })
  half.grid('tile', steps(front, parapet, 6).map(z => [at(low, z), at(roof.eave, z)]), { tint: glaze })
  half.triangle('tile', [at(low, back(low)), [turn + 0.3, attic.deck, back(turn)], at(turn, back(turn))], [0.8, 0.8, 0.8])
  run(half, new Profile(body.corner - 0.65, E.top + 0.01).line('tile', ...eave.slice(0, 3)).line('gold', ...eave.slice(3)), [[0, front + 0.05], [0, parapet]])
  // Ridge roll.
  half.grid('gold', [front, back(0)].map(z => [[0, 0.14], [0.1, 0.1], [0.17, -0.07]].map(([x, y]): V => [x, roof.apex + y, z])))
  return new Shape().add(half).add(mirrored(half))
}

/** Beams over the columns and the coffered ceiling behind them. */
export function porchCeiling() {
  const shape = new Shape(), y = E.bottom, inner = porch.columns[2] - 1.25, front = porch.axis - 1.25, up = y + 0.5
  const down = (points: P[]) => shape.face('marble', points.map(([x, z]): V => [x, y, z]).reverse(), 0.93)
  down([[-porch.half, porch.front], [porch.half, porch.front], [porch.half, front], [-porch.half, front]])
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [inner, porch.half] : [-porch.half, -inner]
    down([[a, front], [b, front], [b, body.front], [a, body.front]])
    const [c, d] = s > 0 ? [inner, porch.recess] : [-porch.recess, -inner]
    down([[c, body.front], [d, body.front], [d, porch.wall], [c, porch.wall]])
  }
  run(shape, new Profile(0, y).line('marble', [0, y + 0.2]).line('gold', [0.03, y + 0.21]).roll('gold', y + 0.29, 0.03, 3).ovolo('marble', 0.14, up, 2), [[inner, porch.wall], [-inner, porch.wall], [-inner, front], [inner, front]].map(([x, z]): P => [x, z]).reverse() as P[], { closed: true })
  const xs = steps(-inner + 0.14, inner - 0.14, 11), zs = steps(porch.wall + 0.14, front - 0.14, 2)
  for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++)
    coffer(shape, [[xs[i], up, zs[j]], [xs[i + 1], up, zs[j]], [xs[i + 1], up, zs[j + 1]], [xs[i], up, zs[j + 1]]], 0.17, 0.26, ['marble', 'tile'], 1, 0.26)
  return shape
}

/** Tiled frame of the doorway with real joints, small leaves and gold mouldings. */
export function doorFrame() {
  const shape = new Shape(), z = porch.wall, o = door.frame, i = door.half + 0.2, topIn = door.top + 0.36, topOut = door.frameTop
  const jambs = (x: number, top: number): P[] => [[x, floor], [x, top], [-x, top], [-x, floor]]
  trim(shape, new Profile(0, z).line('gold', [0, z + 0.1], [-0.03, z + 0.13], [-0.09, z + 0.13], [-0.12, z + 0.08], [-0.16, z + 0.08], [-0.16, z + 0.02]), jambs(o, topOut))
  // Inner frame: jamb mouldings, and a deeper lintel with its own cornice.
  trim(shape, new Profile(0.2, z + 0.02).line('gold', [0.2, z + 0.09], [0.15, z + 0.12], [0.06, z + 0.12], [0.03, z + 0.07], [0, z + 0.07], [0, z - 0.02]), jambs(door.half, door.top))
  const lintel = new Shape()
  run(lintel, new Profile(0.03, door.top + 0.2).line('gold', [0.12, door.top + 0.2]).ovolo('gold', 0.2, door.top + 0.28, 2).line('gold', [0.22, door.top + 0.28], [0.22, topIn], [0.02, topIn]), [[-i, z - 0.3], [-i, z], [i, z], [i, z - 0.3]])
  shape.add(lintel)

  // Tiles stand 8 mm proud of the pale bed.
  const bed = z + 0.02, size = 0.355, gap = 0.012
  const field = (x0: number, y0: number, x1: number, y1: number) => {
    shape.face('marble-shade', [[x0, y0, bed], [x1, y0, bed], [x1, y1, bed], [x0, y1, bed]], 0.9)
    const nx = Math.round((x1 - x0) / size), ny = Math.round((y1 - y0) / size)
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
      const [l, r, d, u] = [lerp(x0, x1, a / nx) + gap, lerp(x0, x1, (a + 1) / nx) - gap, lerp(y0, y1, b / ny) + gap, lerp(y0, y1, (b + 1) / ny) - gap]
      const loop = (k: number, h: number): V[] => [[l + k, d + k, h], [r - k, d + k, h], [r - k, u - k, h], [l + k, u - k, h]], t = glaze(b, a)
      shape.grid('tile', [loop(0, bed), loop(0.008, bed + 0.01)], { closed: true, tint: () => t }).face('tile', loop(0.008, bed + 0.01), t)
    }
  }
  field(i, floor, o - 0.16, topOut - 0.16); field(-o + 0.16, floor, -i, topOut - 0.16); field(-i, topIn, i, topOut - 0.16)
  // Leaves climb the jambs, large and small in turn, and meet over the door.
  const large = leaf({ width: 0.62, height: 0.56, relief: 0.045, lobes: 6, rows: [0, 0.55, 1], stalk: 0.06 }), small = leaf({ width: 0.4, height: 0.38, relief: 0.035, lobes: 4, rows: [0, 0.6, 1], stalk: 0.045 })
  const put = (big: boolean, x: number, y: number, angle: number) => {
    const h = big ? 0.28 : 0.19, [s, c] = [Math.sin(angle), Math.cos(angle)]
    shape.add((big ? large : small).map(([u, v, w]) => [x + u * c + (v - h) * s, y - u * s + (v - h) * c, w + bed + 0.008]))
  }
  const x = (i + o - 0.16) / 2
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) put(k % 2 === 0, s * x, floor + 0.5 + k * 0.76, s * (k % 4 - 1.5) * 0.22)
  for (let k = -3; k <= 3; k++) put(k % 2 === 0, k * 1.05, (topIn + topOut - 0.16) / 2, k * 0.09)
  return shape
}

