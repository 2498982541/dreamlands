// Crooked mast, slanting yard, torn black sail with its crimson border, slack ropes, oars.
import { mark } from '../galley/cloth.ts'
import { Shape, add, along, bar, both, circle, clamp, lathe, lerp, move, random, rope, smooth, steps, sweep, table, tau, type P, type Tint, type V } from '../galley/kit.ts'
import { Net, within } from '../galley/mesh2d.ts'
import { cleat } from '../galley/rig.ts'
import { gate, hook, ribHeight, ribs } from './body.ts'
import { aft, deck, hull, mast, slope } from './measures.ts'

const crookAt = table([[0, 0], [0.3, 0.05], [0.6, -0.06], [1, 0.05]]), rake = -0.5
/** Middle of the mast at a height; it leans aft and is not straight. */
export const spar = (y: number): V => { const t = (y - deck) / (mast.top - deck); return [crookAt(t), y, mast.z + rake * (t - (mast.yard - deck) / (mast.top - deck))] }

export function mastAndSpars() {
  const heights = [deck - 0.05, deck + 0.12, deck + 0.14, 2.6, 4.2, 5.8, 7.4, 8.8, mast.top - 0.1, mast.top + 0.55], radius = [0.36, 0.33, 0.24, 0.23, 0.215, 0.195, 0.17, 0.15, 0.12, 0.015]
  const shape = sweep(j => j < 2 ? 'wood-dark' : 'tar', heights.map(spar), i => circle(7, radius[i]), () => [1, 0, 0], { crease: 50, tint: j => 0.8 + 0.2 * (j % 2) })
  for (const y of [3.3, 6.6, 8.2]) { const r = table(heights.map((h, i): P => [h, radius[i]]))(y); shape.add(lathe('rope', [[r, -0.13], [r + 0.035, -0.1], [r + 0.035, 0.1], [r, 0.13]], 7).place(along(spar(y), [0, 1, -0.05]))) }
  return shape
}

const tilt = (x: number): V => [x * Math.cos(slope), x * Math.sin(slope), 0.3]
export function yard() {
  // Two spars fished together, one end broken off.
  const shape = bar('tar', [-5.9, -4, -2, 0.5, 1.4].map(tilt), i => [0.05, 0.085, 0.11, 0.12, 0.09][i], 6), over = [-1.3, 0.5, 2.6, 4.6, 5.3].map(x => add(tilt(x), [0, 0.15, 0.02]))
  shape.add(bar('tar', over, i => [0.08, 0.115, 0.1, 0.075, 0.06][i], 6, 0.8))
  for (const x of [-0.95, -0.2, 0.5, 1.1]) shape.add(lathe('rope', [[0.15, -0.09], [0.2, -0.06], [0.2, 0.06], [0.15, 0.09]], 6).place(along(add(tilt(x), [0, 0.075, 0]), [Math.cos(slope), Math.sin(slope), 0])))
  for (const u of steps(-1, 1, 13)) { const p = billow(u, 0.01), q = tilt(p[0] / Math.cos(slope)); shape.add(rope(add(q, [0, 0.12, -0.02]), [p[0], p[1] - 0.05, p[2]], 0, 1, 0.022, 3)) }
  return shape
}

const wide = 5.1, high = 5.9
const billow = (u: number, v: number): V => {
  const x = u * (4.95 - 0.25 * Math.sin(Math.PI * v) + 0.35 * v * v)
  return [x, x * Math.tan(slope) * (1 - 0.75 * v) - 0.2 - v * (5.55 - 0.45 * (1 - u * u)), 0.32 + 1.25 * (1 - 0.8 * Math.abs(u) ** 2.4) * Math.sin(Math.PI * 0.82 * v ** 0.85) + 0.1 * Math.sin(u * 9) * v - 0.35 * v * v * u ** 4]
}
/** Foot of the sail from port to starboard: rents that run upwards; the corners hold. */
const foot: P[] = [[5.1, 5.9], [4.75, 5.55], [4.45, 5.75], [4.2, 4.9], [4.1, 3.95], [3.95, 5.0], [3.6, 5.5], [3.2, 5.2], [2.75, 5.7], [2.3, 5.35], [1.95, 5.6], [1.6, 4.6], [1.5, 3.5], [1.25, 4.7], [0.8, 5.45], [0.3, 5.1], [-0.2, 5.6], [-0.75, 5.3], [-1.3, 5.75], [-1.9, 5.45], [-2.3, 5.65], [-2.65, 4.8], [-2.85, 4.35], [-3.0, 5.0], [-3.4, 5.6], [-3.9, 5.35], [-4.4, 5.8], [-4.75, 5.6], [-5.1, 5.9]]
const holes: P[][] = [[[-2.7, 2.1], [-2.35, 1.75], [-2.05, 2.05], [-2.2, 2.75], [-2.5, 2.9]], [[3.0, 2.9], [3.3, 2.7], [3.45, 3.2], [3.15, 3.55]], [[0.35, 1.1], [0.6, 0.95], [0.62, 1.5], [0.42, 1.65]]]

