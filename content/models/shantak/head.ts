// The horse's head, sculpted as one field in sheet pixels, then thinned; ears are lofted onto it.
import { Vector3 } from 'three'
import { clip, egg, gradient, polygonize, rod, simplify, smax, smin, type Field } from './field.ts'
import { shade, tint, type Mesh, type Weights } from './mesh.ts'
import { clamp, curve, mix, smooth, world } from './sheet.ts'

export const EYE = [208.5, 59, 19], EYE_RADIUS = 7
/** Under the jaw and on the crest the scales of the neck begin on this line (dorsal, ventral) ... */
export const COLLAR = { dorsal: [244, 28.5], ventral: [257, 96], gap: 1 }
/** ... at the side they run on over jaw and temple, up to this line: y, x. */
const BORDER = [[26, 249], [42, 249], [49, 240], [55, 227], [63, 219], [75, 209], [86, 203.5], [95, 206], [104, 214], [112, 222]]
const border = curve(BORDER.map(b => [b[1]]), BORDER.map(b => b[0]))
/** Positive on the scaled side of the border, in pixels. */
export function scaled(x: number, y: number, z: number) {
  if (y > 130) return x // the breast, which reaches further forward than the throat
  const collar = mix(COLLAR.dorsal[0], COLLAR.ventral[0], (y - COLLAR.dorsal[1]) / (COLLAR.ventral[1] - COLLAR.dorsal[1]))
  return (x - mix(collar, border(clamp(y, BORDER[0][0], BORDER.at(-1)![0]))[0], smooth(5, 11, Math.abs(z)))) * 0.85
}

const MOUTH = [[153, 136], [161.5, 125], [166, 119.2], [172, 113], [176.5, 110.2], [180, 109.7]]
// lines drawn on the side of the face: x, y, half width
const VEIN = [[196, 82, 0], [188, 84, 0], [180, 87.5, 0], [172, 92.5, 0], [166, 97, 0]], FORK = [[190, 83.5, 0], [186, 90, 0], [178, 97, 0], [172, 101, 0]]
const CORD = [[205, 89, 0], [195, 93, 0], [186, 99, 0], [180, 104, 0]], CREASE = [[210, 92, 0], [205, 97, 0], [196, 101, 0], [186, 106, 0]]
const NOSTRIL = [[153.8, 110, 1.6], [156.4, 107.4, 2.4], [158.8, 103.8, 2], [158, 101.2, 1.2]]
/** Distance from such a line, seen from the side. */
function stroke(path: number[][], x: number, y: number) {
  let best = 1e3
  for (let i = 0; i + 1 < path.length; i++) { const [a, b] = [path[i], path[i + 1]]; best = Math.min(best, rod(x, y, 0, [a[0], a[1], 0], [b[0], b[1], 0], a[2] ?? 0.55, b[2] ?? 0.55)) }
  return best
}
// middle line of the ear, half width, depth
const EAR = [[237.5, 39, 17.5, 6.8, 6], [236, 34, 18.4, 7.3, 6.5], [233, 27, 19.6, 7, 6.2], [229.3, 19, 20.2, 5.4, 4.8], [226, 12.5, 20, 3.2, 2.8], [223, 6.6, 19.2, 0.5, 0.5]]
const EAR_CUT = 1

function eyelids(f: number, x: number, y: number, z: number) {
  const dx = x - EYE[0], dy = y - EYE[1], ball = Math.hypot(dx, dy, z - EYE[2])
  if (ball > 14) return f
  const along = 0.93 * dx - 0.36 * dy, up = -0.36 * dx - 0.93 * dy
  // the opening: an upper and a lower arc meeting in the corners
  const lens = Math.max(Math.hypot(along + 0.5, up + 4.1) - 7.1, Math.hypot(along + 0.2, up - 6.4) - 8.7)
  f = smin(f, ball - 7.5 - 0.35 * smooth(2.6, 0, lens), 4)
  // fold of the upper lid
  f += 0.6 * Math.exp(-(((lens - 2.6) / 0.9) ** 2)) * smooth(-1, 2.5, up) * smooth(10.5, 8.5, ball)
  return smax(f, -Math.max(lens, 6.2 - ball, 14 - z), 0.8)
}

