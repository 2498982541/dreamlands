// Everything the wind moves. COLOR_0.r is 0 where the cloth is held and 1 where it is free.
import { Shape, clamp, lerp, smooth, steps, tau, table, type Material, type P, type Tint, type V } from './kit.ts'
import { Net, within } from './mesh2d.ts'

export const mark = (free: number): V => [clamp(free), 1, 1]

const wide = 5.3, high = 6.4, teeth = 18, centre: P = [0, 3.05], disc = 0.95, reach = 2.6
/** The spread sail relative to the middle of the yard; u from -1 to 1 across, v from the yard down to the foot. */
export const billow = (u: number, v: number): V => [
  u * (5.1 - 0.14 * Math.sin(Math.PI * v) + 0.62 * v ** 2.2),
  -0.2 - v * (6.75 - 0.72 * (1 - u * u)),
  0.42 + 1.55 * (1 - 0.82 * Math.abs(u) ** 2.6) * Math.sin(Math.PI * 0.8 * v ** 0.8) - 0.5 * v * v * u ** 4,
]
const held = (u: number, v: number) => smooth(0, 0.4, v) * (1 - smooth(0.72, 1, Math.abs(u)) * smooth(0.66, 1, v))

/** One flame of the sun: outline and turquoise heart. */
function flame(k: number) {
  const angle = k / 14 * tau, at = (r: number, off: number): P => {
    const a = angle + off / r
    return [centre[0] + Math.sin(a) * r, centre[1] - Math.cos(a) * r]
  }
  const width = table([[0, 0.213], [0.12, 0.2], [0.35, 0.215], [0.6, 0.165], [0.82, 0.1], [1, 0.01]]), wave = (t: number) => 0.17 * Math.sin(t * tau * 0.95) * (0.35 + 0.65 * t)
  const ts = [0, 0.14, 0.32, 0.5, 0.67, 0.83], line = (edge: number, from: number, tip: number): P[] => {
    const r = (t: number) => lerp(disc, reach, t), used = ts.slice(from)
    return [...used.map(t => at(r(t), wave(t) - width(t) + edge)), at(r(tip), wave(tip)), ...used.toReversed().map(t => at(r(t), wave(t) + width(t) - edge))]
  }
  return { outer: line(0, 0, 1), heart: line(0.055, 1, 0.92) }
}

export function sail() {
  const net = new Net(), flames = Array.from({ length: 14 }, (_, k) => flame(k)), sun = Array.from({ length: 28 }, (_, i): P => [centre[0] + disc * Math.sin(i / 28 * tau), centre[1] - disc * Math.cos(i / 28 * tau)])
  const across = steps(-wide, wide, teeth), tooth = across.slice(1).flatMap((b, i) => { const a = across[i], m = (a + b) / 2; return [[[a, 0], [b, 0], [m, 0.52]], [[a, high], [b, high], [m, high - 0.52]]] as P[][] })
  for (const f of flames) net.border(f.outer).border(f.heart)
  net.border(sun)
  for (const t of tooth) net.border(t)
  const down = steps(0, high, 13)
  for (const side of [-wide, wide]) net.border(down.map((b): P => [side, b]), false)
  for (const b of down.slice(1, -1)) for (const a of across.slice(1, -1)) if (net.distance([a, b]) > 0.2) net.point([a, b])
  const shape = Object.assign(new Shape(), { crease: 80 }), group = 1e9
  const spots = net.points.map(([a, b]) => billow(a / wide, b / high)), free = net.points.map(([a, b]): Tint => mark(held(a / wide, b / high)))
  for (const t of net.triangles()) {
    const [a, b, c] = t.map(i => net.points[i]), m: P = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]
    if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-5) continue
    const kind: Material = flames.some(f => within(f.heart, m)) ? 'cloth-emblem' : within(sun, m) || flames.some(f => within(f.outer, m)) ? 'gold' : tooth.some(p => within(p, m)) ? 'cloth-red' : 'cloth-sail'
    // Seen from the bow, z forward: the net runs downwards, so its turn is reversed.
    const order = [t[0], t[2], t[1]]
    shape.triangle(kind, order.map(i => spots[i]), order.map(i => free[i]), group)
  }
  return shape
}

/** Swallow-tailed streamer blown aft from its hoist at the origin. */
export function streamer(length: number, width: number, material: Material = 'cloth-red') {
  const shape = Object.assign(new Shape(), { crease: 80 }), n = 16, split = 0.45
  const at = (t: number, s: number): V => {
    const w = width * lerp(0.55, 1, smooth(0, 0.3, t)) * (t > split ? 1 : 1), tail = clamp((t - split) / (1 - split)), half = Math.abs(s)
    // Each half of the cloth narrows to its own tip beyond the split.
    const low = lerp(0, 0.3, tail) + tail * tail * 0.42, high = lerp(1, 0.72, tail), y = Math.sign(s) * lerp(low, high, half) * w / 2 + Math.sign(s) * tail * width * 0.18
    const wave = smooth(0, 0.25, t)
    return [0.1 * length * wave * Math.sin(t * 7.5 + 0.4 + s * 0.25) * (0.5 + t * 0.6), y + 0.045 * length * wave * Math.sin(t * 8.6 + s * 0.5) - 0.03 * length * t, -t * length]
  }
  for (const side of [-1, 1]) {
    const rows = steps(0, 1, n).map(t => (side > 0 ? [0, 0.5, 1] : [1, 0.5, 0]).map(h => at(t, side * Math.max(h, 1e-6))))
    shape.grid(material, rows, { vertexTint: j => mark(smooth(0, 0.5, j / n)) })
  }
  return shape
}

/** Awning on four posts: `corners` front and back [half width, z], eaves and ridge heights; scalloped red edge. */
export function awning([front, back]: [P, P], eaves: number, ridge: number) {
  const shape = Object.assign(new Shape(), { crease: 60 }), n = 10, m = 12
  const at = (u: number, v: number): V => {
    const [w, z] = [lerp(front[0], back[0], v), lerp(front[1], back[1], v)], sag = 0.1 * Math.sin(Math.PI * v) * (1 - 0.85 * u * u)
    return [u * (w - 0.03 * Math.sin(Math.PI * v)), lerp(ridge, eaves, Math.abs(u) ** 1.7) - sag, z]
  }
  const free = (u: number, v: number) => Math.sin(Math.PI * v) * (0.35 + 0.65 * (1 - u * u))
  const us = steps(-1, 1, n), vs = steps(0, 1, m)
  shape.grid((_, i) => i === 0 || i === n - 1 ? 'cloth-red' : 'cloth-sail', vs.toReversed().map(v => us.map(u => at(u, v))).reverse(), { vertexTint: (j, i) => mark(free(us[i], vs[j])) })
  const hang = (line: V[], pinned: (i: number) => number) => shape.grid('cloth-red', [line.map((p, i): V => [p[0], p[1] - (i % 2 ? 0.24 : 0.1), p[2]]), line], { vertexTint: (j, i) => mark(j ? pinned(i) : 1) })
  const lengthwise = steps(0, 1, 16)
  for (const s of [1, -1]) hang((s > 0 ? lengthwise.toReversed() : lengthwise).map(v => at(s, v)), i => free(1, i / 16))
  const crosswise = steps(-1, 1, 12)
  hang(crosswise.map(u => at(u, 0)), () => 0)
  hang(crosswise.toReversed().map(u => at(u, 1)), () => 0)
  return shape
}
