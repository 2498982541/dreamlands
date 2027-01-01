// One bay of the side arcades in its own frame: x along the wall, y above the ground, z out of the wall (outer face z = 0).
import { leaf, lay } from './ginkgo.ts'
import { Profile, Shape, arch, ashlar, box, checker, degrees, lathe, lerp, mirrored, random, run, steps, trim, wallBase, type P, type V } from './kit.ts'
import { arcade as A, bays, courses, entablature, floor, foot } from './measures.ts'

const half = bays.pitch / 2

/** Outer face: pier strips, spandrels, hood, gold edge, tiled crescent with its fans, gold archivolt. */
export function bayFront() {
  const shape = new Shape(), next = random(3), o = A.outer, z = A.tile
  /** Everything that stands to the right of the opening; mirrored for the left. */
  const right = new Shape(), edge = o + 0.1
  const stones = [0.95, 1, 0.965, 0.985][Symbol.iterator]()
  ashlar(right, [edge, half], courses, () => [], () => stones.next().value!)
  run(right, wallBase(floor, foot), [[edge + 0.13, -0.05], [edge + 0.13, 0], [half, 0]])
  right.face('marble', [[edge, floor, 0], [edge + 0.15, floor, 0], [edge + 0.15, foot, 0], [edge, foot, 0]])
  right.face('marble', [[A.hood, A.string, 0], [half, A.string, 0], [half, A.outerCentre, 0], [A.hood, A.outerCentre, 0]])
  box(right, 'marble', [edge, A.string - 0.09, 0], [A.hood, A.string, 0.08], { open: 'bt' }) // foot of the hood
  right.face('marble', [[o, floor, A.jamb], [o, floor, z], [o, A.impost, z], [o, A.impost, A.jamb]])
  right.face('marble', [[A.inner, floor, A.jamb], [o, floor, A.jamb], [o, A.impost, A.jamb], [A.inner, A.impost, A.jamb]], 0.92)
  lay(right, leaf({ width: 0.6, height: 0.5, relief: 0.05, lobes: 6, rows: [0, 0.55, 1] }), [1.86, 11.2], 32 * degrees, z)
  shape.add(right).add(mirrored(right))

  // Spandrels: rays from the hood to the frame of the bay, one of them into each corner.
  const rise = entablature.bottom - A.outerCentre, corner = Math.atan2(rise, half) / degrees
  const rays = [...steps(0, corner, 6), ...steps(corner, 180 - corner, 12).slice(1), ...steps(180 - corner, 180, 6).slice(1)].map(d => [Math.cos(d * degrees), Math.sin(d * degrees)])
  const around = (reach: (c: number, s: number) => number) => rays.map(([c, s]): V => [c * reach(c, s), A.outerCentre + s * reach(c, s), 0])
  shape.grid('marble', [around((c, s) => Math.min(half / Math.max(1e-6, Math.abs(c)), rise / Math.max(1e-6, s))), around(() => A.hood)])

  // Hood of voussoirs; gold edge from the floor round the arch, then the reveal behind it.
  const h = A.hood - o
  trim(shape, new Profile(h, 0).line('marble', [h, 0.05], [h - 0.05, 0.08], [0.13, 0.08], [0.1, 0.045]), arch(o, A.outerCentre, 18, { foot: A.string }), { tint: (_, i) => i && i < 19 && Math.floor((i - 1) / 2) % 2 ? 0.94 : 1 })
  trim(shape, new Profile(0.1, 0).line('gold', [0.1, 0.045], [0.05, 0.06], [0, 0.03]).line('marble', [0, z]), arch(o, A.outerCentre, 22, { foot: floor }))

  // Tiled crescent between the inner and the outer arch, both running from impost to impost; its edges lie hidden behind the gold.
  const from = (radius: number) => Math.asin((A.impost - A.innerCentre) / radius) / degrees, n = 24
  const inner = arch(A.archivolt, A.innerCentre, n, { from: from(A.archivolt) }), leg = A.outerCentre - A.impost, bend = Math.PI * o
  const outer = steps(-leg, bend + leg, n).map((s): P => s < 0 ? [o, A.outerCentre + s] : s > bend ? [-o, A.outerCentre + bend - s] : [o * Math.cos(s / o), A.outerCentre + o * Math.sin(s / o)])
  shape.grid('tile', [1.06, 0.5, -0.06].map(t => inner.map(([x, y], i): V => [lerp(x, outer[i][0], t), lerp(y, outer[i][1], t), z])), { tint: checker(next) })
  // Archivolt: a heavy gold roll that turns into the soffit.
  const w = A.archivolt - A.inner
  trim(shape, new Profile(w, z).line('gold', [w - 0.01, z + 0.06], ...steps(0, 180, 4).slice(1).map((d): P => [(w - 0.03) * (1 + Math.cos(d * degrees)) / 2, z + 0.05 + 0.13 * Math.sin(d * degrees)]), [0, z - 0.02])
    .line('marble', [0, A.jamb], [0.02, A.jamb - 0.04]), arch(A.inner, A.innerCentre, 20, { from: from(A.inner), foot: A.impost - 0.08 }))
  return lay(shape, leaf({ width: 1.55, height: 1.08, relief: 0.07, lobes: 10, facets: 2, rows: [0, 0.45, 0.88, 1] }), [0, 11.93], 0, z)
}

/** Passage and inner order towards the hall. */
export function bayPassage() {
  const shape = new Shape(), path = arch(A.inner, A.innerCentre, 22, { foot: floor }), wide = arch(A.hall, A.innerCentre, 22, { foot: floor })
  const stone = (_: number, i: number) => i && i < 23 ? (Math.floor((i - 1) / 2) % 2 ? 0.83 : 1) : 0.97
  trim(shape, new Profile(0, A.jamb).line('marble', [0, A.step + 0.05], [0.05, A.step]), path, { tint: stone })
  const at = (p: P, z: number): V => [p[0], p[1], z]
  // Voussoirs, light and shaded in turn, seen from the hall.
  const collar = path.map((p, i): P => [p[0] * (A.inner + 0.05) / A.inner, i && i < 24 ? A.innerCentre + (p[1] - A.innerCentre) * (A.inner + 0.05) / A.inner : p[1]])
  shape.grid('marble', [collar.map(p => at(p, A.step)), wide.map(p => at(p, A.step))], { tint: stone })
  trim(shape, new Profile(0, A.step).line('marble', [0, A.depth + 0.08]).line('gold', [0.0, A.depth + 0.07], [-0.03, A.depth + 0.03], [0, A.depth]), wide)
  return shape
}

/** Slender column of the arcade, gold base and capital. Origin at the axis on the floor. */
export function colonnette() {
  const shape = new Shape(), r = 0.21, cap = 9.18 - floor, top = A.impost - floor
  shape.crease = 62
  box(shape, 'marble', [-0.32, 0, -0.32], [0.32, 0.13, 0.32], { open: 'd' })
  lathe(shape, new Profile(0.3, 0.13).roll('gold', 0.27, 0.03, 3).cavetto('gold', 0.22, 0.48, 2).roll('gold', 0.6, 0.045, 3).line('gold', [r, 0.62])
    .line('marble', [r - 0.015, cap]).roll('gold', cap + 0.1, 0.045, 2).cavetto('gold', 0.31, cap + 0.39, 3), 12)
  box(shape, 'gold', [-0.33, cap + 0.39, -0.33], [0.33, top, 0.33])
  return shape
}
