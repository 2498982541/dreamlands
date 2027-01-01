// Mast, yard, ropes, oars, rail and lanterns.
import { Matrix4 } from 'three'
import { billow } from './cloth.ts'
import { leaf, type Hull } from './hull.ts'
import { Shape, add, along, ball, bar, both, box, circle, lathe, lerp, move, rope, steps, sweep, table, tau, type Material, type P, type V } from './kit.ts'
import { deck, hull, mast, sheet, wall } from './measures.ts'

export function mastAndFinial() {
  const top = mast.top - deck, profile: P[] = [], kinds: Material[] = []
  const put = (r: number, y: number, m: Material) => { profile.push([r, y]); kinds.push(m) }
  put(0.46, 0, 'bronze'); put(0.46, 0.07, 'bronze'); put(0.36, 0.13, 'bronze'); put(0.33, 0.5, 'bronze'); put(0.385, 0.54, 'gold'); put(0.385, 0.64, 'gold'); put(0.3, 0.68, 'bronze')
  const radius = table([[0.6, 0.285], [top * 0.5, 0.25], [top - 0.6, 0.18]])
  for (const y of [1.5, 2.7, 6.2]) { put(radius(y), y, 'gold'); put(radius(y) + 0.045, y + 0.02, 'gold'); put(radius(y) + 0.045, y + 0.11, 'gold'); put(radius(y), y + 0.13, y < 2 ? 'bronze' : 'wood') }
  put(radius(top - 1.5), top - 1.5, 'bronze'); put(0.25, top - 1.46, 'bronze'); put(0.25, top - 1.34, 'bronze'); put(0.18, top - 1.3, 'wood')
  put(0.17, top - 0.25, 'gold'); put(0.24, top - 0.2, 'gold'); put(0.24, top - 0.08, 'gold'); put(0.15, top - 0.04, 'gold'); put(0.1, top + 0.1, 'gold'); put(0, top + 0.12, 'gold')
  const shape = lathe(j => kinds[j], profile, 10, () => 1, 0, 50).place(move(0, deck, mast.z)), fan = leaf({ width: 1.4, height: 1.05, relief: 0.06, lobes: 8, facets: 2, rows: [0, 0.6, 1], stalk: 0.12 })
  for (const k of [0, 1, 2, 3]) shape.add(fan.place(new Matrix4().makeRotationY(k * tau / 4).setPosition(0, mast.top - 0.02, mast.z)))
  return shape
}

/** Relative to the crossing of yard and mast. */
export function yard(half = 5.55, balls: Material = 'gold') {
  const z = 0.36, shape = bar('wood', steps(-half, half, 6).map((x): V => [x, 0, z]), i => lerp(0.13, 0.085, Math.abs(i / 3 - 1)), 8)
  for (const s of [-1, 1]) {
    shape.add(lathe(balls, [[0.09, -0.3], [0.125, -0.27], [0.125, -0.12], [0.09, -0.08]], 8).place(along([s * half, 0, z], [s, 0, 0])), ball(balls, 0.19, 0.19, 10, 6).place(along([s * (half + 0.14), 0, z], [s, 0, 0])))
  }
  shape.add(lathe('bronze', [[0.14, -0.3], [0.175, -0.27], [0.175, 0.27], [0.14, 0.3]], 8).place(along([0, 0, z], [1, 0, 0])), box('bronze', [-0.1, -0.1, 0.1], [0.1, 0.1, 0.3], { open: 'fb' }))
  for (const u of steps(-1, 1, 18).slice(1, -1).filter(u => Math.abs(u) > 0.06)) {
    const [x, y, sz] = billow(u, 0.012)
    shape.add(sweep('rope', [0, 1, 2, 3, 4, 5, 0].map((k): V => [x, y / 2 + 0.02 + 0.155 * Math.sin(0.4 + k / 6 * tau), (z + sz) / 2 + 0.155 * Math.cos(0.4 + k / 6 * tau)]), () => [[0.03, 0.012], [-0.03, 0.012], [-0.03, -0.012], [0.03, -0.012]], () => [1, 0, 0], { caps: false }))
  }
  return shape
}

/** Foot of a rope on the cap of the bulwark. */
export const cleat = (h: Hull, z: number, side: number): V => { const { sheer, half, normal } = h.sheer(z); return add([side * half, sheer[1] + 0.12, sheer[0]], [side * normal[0], 0, normal[2]], -0.06) }
const eye = lathe('bronze', [[0.09, 0], [0.05, 0.05], [0.085, 0.12], [0, 0.2]], 5)