/** Skull in sections across its long axis, which runs from the temple to the nostrils: place on the axis, height of forehead or
 *  nose above it, of the jaw below it, half width, height of the widest part, squareness of the upper and the lower half. */
const AXIS = { from: [236, 52], way: [-0.8, 0.6] }
const SKULL = [
  [-20, 15, -8, 15, 4, 2, 2], [-8, 20.5, -15, 19.5, 6, 2, 2], [4, 22.6, -26, 22, 6, 2.2, 1.8], [16, 23, -34, 24, 7, 2.4, 1.6], [27, 22.3, -34, 24.8, 8, 2.6, 1.8],
  [34, 21, -31, 24, 6, 2.6, 2], [42, 18.4, -27.6, 21.6, 2, 2.5, 2.2], [55, 18.3, -24.4, 17.2, -2, 2.3, 2.2], [70, 17.1, -20.4, 13.4, -4, 2.2, 2.1], [82, 15.4, -17.8, 11.4, -3, 2.1, 2], [96, 11, -13, 9, 0, 2, 2],
]
const skullAt = curve(SKULL.map(r => r.slice(1)), SKULL.map(r => r[0]))
function skull(x: number, y: number, z: number) {
  const dx = x - AXIS.from[0], dy = y - AXIS.from[1], t = dx * AXIS.way[0] + dy * AXIS.way[1], h = -dx * AXIS.way[1] + dy * AXIS.way[0]
  const [top, low, wide, level, upper, lower] = skullAt(clamp(t, SKULL[0][0], SKULL.at(-1)![0]))
  const over = h > level, a = Math.abs(over ? (h - level) / (top - level) : (level - h) / (level - low)), p = over ? upper : lower
  const f = ((a ** p + (z / wide) ** p) ** (1 / p) - 1) * Math.min(wide, 16)
  return smax(f, Math.max(t - 90, -14 - t), 8)
}

/** Everything in here is laid out in pixels of the sheet's side view; z is the distance from the middle. */
export const headField: Field = (x, y, w) => {
  const z = Math.abs(w)
  let f = skull(x, y, z)
  // cheek: the round chewing muscle, its front edge drawn down to the jaw
  f = smin(f, egg(x, y, z, [231, 77, 14.5], [20.5, 22.5, 12.5], -0.3), 4)
  f = smin(f, rod(x, y, z, [226, 92, 13], [207, 99, 8], 7.5, 5), 5)
  // bar of the lower jaw
  f = smin(f, rod(x, y, z, [212, 97, 8], [184, 107.5, 5], 5.5, 5.4), 5)
  // muzzle: nose, wings of the nostrils, upper lip, lower lip with the chin
  f = smin(f, egg(x, y, z, [163.5, 106, 0], [13.2, 13.4, 12]), 6)
  f = smin(f, egg(x, y, z, [160.4, 105.5, 8.6], [7.4, 9, 6.5], 0.45), 4)
  f = smin(f, egg(x, y, z, [160, 116.5, 0], [9.4, 7.9, 11], 0.5), 4)
  f = smin(f, egg(x, y, z, [171.5, 117, 0], [10.6, 8.2, 9.4], -0.75), 2)
  // bones: brow and arch behind the eye, crest of the cheekbone
  f = smin(f, rod(x, y, z, [203, 55, 19.4], [211, 52.6, 21.8], 2.6, 3), 7)
  f = smin(f, rod(x, y, z, [211, 52.6, 21.8], [233, 50, 19.6], 3, 3), 6)
  f = smin(f, rod(x, y, z, [211, 68, 21.6], [195, 81.5, 16.4], 2.7, 1.9), 7)
  // hollows: above the brow, before the eye, below the cheekbone, behind the corner of the mouth
  f = smax(f, -egg(x, y, z, [221, 43.5, 25.5], [8, 4, 4], -0.35), 7)
  f = smax(f, -egg(x, y, z, [195, 68, 25.5], [10, 4.6, 5], -0.75), 8)
  f = smax(f, -egg(x, y, z, [184, 105, 14.6], [6, 3, 4], -0.5), 6)
  // neck behind the jaw
  const u = x - 245, q = (y - 59.5 - 0.14 * u) / 32.5
  f = smin(f, smax((Math.hypot(q, z / 27.4) - 1) * 26, 238 - x, 6), 2.5)
  f = eyelids(f, x, y, z)
  // drawn on the skin from the side: veins and cords, the folds of the lips, the comma of the nostril
  const side = smooth(4, 8, z), ridge = (d: number, wide: number) => Math.exp(-((d / wide) ** 2))
  f -= side * (0.75 * ridge(stroke(VEIN, x, y), 2) + 0.55 * ridge(stroke(FORK, x, y), 1.9) + 0.8 * ridge(stroke(CORD, x, y), 2.8) - 0.7 * ridge(stroke(CREASE, x, y), 2.4))
  const nostril = stroke(NOSTRIL, x, y), mouth = stroke(MOUTH, x, y), depth = f
  f -= side * 0.95 * ridge(nostril - 1.9, 1.5) + 0.6 * ridge(mouth - 2.6, 1.5) * smooth(186, 178, x)
  f = smax(f, -Math.max(nostril, -5.5 - depth, 7 - z), 1.4)
  f = smax(f, -Math.max(mouth, -0.8 - 1.2 * smooth(160, 168, x) - depth), 1.3)
  // stump of the ear
  const [a, b] = EAR
  return y < 52 ? smin(f, rod(x, y, z, a, [2 * b[0] - a[0], 2 * b[1] - a[1], 2 * b[2] - a[2]], 6.2, 6.4), 6) : f
}

