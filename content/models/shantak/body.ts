// Neck, chest, back and tail: one skin of scales over sections measured on the sheet.
import { Vector3 } from 'three'
import { COLLAR, headField, headWeights, light, scaled } from './head.ts'
import { smin } from './field.ts'
import { shade, type Mesh, type Weights } from './mesh.ts'
import { scales, type Skin } from './scales.ts'
import { clamp, curve, mix, onSheet, PX, smooth, world } from './sheet.ts'
import { legField, legOpening, thighShare } from './legs.ts'

// dorsal x y, ventral x y, half width, where the section is widest (0 ventral, 1 dorsal), keel (0 round, 1 sharp)
const SECTIONS = [
  [226, 36, 190, 112, 24, 0.5, 0], [236, 31.5, 226, 104, 26, 0.5, 0], // over jaw and temple
  [...COLLAR.dorsal, ...COLLAR.ventral, 27.5, 0.5, 0],
  [277, 33, 265, 100, 29, 0.5, 0], [305, 45, 270, 107, 30.5, 0.5, 0], [330, 67, 273, 119, 32, 0.5, 0], [347, 95, 274, 135, 34, 0.5, 0],
  [356, 125, 271, 152, 39, 0.5, 0.05], [362, 150, 263, 172, 47, 0.5, 0.1], [369, 167, 251, 197, 58, 0.49, 0.2], [382, 177, 244, 227, 69, 0.48, 0.3],
  [402, 181, 244, 257, 78, 0.48, 0.35], [424, 183, 257, 291, 83, 0.49, 0.35], [446, 187, 284, 320, 84, 0.5, 0.3], [470, 194, 319, 338, 81, 0.52, 0.2],
  [492, 203, 354, 346, 77, 0.55, 0.1], [515, 215, 398, 347, 73, 0.56, 0], [542, 231, 443, 344, 70, 0.55, 0], [576, 254, 490, 342, 65, 0.53, 0],
  [611, 282, 532, 345, 58, 0.5, 0], [647, 310, 573, 353, 49, 0.5, 0], [681, 337, 614, 365, 39, 0.5, 0], [711, 360, 655, 379, 29, 0.5, 0],
  [736, 379, 695, 391, 19.5, 0.5, 0], [757, 396, 735, 402, 10.5, 0.5, 0], [772, 409, 768, 411, 1.5, 0.5, 0],
]
const middle = SECTIONS.map(([dx, dy, vx, vy]) => new Vector3((dx + vx) / 2, (dy + vy) / 2))
const along = [0]
for (let i = 1; i < middle.length; i++) along.push(along[i - 1] + middle[i].distanceTo(middle[i - 1]) * PX)
const section = curve(SECTIONS, along)
export const LENGTH = along.at(-1)!
/** Place along the body, in metres, of a row of the table above; row 0 is the collar, the two before it lie on the head. */
export function station(row: number) {
  const i = Math.floor(row) + 2
  return along[i] + (row % 1 + 1) % 1 * ((along[i + 1] ?? LENGTH) - along[i])
}

function outline(s: number) {
  const [dx, dy, vx, vy, w, c, keel] = section(clamp(s, 0, LENGTH))
  const ox = vx + (dx - vx) * c, oy = vy + (dy - vy) * c
  return {
    origin: [ox, oy],
    point(a: number) {
      const up = Math.cos(a), out = Math.sin(a), t = up > 0 ? up : -up
      const sharp = up < 0 ? 1 - keel * t * t * 0.55 : 1 - 0.12 * t * t
      return [ox + ((up > 0 ? dx : vx) - ox) * t, oy + ((up > 0 ? dy : vy) - oy) * t, w * out * sharp]
    },
  }
}