export function rigging() {
  const shape = new Shape(), head: V = [0, mast.top - 0.12, mast.z], hounds = mast.top - 1.4, y = mast.yard, z = mast.z
  const hold = (a: V, b: V, sag = 0, radius?: number, n?: number) => shape.add(rope(a, b, sag, n, radius), eye.place(move(b[0], b[1] - 0.12, b[2])))
  for (const s of [-1, 1]) {
    shape.add(rope([s * 5.45, y + 0.1, z + 0.36], add(head, [s * 0.16, 0, 0]), 0.12, 4, 0.018), rope([s * 2.7, y + 0.12, z + 0.36], add(head, [s * 0.16, -0.08, 0.05]), 0.03, 3, 0.018))
    const feet = [-0.25, -1.15, -2.05].map(d => cleat(hull, z + d, s)), tops = [0.05, -0.05, -0.14].map((d): V => [s * 0.2, hounds, z + d])
    feet.forEach((f, i) => hold(tops[i], f, 0, 0.03))
    for (let i = 1; i < 19; i++) { const t = i / 21; shape.add(rope(...[0, 2].map((k): V => [0, 1, 2].map(c => lerp(feet[k][c], tops[k][c], t)) as unknown as V) as [V, V], 0, 1, 0.016, 3)) }
    hold([s * 5.45, y - 0.08, z + 0.3], cleat(hull, sheet(455, 0)[0], s), 0.35, 0.02, 6)
    hold([s * 3.3, y - 0.12, z + 0.3], cleat(hull, sheet(470, 0)[0], s), 0.2, 0.02, 5)
    const [cx, cy, cz] = billow(s, 1)
    shape.add(ball('gold', 0.1, 0.1, 6, 4).place(move(cx, y + cy - 0.04, z + cz)))
    hold([cx, y + cy - 0.06, z + cz], cleat(hull, sheet(500, 0)[0], s), 0.1, 0.024, 4)
  }
  shape.add(rope([0, hounds + 0.6, z + 0.12], [0, 3.6, sheet(1346, 0)[0]], 0.25, 8, 0.03), rope([0, hounds + 0.6, z - 0.12], [0, sheet(0, 258)[1], sheet(191, 0)[0]], 0.25, 8, 0.03))
  return shape
}

/** Oar of the port side, level, its pivot at the origin; the blade stands upright as in the pull. */
export function oar({ inboard = 1.2, outboard = 4.3, blade = 1.95, width = 0.46, wood = 'paint-ivory' as Material, trim = 'gold' as Material | null, segments = 8 } = {}) {
  const from = outboard - blade, ring = trim ?? wood
  const rows: [number, number, number, Material][] = [
    [-inboard, 0.035, 0.035, ring], [-inboard + 0.05, 0.055, 0.055, ring], [-inboard + 0.12, 0.04, 0.04, wood], [-0.32, 0.055, 0.055, ring], [-0.28, 0.085, 0.085, ring], [0.42, 0.08, 0.08, ring], [0.47, 0.055, 0.055, wood],
    ...(trim ? [[1.0, 0.053, 0.053, trim], [1.03, 0.075, 0.075, trim], [1.2, 0.075, 0.075, trim], [1.23, 0.052, 0.052, wood]] as [number, number, number, Material][] : []),
    [from, 0.045, 0.05, wood], [from + blade * 0.3, 0.035, width * 0.28, wood], [from + blade * 0.66, 0.026, width * 0.47, wood], [outboard - 0.1, 0.018, width * 0.5, wood], [outboard, 0.012, width * 0.38, wood],
  ]
  return sweep(j => rows[j][3], rows.map(([x]): V => [x, 0, 0]), i => circle(segments, rows[i][1], rows[i][2], tau / 4), () => [0, 0, -1], { crease: 50 })
}

/** Quarter rudder in its place; the pivot in the bracket on the wale is the origin. `inward` reaches with the tiller to the helmsman. */
export function steering(inward: number, { wood = 'paint-ivory' as Material, trim = 'gold' as Material, loom = 'wood' as Material, length = 2.95 } = {}) {
  const d: V = [0.03, -0.87, -0.49], at = (s: number): V => [d[0] * s, d[1] * s, d[2] * s], root = length - 1.7
  const rows: [number, number, number, Material][] = [[-0.95, 0.04, 0.04, trim], [-0.9, 0.09, 0.09, trim], [-0.78, 0.09, 0.09, loom], [-0.2, 0.075, 0.075, trim], [-0.16, 0.1, 0.1, trim], [0.16, 0.1, 0.1, trim], [0.2, 0.075, 0.075, loom],
    [root - 0.25, 0.07, 0.07, trim], [root - 0.2, 0.095, 0.095, trim], [root - 0.02, 0.09, 0.1, wood], [root + 0.35, 0.05, 0.27, wood], [root + 1.0, 0.04, 0.33, wood], [length - 0.12, 0.025, 0.3, wood], [length, 0.015, 0.2, wood]]
  const shape = sweep(j => rows[j][3], rows.map(([s]) => at(s)), i => circle(8, rows[i][1], rows[i][2], tau / 4), () => [1, 0, 0], { crease: 50 })
  const [x, y, z] = at(-0.55)
  shape.add(bar(loom, [[x, y, z], [x - inward * 0.5, y + 0.02, z + 0.1], [x - inward, y - 0.12, z + 0.16]], i => [0.045, 0.04, 0.032][i], 6), ball(trim, 0.055, 0.055, 6, 4).place(move(x - inward, y - 0.12, z + 0.16)))
  return shape
}
export const steeringPivot = (h: Hull, z: number, drop = 0.1): V => { const y = h.sheer(z).sheer[1] - drop; return [h.half(z, y) + 0.24, y, z] }
export const bracket = (p: V, material: Material = 'gold') => new Shape().add(lathe(material, [[0.11, -0.13], [0.16, -0.1], [0.16, 0.1], [0.11, 0.13]], 10).place(along(p, [-0.03, 0.87, 0.49])), box(material, [p[0] - 0.36, p[1] - 0.07, p[2] - 0.09], [p[0] - 0.1, p[1] + 0.07, p[2] + 0.09], { open: 'lr' }))