export function sail() {
  const net = new Net(), shape = Object.assign(new Shape(), { crease: 70 }), group = 2e9, border = 0.34
  const across = steps(-wide, wide, 17), down = steps(0, high, 13)
  const outline: P[] = [...across.map((a): P => [a, 0]), ...down.slice(1, -1).map((b): P => [wide, b]), ...foot, ...down.slice(1, -1).toReversed().map((b): P => [-wide, b])]
  const inner: P[] = [[-wide + border, border], [wide - border, border], ...down.slice(2, 12).map((b): P => [wide - border, b]), ...foot.slice(1, -1).map(([a, b]): P => [clamp(a * 0.965, border - wide, wide - border), b - border]), ...down.slice(2, 12).toReversed().map((b): P => [border - wide, b])]
  net.border(outline).border(inner)
  for (const h of holes) net.border(h)
  for (const b of down.slice(1, -1)) for (const a of across.slice(1, -1)) if (net.distance([a, b]) > 0.2) net.point([a, b])
  const spots = net.points.map(([a, b]) => billow(a / wide, b / high)), free = net.points.map(([a, b]): Tint => { const [u, v] = [Math.abs(a / wide), b / high]; return mark(smooth(0, 0.35, v) * (1 - smooth(0.8, 1, u) * smooth(0.75, 1, v))) })
  for (const t of net.triangles()) {
    const m = [0, 1].map(k => t.reduce((s, i) => s + net.points[i][k] / 3, 0)) as unknown as P
    if (!within(outline, m) || holes.some(h => within(h, m))) continue
    const order = [t[0], t[2], t[1]]
    shape.triangle(within(inner, m) ? 'cloth-sail' : 'cloth-red', order.map(i => spots[i]), order.map(i => free[i]), group)
  }
  return shape
}

/** Rag at the masthead. */
export function pennant() {
  const n = 9, rows = steps(0, 1, n).map((t, i) => [-1, 0, 1].map((s): V => [0.22 * t * Math.sin(t * 8 + s * 0.4), s * 0.17 * (1 - 0.55 * t) + (i % 2 && s ? -0.05 * s : 0) - 0.35 * t * t + 0.1 * Math.sin(t * 7), -2.1 * t]))
  return Object.assign(new Shape(), { crease: 70 }).grid('cloth-sail', rows, { vertexTint: j => mark(smooth(0, 0.5, j / n)) })
}

/** Low black hood over the helm on three hoops, torn at the edge. */
export const awningAt: V = [0, aft.floor, -17.35]
const hood = (u: number, v: number): V => {
  const z = lerp(1.9, -1.75, v), w = lerp(1.62, 1.08, v), sag = 0.12 * Math.abs(Math.sin(v * Math.PI * 2)), a = u * 1.25
  return [w * Math.sin(a) / Math.sin(1.25), 1.72 + 0.95 * (Math.cos(a) - Math.cos(1.25)) / (1 - Math.cos(1.25)) - sag * (1 - 0.6 * u * u), z]
}
export function awning() {
  const us = steps(-1, 1, 10), vs = steps(0, 1, 10), next = random(3), shape = Object.assign(new Shape(), { crease: 60 })
  const free = (u: number, v: number) => Math.abs(Math.sin(v * Math.PI * 2)) * (1 - 0.6 * u * u)
  const rows = vs.map(v => [...us.map(u => hood(u, v))])
  shape.grid('cloth-sail', rows, { vertexTint: (j, i) => mark(free(us[i], vs[j])) })
  for (const s of [1, -1]) {
    const edge = steps(0, 1, 14).map(v => hood(s, v)), hang = edge.map((p, i): V => [p[0] + s * 0.03, p[1] - (i % 2 ? 0.34 : 0.12) - 0.14 * next(), p[2]]), order = (l: V[]) => s > 0 ? l.toReversed() : l
    shape.grid('cloth-sail', [order(hang), order(edge)], { vertexTint: j => mark(j ? 0.2 : 1) })
  }
  return shape
}