/** How much wider than on the flank a scale is on the middle of the breast. */
const SHIELD = 0.11
const N = 48, table = new Map<number, { share: number[]; length: number }>()
function measure(s: number) {
  const key = Math.round(s * 200)
  if (!table.has(key)) {
    const o = outline(key / 200), share = [0]
    let last = o.point(0)
    for (let i = 1; i <= N; i++) { const p = o.point(i / N * Math.PI); share.push(share[i - 1] + Math.hypot(...p.map((x, k) => x - last[k]))); last = p }
    table.set(key, { share: share.map(x => x / share[N]), length: share[N] * 2 * PX })
  }
  return table.get(key)!
}

/** Bones of the trunk by place along the body: each joint hands over smoothly to the next. */
export const JOINTS: [string, number, number][] = [
  ['neck5', 0.7, 0.35], ['neck4', 1.7, 0.4], ['neck3', 3.2, 0.45], ['neck2', 4.6, 0.45], ['neck1', 6.3, 0.6], ['chest', 9, 1.2],
  ['body', 14, 1.3], ['tail1', 16.6, 0.8], ['tail2', 18.5, 0.6], ['tail3', 20, 0.5], ['tail4', 21.2, 0.35],
].map(([n, row, soft]) => [n as string, station(row as number), soft as number])

export function spineWeights(s: number): Weights {
  const w: Weights = {}
  let rest = 1
  // head to tail: bone k owns everything before its joint that nobody claimed yet
  const names = ['head', ...JOINTS.map(j => j[0])]
  JOINTS.forEach(([, at, soft], k) => { const before = 1 - smooth(at - soft, at + soft, s); w[names[k]] = rest * before; rest *= 1 - before })
  w[names.at(-1)!] = rest
  return w
}

export const trunk: Skin = {
  at(s, f) {
    const g = f - Math.floor(f), side = g > 0.5 ? -1 : 1, even = (g > 0.5 ? 1 - g : g) * 2
    // on the breast the scales grow towards the middle line
    const share = even - SHIELD * smooth(station(4), station(7.5), s) * smooth(station(14), station(10), s) * Math.sin(Math.PI * even) * even ** 2
    const { share: t } = measure(s)
    let i = Math.min(N - 1, t.findIndex((_, k) => k === N || t[k + 1] >= share))
    i = Math.max(0, i)
    const a = (i + clamp((share - t[i]) / (t[i + 1] - t[i] || 1))) / N * Math.PI
    const o = outline(s), p = o.point(a), d = [p[0] - o.origin[0], p[1] - o.origin[1], p[2] * side], r = Math.hypot(...d) || 1
    if (s > station(17)) return world(p[0], p[1], p[2] * side)
    if (s < station(1)) {
      // the first rows lie on the head's own surface
      let out = r * 1.5, inside = out
      while (inside > r * 0.3 && headField(o.origin[0] + d[0] / r * inside, o.origin[1] + d[1] / r * inside, d[2] / r * inside) > 0) { out = inside; inside -= 1 }
      for (let k = 0; k < 9; k++) { const m = (out + inside) / 2; if (headField(o.origin[0] + d[0] / r * m, o.origin[1] + d[1] / r * m, d[2] / r * m) > 0) out = m; else inside = m }
      const q = mix(inside, r, smooth(station(0), station(1), s))
      return world(o.origin[0] + d[0] / r * q, o.origin[1] + d[1] / r * q, d[2] / r * q)
    }
    const field = (q: number) => smin(q - r, legField(o.origin[0] + d[0] / r * q, o.origin[1] + d[1] / r * q, Math.abs(d[2] / r * q)), 14)
    let out = r + 45, q = out
    while (q > r * 0.6 && field(q) > 0) { out = q; q -= 3 }
    for (let k = 0; k < 12; k++) { const m = (out + q) / 2; if (field(m) > 0) out = m; else q = m }
    return world(o.origin[0] + d[0] / r * q, o.origin[1] + d[1] / r * q, d[2] / r * q)
  },
  around: s => measure(s).length,
  weights(p, s) {
    if (s < station(0)) return headWeights(...onSheet(p))
    const w = spineWeights(s), thigh = thighShare(p), arm = shoulderShare(p), side = p.x > 0 ? '_L' : '_R'
    for (const k in w) w[k] *= (1 - thigh) * (1 - arm)
    if (thigh) w['thigh' + side] = thigh * (1 - arm)
    if (arm) w['humerus' + side] = arm
    return w
  },
}

