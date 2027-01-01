// Tarred strakes lapped over each other, slime at the waterline, three banks of ports, ribs that stand up over the rail.
import { middleTimber, type Course } from '../galley/hull.ts'
import { Shape, add, along, bar, both, box, circle, clamp, curve, lathe, lerp, mix, random, steps, sweep, table, type P, type V } from '../galley/kit.ts'
import { aft, banks, deck, hull, perBank, pitch, wall } from './measures.ts'

const strakes = 11
export const portPlaces = banks.flatMap(({ y, from }) => Array.from({ length: perBank }, (_, i) => ({ y: y + rise(from - i * pitch), z: from - i * pitch })))
/** The banks follow the sheer a little. */
function rise(z: number) { return 0.35 * (hull.sheer(z).sheer[1] - 1.55) }

function courses(tone: number[]) {
  return (u: number): Course[] => {
    const { sheer, keel } = hull.station(u), list: Course[] = []
    for (let i = 0; i < strakes; i++) {
      const a = i / strakes, wet = Math.abs(lerp(keel[1], sheer[1], a + 0.5 / strakes)) < 0.2
      // Each strake stands out at its foot over the one below.
      list.push({ h: a, out: i ? 0.045 : 0, material: i === 4 ? 'wood-dark' : 'tar', tint: i === 4 ? [0.42, 0.62, 0.3] : wet ? 0.7 : tone[i] })
      list.push({ h: a + 0.97 / strakes, out: 0.002, material: 'tar', tint: 0.35 })
    }
    const floor = sheer[0] < aft.from - 0.6 ? aft.floor : deck, low = clamp((floor - 0.05 - keel[1]) / (sheer[1] - keel[1]), 0.1, 0.97)
    list.push({ d: 0.15, out: 0.05, material: 'tar', tint: 0.8 }, { d: 0.13, out: 0.11, material: 'tar' }, { d: 0.01, out: 0.11, material: 'tar', tint: 0.9 }, { d: 0, out: 0.09, material: 'tar' }, { d: 0, out: -wall - 0.06, material: 'tar', tint: 0.8 },
      { d: 0.12, out: -wall - 0.06, material: 'tar', tint: 0.5 }, { d: 0.13, out: -wall, material: 'wood-dark', tint: 0.7 }, { h: low, out: -wall, material: 'wood-dark' })
    return list
  }
}

/** Leather bag round an oar where it leaves the hull, sagging, wet with tar. */
const bag = lathe('tar', [[0.19, -0.02], [0.21, 0.03], [0.15, 0.06], [0.155, 0.13], [0.095, 0.2], [0.05, 0.2]], 6, j => [0.5, 0.9, 0.6, 1, 0.3][j], 0, 35)

/** Rib that outgrows the bulwark and bends inwards like a finger. */
export const ribs = steps(-19.6, 17.6, 32)
/** Ribs are missing where one comes aboard. */
export const gate = [-1.02, 0.42] as const
export function rib(z: number, height: number, lean: number) {
  const s = hull.sheer(z), base = add([s.half, s.sheer[1], s.sheer[0]], s.normal, 0.03), n = s.normal
  const path = [[0.02, -0.45], [0.05, 0], [0.03, 0.4], [-0.1, 0.78], [-0.34, 1]].map(([o, h]): V => add([base[0], base[1] + h * height, base[2] + lean * h * h], n, o)), thick = [0.075, 0.075, 0.062, 0.045, 0.012]
  return sweep('tar', path, i => circle(4, thick[i] * 1.5, thick[i], Math.PI / 4), () => [0, 0, 1], { crease: 20, tint: j => 0.75 + 0.08 * j })
}
export const ribHeight = (z: number) => 0.98 + 0.1 * Math.sin(z * 2.3) + 0.05 * Math.sin(z * 7.1)

