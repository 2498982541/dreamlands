// The gilded swan of the bow: neck and head as one skin, and feathers that march over neck and hull alike.
import { Shape, add, ball, both, clamp, cross, curve, dot, lathe, along, lerp, scale, sub, table, unit, tau, type P, type V } from './kit.ts'
import { bowCrop, hull } from './measures.ts'

/** Back and front edge of the neck in the enlarged bow of the sheet, half width in metres. */
const edges: [P, P, number][] = [
  [[628, 560], [775, 590], 0.5], [[664, 512], [796, 535], 0.55], [[688, 474], [803, 490], 0.54], [[697, 432], [795, 435], 0.46], [[686, 390], [766, 396], 0.38],
  [[666, 350], [730, 361], 0.32], [[651, 315], [703, 329], 0.29], [[644, 280], [690, 287], 0.27], [[650, 240], [695, 259], 0.26], [[670, 208], [712, 236], 0.26],
  [[705, 187], [739, 223], 0.27], [[745, 179], [762, 221], 0.3], [[782, 183], [774, 234], 0.37], [[809, 197], [789, 250], 0.4], [[827, 219], [807, 259], 0.34],
  [[832, 236], [815, 261], 0.24], [[834, 241], [819, 262], 0.2], [[846, 258], [829, 274], 0.16], [[857, 283], [847, 290], 0.09], [[866, 304], [863, 305], 0.025],
]
const rows = curve(edges.map(([b, f, w]) => { const [bz, by] = bowCrop(...b), [fz, fy] = bowCrop(...f); return [(bz + fz) / 2, (by + fy) / 2, (bz - fz) / 2, (by - fy) / 2, w] as const }), 2)

/** Smooth union of hull and neck: negative inside. */
function depth(p: V) {
  let neck = 1e9
  for (const [z, y, dz, dy, w] of rows.slice(0, 22)) {
    const r = Math.hypot(dz, dy), e = ((p[2] - z) * dz + (p[1] - y) * dy) / r, off = Math.abs((p[2] - z) * dy - (p[1] - y) * dz) / r
    neck = Math.min(neck, (Math.hypot(p[0] / w, e / r) - 1) * Math.min(w, r) + off * off * 2)
  }
  // Above the sheer and before the stem the flank closes.
  const top = hull.sheer(p[2]).sheer[1], y = Math.min(p[1], top), { u, h } = hull.locate(p[2], y), q = hull.point(u, h)
  const flank = (Math.abs(p[0]) - q[0] + (p[1] - y) * 1.2 + Math.hypot(q[1] - y, q[2] - p[2]) * 1.2) * 0.8
  const k = 0.4, t = clamp(0.5 + (flank - neck) / (2 * k))
  return lerp(flank, neck, t) - k * t * (1 - t)
}
function gradient(p: V): V {
  const e = 0.03
  return unit([depth([p[0] + e, p[1], p[2]]) - depth([p[0] - e, p[1], p[2]]), depth([p[0], p[1] + e, p[2]]) - depth([p[0], p[1] - e, p[2]]), depth([p[0], p[1], p[2] + e]) - depth([p[0], p[1], p[2] - e])])
}
function settle(p: V): V {
  for (let i = 0; i < 4; i++) p = add(p, gradient(p), -depth(p))
  return p
}
/** From the side, onto the skin. */
function hit(z: number, y: number): V | null {
  if (depth([0, y, z]) > -0.02) return null
  let [a, b] = [0, 3]
  for (let i = 0; i < 24; i++) { const x = (a + b) / 2; if (depth([x, y, z]) < 0) a = x; else b = x }
  return [a, y, z]
}