/** Positive behind the collar. */
function behindCollar(x: number, y: number) {
  const { dorsal: d, ventral: v } = COLLAR, l = Math.hypot(v[0] - d[0], v[1] - d[1])
  return ((v[1] - d[1]) * (x - d[0]) - (v[0] - d[0]) * (y - d[1])) / l
}
/** Positive beyond the root of the ear. */
function onEar(x: number, y: number, z: number) {
  const [a, b] = EAR, d = b.slice(0, 3).map((q, k) => q - a[k]), l = Math.hypot(...d), t = ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l
  return Math.hypot(x - a[0], y - a[1], z - a[2]) ** 2 - t * t < 90 ? t - EAR_CUT * l : -9
}

export function headWeights(x: number, y: number, w: number): Weights {
  const lip = curve(MOUTH.map(m => [m[1]]), MOUTH.map(m => m[0]))(x)[0]
  const jaw = x < 179 ? (y > lip ? 1 : 0) : smooth(212, 179, x) * smooth(-3, 6, y - 110.6 + (x - 179) * 0.62)
  const ear = clamp(smooth(-7, 1, onEar(x, y, Math.abs(w)))), neck = 0.5 * smooth(-10, 0, behindCollar(x, y))
  if (ear) return { [w > 0 ? 'ear_L' : 'ear_R']: ear, head: 1 - ear }
  return jaw ? { jaw, head: 1 - jaw } : neck ? { neck5: neck, head: 1 - neck } : { head: 1 }
}

/** Normal of the head as the sheet's axes give it to the world's. */
export const normal = (x: number, y: number, z: number) => { const g = gradient(headField, x, y, z, 0.3); return new Vector3(g[2], -g[1], -g[0]).normalize() }

/** Hide in the light of its hollows, turning to slate towards the neck. */
export function light(x: number, y: number, z: number) {
  const g = gradient(headField, x, y, z, 0.3), open = [1.5, 3, 6].reduce((s, d) => s + clamp(headField(x + g[0] * d, y + g[1] * d, z + g[2] * d) / d), 0) / 3
  return tint('hide', 0.35 + 0.65 * open ** 1.3, smooth(6, -24, behindCollar(x, y)))
}