const tall = (segments: number) => lathe('bronze', [[0.105, 0], [0.105, 0.045], [0.06, 0.09], [0.048, 0.24], [0.085, 0.33], [0.1, 0.38], [0.1, 0.45], [0.05, 0.49]], segments, j => [1, 0.8, 0.9, 1, 1, 1, 0.9][j], 0, 50)
const low = lathe('bronze', [[0.075, 0], [0.045, 0.07], [0.04, 0.2], [0.065, 0.26], [0.065, 0.33], [0, 0.35]], 6, () => 1, 0, 50)

/** Rail over the bulwark: turned posts and a bar, open where one steps aboard. */
export const gate = [sheet(638, 0)[0], sheet(700, 0)[0]] as const
export function rail() {
  const side = new Shape(), on = (x: number, up: number): V => { const [a, b, c] = cleat(hull, sheet(x, 0)[0], 1); return [a, b - 0.12 + up, c] }
  const line = (xs: number[], up: number | ((x: number) => number)) => side.add(bar('bronze', xs.map(x => on(x, typeof up === 'number' ? up : up(x))), 0.034, 6))
  const strong = [[239, 282, 325, 371], [1100, 1139, 1176, 1210, 1242]], tallPost = tall(8)
  for (const xs of strong) for (const x of xs) side.add(tallPost.place(move(...on(x, 0))))
  line(strong[0], 0.43); line([...strong[1], 1262, 1284, 1306], table([[1242, 0.43], [1306, 0.22]]))
  const run = [[410, 465, 520, 580], [760, 816, 875, 933, 990, 1046]], ends: number[] = [638, 700]
  for (const x of ends) side.add(tallPost.place(move(...on(x, 0))))
  for (const xs of run) for (const x of xs) side.add(low.place(move(...on(x, 0))))
  line([371, 390, ...run[0], 638], 0.3); line([700, ...run[1], 1100], 0.3)
  side.add(bracket(steeringPivot(hull, helmZ)))
  return both(side)
}
export const helmZ = sheet(302, 0)[0]

const lampPosts = [sheet(371, 0)[0], sheet(1139, 0)[0]]
export const lamps = lampPosts.flatMap(z => [1, -1].map((s): V => { const [x, y, d] = cleat(hull, z, s); return [x, y - 0.12 + 1.02, d] }))
export function lantern(metal: Material = 'gold') {
  const r = 0.17, shape = new Shape().add(
    lathe(metal, [[0.035, -0.54], [0.035, -0.3], [0.09, -0.27], [0.06, -0.22], [0.2, -0.2], [0.2, -0.16], [r - 0.02, -0.15]], 6, () => 1, 0, 30),
    lathe('glass', [[r - 0.03, -0.15], [r, 0.17]], 6, () => 1, 0, 20),
    lathe(metal, [[r + 0.05, 0.16], [r + 0.05, 0.19], [0.13, 0.28], [0.05, 0.33], [0.03, 0.4], [0.05, 0.44], [0, 0.5]], 6, () => 1, 0, 30),
  )
  for (let i = 0; i < 6; i++) { const a = i / 6 * tau, p = (q: number, y: number): V => [q * Math.cos(a), y, -q * Math.sin(a)]; shape.add(bar(metal, [p(r - 0.02, -0.17), p(r + 0.012, 0.18)], 0.017, 3, 1, false)) }
  return shape
}
export const lanterns = () => lamps.reduce((s, p) => s.add(lantern().place(move(...p))), new Shape())

export const oarPivot = (z: number, side: number): V => { const { at } = hull.skin(z, sheet(0, 331.5)[1]); return [side * (at[0] - wall / 2), at[1], z] }