/** Two slack ropes threaded through the ribs, the hoops of the hood. */
export function rail() {
  const side = new Shape(), at = (z: number, h: number): V => { const s = hull.sheer(z), t = h * ribHeight(z); return add([s.half, s.sheer[1] + t, s.sheer[0]], s.normal, 0.02 - 0.12 * t * t) }
  for (const h of [0.36, 0.72]) for (const part of [ribs.filter(z => z < gate[0]), ribs.filter(z => z > gate[1])]) {
    const line = part.flatMap((z, i) => i + 1 < part.length ? [at(z, h), add(mix2(at(z, h), at(part[i + 1], h)), [0, -0.07, 0])] : [at(z, h)])
    side.add(bar('rope', line, 0.026, 4, 0.9, false))
  }
  const shape = both(side)
  for (const v of [0.02, 0.5, 0.98]) {
    const arch = steps(-1, 1, 10).map(u => add(add(hood(u, v), awningAt), [0, -0.035, 0])), foot = (p: V, s: number): V => [Math.sign(p[0]) * Math.min(Math.abs(p[0]) + s, hull.half(p[2], aft.floor + 0.2) - 0.16), aft.floor - 0.02, p[2]]
    shape.add(bar('tar', [foot(arch[0], 0.12), ...arch, foot(arch[10], 0.12)], 0.036, 5))
  }
  return shape
}
const mix2 = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]

export function rigging() {
  const shape = new Shape(), next = random(8), head = spar(mast.top - 0.35), y = mast.yard, z = mast.z
  const knot = lathe('rope', [[0.05, -0.06], [0.09, 0], [0.05, 0.08], [0, 0.09]], 5), hold = (a: V, b: V, sag: number, radius = 0.024) => shape.add(rope(a, b, sag, 5, radius), knot.place(move(...b)))
  const world = (p: V): V => [p[0], p[1] + y, p[2] + z]
  for (const s of [-1, 1]) {
    const feet = [-0.35, -1.3, -2.25].map(d => cleat(hull, z + d, s)), tops = [0, 1, 2].map((i): V => add(head, [s * 0.1, -0.2 * i, -0.05]))
    feet.forEach((f, i) => hold(tops[i], f, 0.06, 0.03))
    // Ladder with rungs missing.
    for (let i = 1; i < 18; i++) if (next() > 0.22) { const t = i / 21, p = (k: number): V => [0, 1, 2].map(c => lerp(feet[k][c], tops[k][c], t)) as unknown as V; shape.add(rope(p(0), add(p(2), [0, 0.06 * (next() - 0.5), 0]), 0, 1, 0.017, 3)) }
    const end = world(tilt(s > 0 ? 5.2 : -5.8))
    shape.add(rope(end, head, 0.35, 5, 0.018))
    hold(end, cleat(hull, -9.6, s), 0.9, 0.02)
    const clew = world(billow(s, 1))
    hold(clew, cleat(hull, -7.9, s), 0.2)
  }
  shape.add(rope(head, [0, 3.3, 21.2], 0.5, 8, 0.03), rope(head, [0, 5.5, -22.45], 0.6, 8, 0.03))
  // Ends that nobody has cut.
  for (const [x, l] of [[-4.6, 1.3], [3.4, 0.9]]) { const a = world(tilt(x)); shape.add(rope(a, add(a, [0.1, -l, -0.15]), 0, 1, 0.018, 3)) }
  return shape
}

/** Origin where the oar leaves its bag; nothing of it is modelled inside the hull. */
export function oar() {
  const rows = [[0.02, 0.048, 0.048], [2.9, 0.038, 0.042], [3.35, 0.03, 0.12], [4.35, 0.022, 0.19], [4.62, 0.012, 0.13]]
  return sweep('wood-dark', rows.map(([x]): V => [x, 0, 0]), i => circle(6, rows[i][1], rows[i][2], tau / 4), () => [0, 0, -1], { crease: 50, tint: j => [0.8, 0.5, 0.45, 0.35][j] })
}

export const lampAt: V = [0, hook[1] - 0.86, hook[2]]
/** The one light of the ship. */
export function lantern() {
  const shape = bar('bronze', [hook, add(hook, [0, -0.4, 0])], 0.02, 4), r = 0.24, glass = lathe('glass', [[r * 0.62, -0.27], [r, -0.05], [r * 0.92, 0.16], [r * 0.6, 0.24]], 8, () => 1, 0, 60)
  const cage = lathe('bronze', [[0, -0.42], [0.08, -0.36], [r * 0.7, -0.3], [r * 0.7, -0.26], [r * 0.6, -0.26]], 8, () => 0.8).add(lathe('bronze', [[r * 0.6, 0.22], [r + 0.03, 0.22], [r * 0.9, 0.29], [0.07, 0.42], [0.03, 0.47], [0, 0.48]], 8, () => 0.8))
  for (let i = 0; i < 4; i++) { const a = i / 4 * tau + 0.3; cage.add(bar('bronze', [[r * 0.68, -0.28], [r + 0.025, -0.05], [r * 0.95, 0.24]].map(([q, h]): V => [q * Math.cos(a), h, q * Math.sin(a)]), 0.018, 3, 0.8, false)) }
  return shape.add(glass.place(move(...lampAt)), cage.place(move(...lampAt)))
}