export function buildHead(mesh: Mesh, triangles: number) {
  const solid = polygonize(headField, [146, 18, 0], [261, 131, 36], 0.55, true)
  const half = clip(solid, (x, y, z) => Math.max(scaled(x, y, z) + COLLAR.gap, onEar(x, y, z)))
  const near = (x: number, y: number, cx: number, cy: number, r: number) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / r)
  const care: Field = (x, y, z) => 1 + 2.2 * near(x, y, EYE[0], EYE[1], 80) + 1.2 * near(x, y, 157, 106, 60) + 1.4 * smooth(4, 1, stroke(MOUTH, x, y)) - 0.5 * smooth(180, 184, x) * smooth(8, 4, z)
  const { position, index } = simplify(headField, half, triangles / 2, care)
  const start = mesh.vertices.length, face = mesh.faces.length
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.slice(i, i + 3) as [number, number, number], n = normal(x, y, z)
    mesh.add(world(x, y, z), headWeights(x, y, z), light(x, y, z), z ? n : n.setX(0).normalize())
  }
  for (let t = 0; t < index.length; t += 3) mesh.face('hide', start + index[t], start + index[t + 2], start + index[t + 1]) // the sheet's axes are left-handed
  ear(mesh, face)
  mesh.mirror(face)
}

/** One closed tube whose front sinks in above the root and leaves a thin, pointed shell. */
function ear(mesh: Mesh, from: number) {
  const at = curve(EAR, [0, 0.15, 0.4, 0.66, 0.86, 1]), rows = [0.19, 0.26, 0.34, 0.45, 0.56, 0.68, 0.8, 0.91], BACK = 9, FRONT = 5
  const open = new Vector3(-0.95, 0.12, 0.25).normalize()
  const net = rows.map(t => {
    const [x, y, z, w, d] = at(t), way = new Vector3().fromArray(at(t + 0.02)).sub(new Vector3().fromArray(at(t - 0.02))).normalize()
    const front = open.clone().addScaledVector(way, -open.dot(way)).normalize(), side = way.clone().cross(front), hollow = smooth(0.2, 0.42, t), round = smooth(0.32, 0.19, t), thin = Math.min(1.5, w * 0.35)
    // the lowest rows are as round as the stump they grow from
    const point = (turn: number, s: number, f: number, c: number) => {
      const q = new Vector3(x, y, z).addScaledVector(side, mix(s, Math.sin(turn) * 6.4, round)).addScaledVector(front, mix(f, -Math.cos(turn) * 6.4, round))
      return mesh.add(world(q.x, q.y, q.z), { ear_L: 1 }, shade(c, 0.03))
    }
    const wrap = mix(1.75, 2.6, smooth(0.62, 0.15, t))
    const back = Array.from({ length: BACK }, (_, k) => { const a = mix(-wrap, wrap, k / (BACK - 1)); return point(a, Math.sin(a) * w, -Math.cos(a) * d, 0.95) })
    const inner = Array.from({ length: FRONT }, (_, k) => {
      const a = mix(wrap, -wrap, (k + 1) / (FRONT + 1)), s = Math.sin(a) * (w - thin), sunk = -Math.cos(a) * (d - thin)
      return point(mix(wrap, 2 * Math.PI - wrap, (k + 1) / (FRONT + 1)), s, mix(d * 0.8 * Math.cos(a / wrap * 1.2), sunk, hollow), mix(0.8, 0.4, hollow))
    })
    return [...back, ...inner]
  })
  const first = mesh.faces.length, [x, y, z] = at(1), tip = mesh.add(world(x, y, z), { ear_L: 1 }, shade(0.9)), n = net[0].length
  for (let k = 0; k < n; k++) {
    const l = (k + 1) % n
    for (let i = 0; i + 1 < net.length; i++) mesh.quad('hide', net[i][k], net[i][l], net[i + 1][l], net[i + 1][k])
    mesh.face('hide', net.at(-1)![k], net.at(-1)![l], tip)
  }
  const root = world(EAR[0][0], EAR[0][1], EAR[0][2]), stump = mesh.rings(from).filter(r => r.length > 5).sort((a, b) => mesh.away(a, root) - mesh.away(b, root))
  const [rim, loft] = [stump.find(r => r[0] < net[0][0])!, mesh.rings(first).find(r => r.length > 5)!]
  mesh.bridge('hide', rim, loft, () => ({ c: shade(0.8) }))
}