/** The one ornament: something pale and blind at the end of the stem, half toad, its blunt snout a wreath of short feelers. */
function idol() {
  const next = random(77), shape = new Shape(), line = curve([[20.45, 0.95], [20.85, 1.9], [21.2, 3.0], [21.5, 4.1], [21.85, 5.0], [22.4, 5.5], [23.0, 5.4]] as P[], 3).map(([z, y]): V => [0, y, z]), n = line.length - 1
  const half = table([[0, 0.1], [3, 0.16], [9, 0.18], [n, 0.24]]), deep = table([[0, 0.12], [3, 0.4], [7, 0.4], [13, 0.27], [n, 0.24]])
  shape.add(sweep('tar', line, i => circle(8, half(i), deep(i), Math.PI / 8), () => [1, 0, 0], { crease: 30, tint: j => 0.75 + 0.25 * (j % 2) }))
  // Along the bend: place, half width, height above and depth below the spine.
  const form: [number, number, number, number, number][] = [[22.55, 5.66, 0.2, 0.14, 0.2], [22.62, 5.68, 0.38, 0.28, 0.42], [22.85, 5.66, 0.6, 0.38, 0.66], [23.15, 5.56, 0.74, 0.42, 0.8], [23.48, 5.38, 0.78, 0.42, 0.78],
    [23.78, 5.16, 0.7, 0.36, 0.6], [24.03, 4.93, 0.56, 0.28, 0.4], [24.24, 4.72, 0.45, 0.24, 0.28], [24.38, 4.57, 0.42, 0.25, 0.25], [24.45, 4.49, 0.36, 0.21, 0.21], [24.4, 4.55, 0.18, 0.1, 0.1]]
  const fine = 2, spine = curve(form.map(([z, y]) => [0, y, z] as V), fine), size = (k: 2 | 3 | 4) => table(form.map((b, i): P => [i * fine, b[k]])), [w, up, down] = [size(2), size(3), size(4)], around = 20
  // Domes where eyes would be, a groove down the crown, folds of skin behind the jowls, a slack throat.
  const swell = (i: number, a: number, at: number, angle: number, wide: number) => Math.exp(-(((i - at) / 2) ** 2) - ((a - angle) / wide) ** 2)
  shape.add(sweep('paint-ivory', spine, i => Array.from({ length: around }, (_, k): P => {
    const a = k / around * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), side = Math.min(Math.abs(a - Math.PI / 2), 3)
    let r = 1 + 0.42 * (s > 0 ? swell(i, side, 8.6, 0.72, 0.38) : 0) - 0.16 * (s > 0 ? swell(i, side, 9, 0, 0.3) : 0)
    if (s < 0.1 && i < 11) r *= 1 + 0.06 * Math.cos(i * Math.PI)
    if (s < 0) r *= 1 + 0.14 * swell(i, Math.abs(a - Math.PI * 1.5), 7, 0.5, 0.4)
    return [c * w(i) * r * (1 - 0.12 * Math.max(0, s)), s * (s > 0 ? up(i) : down(i)) * r]
  }), () => [1, 0, 0], { crease: 42, vertexTint: (j, i) => { const v = clamp(0.8 + 0.2 * Math.sin(i / around * Math.PI * 2) - (j % 2 && j < 11 ? 0.12 : 0) - (j > 17 ? 0.15 : 0)); return [v, v * 0.96, v * 0.9] } }))
  for (let i = 0; i < 14; i++) {
    const a = (i + 0.3 + 0.4 * next()) / 14 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), l = 0.34 + 0.3 * next(), flare = 0.5 + 0.5 * next(), curl = (next() - 0.5) * 0.24
    // Out of the rim of the snout: [ahead along the snout, across the rim].
    const at = (d: number, r: number, twist = 0, sag = 0): V => { const x = c * r * 1.55 - s * twist, y = s * r + c * twist; return [x, 4.54 - 0.72 * d + 0.69 * y - sag, 24.4 + 0.69 * d + 0.72 * y] }
    const path = curve([at(-0.08, 0.17), at(l * 0.35, 0.24 + 0.1 * flare), at(l * 0.8, 0.26 + 0.2 * flare, curl * 0.5, 0.03), at(l * 1.1, 0.22 + 0.2 * flare, curl, -0.02)], 2), thick = [0.075, 0.072, 0.066, 0.056, 0.046, 0.034, 0.012]
    shape.add(bar('paint-ivory', path, k => thick[k], 5, [0.92, 0.6, 0.55]))
  }
  return shape
}