function shoulderShare(p: Vector3) {
  return 0.3 * smooth(0.95, 0.35, new Vector3(Math.abs(p.x), p.y, p.z).distanceTo(ARMPIT))
}
/** Middle of the opening for the arm, and the opening itself. */
export const ARMPIT = world(367, 203, 50)
const armOpening = (p: Vector3) => Math.abs(p.x) > 0.3 && Math.hypot((p.z - ARMPIT.z) / 0.5, (p.y - ARMPIT.y) / 0.36) < 1

/** Place on the left flank seen from the side, z and y in metres. */
const flankMap: { s: number; f: number; p: Vector3 }[] = []
export function flank(z: number, y: number) {
  if (!flankMap.length) for (let i = 0; i <= 90; i++) for (let k = 1; k <= 40; k++) { const s = station(6) + i / 90 * (station(18) - station(6)), f = k / 80; flankMap.push({ s, f, p: trunk.at(s, f) }) }
  const miss = (p: Vector3) => Math.hypot(p.z - z, p.y - y)
  let best = flankMap.reduce((a, b) => miss(b.p) < miss(a.p) ? b : a)
  for (let step = 0.03; step > 0.002; step /= 2) for (const [ds, df] of [[1, 0], [-1, 0], [0, 0.2], [0, -0.2], [1, 0.2], [-1, -0.2]]) {
    const s = best.s + ds * step, f = clamp(best.f + df * step, 0, 0.5), p = trunk.at(s, f)
    if (miss(p) < miss(best.p)) best = { s, f, p }
  }
  return best
}

export function buildBody(mesh: Mesh) {
  const wide = curve([[0.115], [0.13], [0.17], [0.22], [0.265], [0.3], [0.33], [0.35], [0.29], [0.21], [0.13]], [-2, 0, 1.5, 4, 7, 10, 13, 16, 19, 21, 23].map(station))
  const calm = (s: number) => smooth(station(9), station(14), s), head = (s: number) => smooth(station(0.6), station(-0.4), s)
  scales(mesh, trunk, {
    from: 0, to: LENGTH - 0.16, count: s => 2 * Math.round(measure(s).length / wide(s)[0] / 2), seed: 7, jitter: 0.2, material: s => s < station(0) ? 'hide' : 'scales',
    row: s => 0.67 + 0.08 * smooth(station(2), station(5), s) - 0.07 * smooth(station(5.5), station(7.5), s) + 0.08 * smooth(station(10), station(13), s) - 0.06 * smooth(station(17), station(20), s),
    lift: (s, f, p) => mix((0.2 - 0.05 * calm(s)) * (f < 0.12 || f > 0.88 ? 1 - 0.45 * smooth(station(6), station(9), s) * smooth(station(14), station(11), s) : 1), 0.02 + 0.13 * smooth(0, 16, scaled(...onSheet(p))), head(s)),
    detail: (s, f) => { const under = Math.abs(f - 0.5); return s > station(0) && s < station(10.5) && under < 0.33 ? 3 : s < station(16) && (under > 0.2 || s < station(11)) ? 2 : 1 },
    colour: (s, f, p) => {
      if (s < station(0)) return light(...onSheet(p))
      const belly = smooth(0.32, 0.5, f > 0.5 ? 1 - f : f)
      return shade(0.62 + 0.2 * belly - 0.1 * smooth(station(16), LENGTH, s), 0.05 * belly)
    },
    hole: p => legOpening(p) || armOpening(p) || scaled(...onSheet(p)) < 1, tip: world(772, 410.5),
  })
}