/** Roots sink into the skin, so that only the plume above covers them. */
const rise = table([[0, -0.09], [0.3, 0.02], [1, 0.09]])
/** One feather, laid from its root along the skin; its tip lies on the roots of the next row. */
function feather(root: V, towards: V, length: number, width: number, { rich = false, tone = 1 } = {}) {
  const shape = Object.assign(new Shape(), { crease: 48 }), outline = table([[0, 0.55], [0.3, 0.86], [0.62, 1], [0.82, 0.88], [0.94, 0.56], [1, 0.2]])
  const at = rich ? [0, 0.35, 0.65, 0.83, 0.94, 1] : [0, 0.4, 0.75, 0.94, 1], across = rich ? [-1, -0.5, 0, 0.5, 1] : [-1, 0, 1]
  let p = settle(root), d = towards, last = 0
  const front: V[][] = [], ground: V[][] = []
  for (const a of at) {
    let n = gradient(p)
    d = unit(sub(d, scale(n, dot(d, n))))
    p = settle(add(p, d, (a - last) * length)); last = a
    n = gradient(p); d = unit(sub(d, scale(n, dot(d, n))))
    const side = cross(d, n), w = outline(a) * width / 2, lift = rise(a), high = width * 0.13
    const line = across.map(b => settle(add(p, side, b * w)))
    front.push(line.map((q, i) => { const b = across[i]; return add(q, n, lift + high * (1 - b * b) * (b ? 0.8 : 1) * (a === 1 ? 0.5 : 1)) }))
    ground.push([line[0], line[line.length - 1]].map(q => add(q, n, Math.min(-0.03, lift - 0.02))))
  }
  const end = at.length - 1, m = across.length - 1
  shape.grid('gold', front, { vertexTint: (j, i) => tone * lerp(0.72, 1, at[j]) * (across[i] ? 0.9 : 1) })
  shape.grid('gold', [front.map(r => r[m]), ground.map(r => r[1])].reverse(), { tint: () => 0.5 * tone })
  shape.grid('gold', [front.map(r => r[0]), ground.map(r => r[0])], { tint: () => 0.5 * tone })
  return shape.grid('gold', [front[end], [ground[end][0], ...Array<V>(m - 1).fill(scale(add(ground[end][0], ground[end][1]), 0.5)), ground[end][1]]], { tint: () => 0.55 * tone })
}

/** Lines across the flow of the plumage in the enlarged bow, from the crop of the neck to its last tips; each from the breast to the back. */
const flow: P[][] = [
  [[712, 330], [700, 336], [685, 337], [668, 331], [656, 322]], [[728, 358], [716, 364], [702, 365], [685, 360], [668, 352]], [[766, 396], [750, 406], [728, 407], [705, 400], [685, 389]],
  [[795, 435], [774, 447], [748, 449], [721, 443], [697, 431]], [[803, 488], [778, 497], [750, 497], [720, 488], [692, 470]], [[800, 535], [770, 545], [738, 543], [704, 529], [670, 504]],
  [[793, 570], [755, 587], [714, 587], [668, 568], [624, 531]], [[782, 594], [734, 628], [672, 636], [600, 624], [500, 586]],
]
const lines = flow.map(row => [0, 1].map(k => table(row.map((p, i): P => [i / 4, p[k]]))))
/** Place on the skin; `turn` in degrees round the neck from the breast (0) to the back (180). */
function spot(row: number, turn: number): V {
  const q = (1 - Math.cos(turn / 360 * tau)) / 2, i = Math.min(flow.length - 2, Math.floor(row)), t = row - i
  const [x, y] = [0, 1].map(k => lerp(lines[i][k](q), lines[i + 1][k](q), t)), [z, up] = bowCrop(x, y)
  return turn < 1 ? settle([0, up, z]) : hit(z, up) ?? settle([0.06, up, z])
}

export function swan() {
  const shape = Object.assign(new Shape(), { crease: 70 }), around = 16
  shape.grid('gold', rows.map(([z, y, dz, dy, w]) => Array.from({ length: around }, (_, i): V => { const a = i / around * tau, s = Math.sin(a); return [w * Math.cos(a), y + dy * s, z + dz * s] })), { closed: true })

  // The upper plumes meet on the middle line; lower down they leave the smooth ridge of the breast free, as in the sheet.
  const side = new Shape(), rowsOfPlumes: [tip: number, long: number, count: number, front: number, back: number][] = [
    [1.15, 0.9, 4, 0, 118], [1.95, 1.15, 4, 17, 122], [2.8, 1.3, 5, 0, 128], [3.65, 1.4, 5, 26, 134], [4.55, 1.6, 5, 36, 146], [5.45, 1.8, 6, 34, 160], [6.2, 2, 6, 48, 170], [7, 2.4, 8, 66, 177],
  ]
  rowsOfPlumes.forEach(([tip, long, count, front, back], r) => {
    const turn = (k: number) => lerp(front, back, k / (count - 1))
    for (let k = 0; k < count; k++) {
      const end = spot(tip, turn(k)), root = spot(tip - long, turn(k)), aside = spot(tip, turn(k ? k - 1 : 1)), way = sub(end, root)
      const plume = feather(root, unit(way), Math.hypot(...way) * 1.03, clamp(Math.hypot(...sub(aside, end)) * 1.25, 0.24, 0.62), { rich: r > 2, tone: 0.9 + 0.1 * (k % 2) })
      if (turn(k) < 1) shape.add(plume); else side.add(plume)
    }
  })
  const [ez, ey] = bowCrop(806, 226), lid = along([0.365, ey, ez], [1, 0.12, 0.25])
  side.add(lathe('gold', [[0.115, -0.05], [0.1, 0.025], [0.062, 0.03], [0.06, 0]], 10, () => 0.85, 0, 60).place(lid), ball('wood-dark', 0.066, 0.05, 8, 4).place(lid))
  shape.add(both(side))
  return shape
}