/** The stern bends over the helm like a crook; the lantern hangs from its end. */
export const hook: V = [0, 5.4, -20.62]
const crook = () => {
  const line = curve([[-20.75, 1.25], [-21.5, 2.25], [-22.15, 3.6], [-22.5, 4.9], [-22.3, 5.95], [-21.6, 6.45], [-20.88, 6.24], [-20.6, 5.7], [-20.62, 5.4]] as P[], 3).map(([z, y]): V => [0, y, z]).reverse(), n = line.length - 1
  const deep = table([[0, 0.06], [6, 0.13], [15, 0.27], [20, 0.36], [n, 0.1]])
  return sweep('tar', line, i => circle(6, lerp(0.05, 0.17, Math.sqrt(i / n)), deep(i), 0), () => [1, 0, 0], { crease: 30, tint: j => 0.75 + 0.25 * (j % 2) })
}

export function body() {
  const next = random(23), tone = Array.from({ length: strakes }, () => 0.7 + 0.3 * next()), n = hull.last
  const side = hull.shell(courses(tone), steps(0, n, n * 2).filter(u => u <= 6 || u >= 10 || u % 1 === 0))
  for (const { z, y } of portPlaces) { const { at, normal } = hull.skin(z, y); side.add(bag.place(along(at, [normal[0], normal[1] - 0.12, normal[2]]))) }
  // Boards nailed over leaks, none of them straight.
  for (const [z, y, long, high, tilt] of [[-16.2, 0.85, 1.5, 0.42, 0.1], [-13.2, 1.3, 1.1, 0.36, -0.05], [15.0, 0.6, 1.3, 0.5, 0.16], [16.6, 1.3, 0.9, 0.4, -0.1]]) {
    const plate = new Shape().add(box('wood-dark', [-long / 2, -high / 2, -0.06], [long / 2, high / 2, 0.09], { open: 'b', tint: 0.6 + 0.3 * next() }))
    side.add(hull.lay(plate, z, y, tilt))
  }
  // Weed on the waterline.
  for (let z = -18.4; z < 18.6; z += 0.34 + 0.5 * next()) {
    const y = 0.02 + 0.1 * next(), l = 0.22 + 0.42 * next(), w = 0.09 + 0.1 * next(), a = hull.skin(z, y), b = hull.skin(z - 0.1, y - l), lift = 0.075
    const p = (k: number, dz: number, out = lift): V => { const q = mix(add(a.at, a.normal, out), add(b.at, b.normal, out), k); return [q[0], q[1], q[2] + dz] }
    side.triangle('wood-dark', [p(0, w), p(0, -w), p(1, -w * 0.2)], [[0.4, 0.62, 0.26], [0.36, 0.55, 0.24], [0.2, 0.36, 0.14]])
  }
  for (const z of ribs) if (z < gate[0] || z > gate[1]) side.add(rib(z, ribHeight(z), -0.12 + 0.24 * next()))
  const keel = [16, 15.5, 15, 14.5, 14, 13, 12, 11, 8, 5, 4, 3, 2.5, 2, 1.5, 1, 0.5, 0].map(u => hull.station(u).keel).reverse() as P[]
  const spur = sweep('tar', [[0, 0.05, 17.8], [0, 0.12, 20.2], [0, 0.22, 21.9], [0, 0.34, 23.1], [0, 0.42, 23.35]] as V[], i => { const [w, h] = [[0.9, 0.55], [0.4, 0.5], [0.24, 0.36], [0.13, 0.25], [0.03, 0.12]][i]; return [[w, 0], [w * 0.4, h], [-w * 0.4, h], [-w, 0], [-w * 0.4, -h], [w * 0.4, -h]] }, () => [1, 0, 0], { crease: 25, tint: (_, i) => [1, 0.8, 1, 0.7, 0.5, 0.7][i] })
  return both(side).add(middleTimber('tar', keel, 0.12, 0.22, 1), spur, idol(), crook())
}
