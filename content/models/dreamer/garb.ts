// What the dreamer wears. The figure is made looking to +Z and turned on writing; metres, height 1.85.
import { Matrix4, Vector3 } from 'three'
import { arm, foot, hand, headFrame, leg } from '../people/anatomy.ts'
import { Cloth } from '../people/cloth.ts'
import { origin, sides } from '../people/figure.ts'
import { Grid, normals, simplify, bare, type Surface } from '../people/grid.ts'
import { clamp, mix, Sculpt, smin, smooth, type Field, type P } from '../people/sdf.ts'
import type { Skin, Weights } from '../people/skin.ts'
import { Tailor } from '../people/tailor.ts'

const smax = (a: number, b: number, k: number) => -smin(-a, -b, k)
const TAU = 2 * Math.PI
export const NECK = 1.563, HEM = 0.055, LONG = 1.25
/** From here outward the arm wears its own sleeve; the tunic ends. */
export const ARMHOLE = 0.2
/** Pivots of the cloak: left, middle and right, three down each, on the cloth itself. */
export const chains: Record<'L' | 'M' | 'R', P[]> = {
  L: [[0.215, 1.44, -0.03], [0.295, 1.06, -0.05], [0.325, 0.7, -0.06]],
  M: [[0, 1.42, -0.16], [0, 1.06, -0.23], [0, 0.7, -0.27]],
  R: [[-0.215, 1.44, -0.03], [-0.295, 1.06, -0.05], [-0.325, 0.7, -0.06]],
}
export const HOOD: P[] = [[0, 1.85, -0.07], [0, 1.876, -0.118]]
export interface Piece { material: string; surface: Surface; colour?: (x: number, y: number, z: number, n: number[]) => readonly number[]; skin: Skin }
const add = (w: Record<string, number>, bone: string, x: number) => { if (x > 1e-4) w[bone] = (w[bone] ?? 0) + x }

/** A part of a circle of wool, hung round the neck and let fall over shoulders and arms. */
export function cloak(t: Tailor) {
  const N = 144, M = 62, sector = 1.85, spread = 5.1, r0 = 0.13, points: P[] = [], flat: number[][] = [], quads: number[][] = []
  const id = (i: number, j: number) => j * (N + 1) + i, neck = origin(t.bind.neck)
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
    const v = j / M, a = (i / N) * sector, way = (i / N - 0.5) * spread, long = mix(1.225, 1.265, smooth(0.35, 1.3, Math.abs(way))), r = r0 + long * v
    const out = 0.08 + 0.26 * (1 - Math.exp(-5.5 * v)) + 0.06 * v + 0.04 * smooth(0.12, 0.7, v) * (Math.sin(way * 6.1 + 0.6 * Math.sin(way * 2.3 + 1)) + 0.25 * Math.sin(way * 9.7 + 2))
    points.push([Math.sin(way) * out, 1.61 - LONG * v + 0.02 * smooth(0.1, 0, v), neck.z - Math.cos(way) * out * 0.94])
    flat.push([Math.sin(a) * r, Math.cos(a) * r, 0])
  }
  // outer face away from the body
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) quads.push([id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)])
  const c = new Cloth(points, flat, quads, 0.0215, 0.3, true)
  for (let i = 0; i <= N; i++) { const way = (i / N - 0.5) * spread; c.holds.push({ i, at: [Math.sin(way) * 0.08, NECK - 0.012 * Math.cos(way) - 0.045 * smooth(1.6, 2.5, Math.abs(way)), neck.z - Math.cos(way) * 0.078], strength: 0.8 }) }
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
    // where the wool lies on the shoulder it keeps its place
    const way = (i / N - 0.5) * spread, far = 1.25 * j / M
    if (Math.abs(Math.abs(way) - 1.65) < 0.3 && Math.abs(far - 0.1) < 0.012) { const x = Math.sign(way) * 0.178, z = neck.z - Math.cos(way) * 0.17; c.holds.push({ i: id(i, j), at: [x, 1.556 - 2.2 * (z + 0.03) ** 2, z], strength: 0.06 }) }
  }
  c.gap = 0.012
  // the cloak lies over belt, strap and sleeves, and lies level on the shoulders
  const yoke = new Sculpt(new Matrix4())
  for (const [side] of sides) { const a = origin(t.bind[`arm_${side}`]); yoke.rod(0.03, [0, NECK - 0.066, neck.z], [a.x * 0.95, a.y + 0.004, a.z], 0.062, 0.057) }
  const under: Field = (x, y, z) => smin(t.solid.at(x, y, z) - 0.034 * smooth(1.5, 1.36, y), yoke.at(x, y, z), 0.03), rods = t.rods(1), upper = [rods[0], rods[3]], arms = rods.map(r => ({ ...r, r1: r.r1 + (r === upper[0] || r === upper[1] ? 0.002 : 0.02), r2: r.r2 + 0.02 }))
  c.run(2.6, under, () => arms, { drag: 2.6, wind: (x, y, _z, s) => { const k = 1.3 * smooth(0.45, 0.8, s) * smooth(1.3, 0.5, y); return [0, 0, -k * smooth(0.3, 0.12, Math.abs(x))] } }, 0.8)
  return { c, N, M }
}

/** The cloak as a mesh whose lines run with its folds: wool outside, lining inside, a paler hem. */
export function cloakMesh({ c, N, M }: ReturnType<typeof cloak>, columns = 62, rows = 23): Piece[] {
  // soften the simulation a little, then read it at the places wanted
  const wide = N + 1
  let p = Float64Array.from(c.p)
  for (let pass = 0; pass < 5; pass++) {
    const q = p.slice()
    for (let j = 1; j <= M; j++) for (let i = 0; i <= N; i++) for (let k = 0; k < 3; k++) {
      const at = (a: number, b: number) => p[(Math.min(M, b) * wide + clamp(a, 0, N)) * 3 + k]
      q[(j * wide + i) * 3 + k] = i === 0 || i === N ? (at(i, j - 1) + 2 * at(i, j) + at(i, j + 1)) / 4 : (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, Math.min(M, j + 1)) + 4 * at(i, j)) / 8
    }
    p = q
  }
  const n = normals(p, c.index)
  const read = (field: ArrayLike<number>, u: number, v: number) => {
    const x = clamp(u * N, 0, N - 1e-6), y = clamp(v * M, 0, M - 1e-6), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j
    return [0, 1, 2].map(k => mix(mix(field[(j * wide + i) * 3 + k], field[(j * wide + i + 1) * 3 + k], a), mix(field[((j + 1) * wide + i) * 3 + k], field[((j + 1) * wide + i + 1) * 3 + k], a), b))
  }
  const band = 1 - HEM / LONG, v = Array.from({ length: rows }, (_, j) => band * (j / (rows - 1)) ** 0.92).concat([(band + 1) / 2, 1])
  const outer = v.map(y => Array.from({ length: columns + 1 }, (_, i) => { const at = read(p, i / columns, y), up = read(n, i / columns, y), l = Math.hypot(...up); return { at, up: up.map(q => q / l) } }))
  // how far a place stands out of its surroundings: folds are lighter on the ridge
  const tone = v.map((_, j) => outer[j].map((q, i) => { const a = outer[j][Math.max(0, i - 2)].at, b = outer[j][Math.min(columns, i + 2)].at; return clamp(0.86 + q.up.reduce((s, m, k) => s + m * (q.at[k] - (a[k] + b[k]) / 2), 0) * 7, 0.56, 1) }))
  const surface = (from: number, to: number, side: 1 | -1): { surface: Surface; tones: number[] } => {
    const position: number[] = [], normal: number[] = [], index: number[] = [], tones: number[] = [], w = columns + 1
    for (let j = from; j <= to; j++) for (let i = 0; i <= columns; i++) {
      const { at, up } = outer[j][i], edge = i === 0 || i === columns || j === v.length - 1 ? 0.35 : mix(0.45, 1, smooth(0.1, 0.35, v[j]))
      position.push(...at.map((x, k) => side === 1 ? x : x - up[k] * 0.011 * edge)); normal.push(...up.map(x => x * side)); tones.push(side === 1 ? tone[j][i] : 1.5 - tone[j][i])
    }
    for (let j = 0; j < to - from; j++) for (let i = 0; i < columns; i++) { const a = j * w + i, q = side === 1 ? [a, a + 1, a + w + 1, a, a + w + 1, a + w] : [a, a + w + 1, a + 1, a, a + w, a + w + 1]; index.push(...q) }
    return { surface: { position, index, normal }, tones }
  }
  // the edge all round closes the two sides
  const edge = (): Surface => {
    const position: number[] = [], index: number[] = [], last = v.length - 1, way: [number, number][] = []
    for (let j = 0; j <= last; j++) way.push([j, 0])
    for (let i = 1; i <= columns; i++) way.push([last, i])
    for (let j = last - 1; j >= 0; j--) way.push([j, columns])
    for (const [j, i] of way) { const { at, up } = outer[j][i]; position.push(...at, ...at.map((x, k) => x - up[k] * 0.011 * 0.35)) }
    for (let k = 0; k < way.length - 1; k++) index.push(k * 2, k * 2 + 1, k * 2 + 3, k * 2, k * 2 + 3, k * 2 + 2)
    return { position, index, normal: normals(position, index) }
  }
  const painted = (tones: number[]) => { let next = 0; return () => { const k = tones[next++]; return [k, k, k] } }
  const wool = surface(0, rows - 1, 1), hem = surface(rows - 1, v.length - 1, 1), inside = surface(0, v.length - 1, -1)
  return [
    { material: 'wool', surface: wool.surface, colour: painted(wool.tones), skin: cloakSkin }, { material: 'hem', surface: hem.surface, colour: painted(hem.tones), skin: cloakSkin },
    { material: 'lining', surface: inside.surface, colour: painted(inside.tones), skin: cloakSkin }, { material: 'hem', surface: edge(), skin: cloakSkin },
  ]
}
/** The tunic ends above the knee: one bone each for its front and back. */
export const short = (skin: Skin): Skin => (x, y, z) => {
  const w = skin(x, y, z) as Record<string, number>, own: Record<string, number> = {}, free = smooth(1.29, 1.46, y) * 0.8
  // hands that hang beside the hip do not pull at what is worn there
  for (const [bone, share] of Object.entries(w)) add(own, bone.replace('_low', ''), /arm|hand|fingers|clavicle/.test(bone) ? share * free : share)
  const sum = Object.values(own).reduce((a, b) => a + b, 0)
  for (const bone in own) own[bone] /= sum
  return own as Weights
}
/** Shoulders and arms lift the upper part, the three chains carry the rest. */
export const cloakSkin: Skin = (x, y, z) => {
  const w: Record<string, number> = {}, way = Math.abs(Math.atan2(x, -(z + 0.02))), side = x > 0 ? 'L' : 'R'
  const hang = smooth(1.45, 1.2, y), onArm = smooth(0.85, 1.4, way) * smooth(1.5, 1.42, y) * smooth(1.02, 1.28, y) * 0.45, round = smooth(0.12, 0.215, Math.abs(x)) * (1 - hang)
  const rest = 1 - onArm, lateral = smooth(0.2, 1.25, way)
  add(w, `arm_${side}`, onArm); add(w, `clavicle_${side}`, rest * round * 0.6); add(w, 'chest', rest * (1 - hang) - rest * round * 0.6)
  for (const [k, share] of [['M', 1 - lateral], [side, lateral]] as const) {
    const a = smooth(chains[k][1][1] + 0.13, chains[k][1][1] - 0.13, y), b = smooth(chains[k][2][1] + 0.13, chains[k][2][1] - 0.13, y)
    add(w, `cloak_${k}1`, rest * hang * share * (1 - a)); add(w, `cloak_${k}2`, rest * hang * share * a * (1 - b)); add(w, `cloak_${k}3`, rest * hang * share * a * b)
  }
  return w as Weights
}

/** Hood with its cape: outside a solid thinned to few faces, inside a lining that runs back into black. */
export function hood(t: Tailor): Piece[] {
  const frame = headFrame(t.build, t.bind), h = t.m.head, at = t.headAt
  // sections read off the sheet, in heads above the chin: half width, back, front
  const heights = [-0.64, -0.46, -0.32, -0.17, 0, 0.25, 0.5, 0.75, 1], wide = [0.52, 0.52, 0.495, 0.505, 0.54, 0.57, 0.565, 0.52, 0.425], back = [-0.47, -0.52, -0.55, -0.57, -0.6, -0.63, -0.635, -0.61, -0.54], fore = [0.08, 0.2, 0.3, 0.4, 0.51, 0.63, 0.71, 0.75, 0.73]
  const read = (list: number[], v: number) => {
    let i = 1
    while (i < heights.length - 2 && v > heights[i + 1]) i++
    const q = (k: number) => list[clamp(k, 0, list.length - 1)], t = clamp((v - heights[i]) / (heights[i + 1] - heights[i]), -1, 1), [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  }
  /** Where the opening is cut: far forward at the brow, back at the throat. */
  const front = (v: number) => 0.34 + 0.35 * smooth(-0.1, 0.95, v) - 0.05 * smooth(0.1, -0.4, v)
  const TOP = 1.22, crown = 0.62
  const shape: Field = (x, y, z) => {
    const [u, v, w] = at(x, y, z), X = read(wide, v), lo = read(back, v), hi = read(fore, v), D = (hi - lo) / 2, c = (hi + lo) / 2, way = Math.atan2(u, -(w - c)), up = Math.max(0, v - crown) / (TOP - crown)
    const round = (Math.abs(u / X) ** 1.95 + Math.abs((w - c) / D) ** 2.5 + up ** 2) ** 0.48
    // folds gather at the throat, the nape is slack, a seam runs from the brow over the point
    const fall = 0.02 * Math.sin(way * 7 + 0.9 * Math.sin(way * 2.5) + 0.8 * v) * smooth(0.35, -0.25, v), slack = 0.016 * Math.sin(v * 11 + 2.2 * way * way + 0.4) * smooth(1.3, 0.2, Math.abs(way)) * smooth(-0.3, 0.05, v) * smooth(0.7, 0.3, v), seam = 0.012 * smooth(0.03, 0.0, Math.abs(u)) * smooth(-0.3, 0.1, v)
    // the point falls back over the crown
    const q = clamp(((v - 0.84) * 0.29 - (w + 0.14) * 0.36) / (0.29 ** 2 + 0.36 ** 2)), point = Math.hypot(u, v - 0.84 - 0.29 * q, w + 0.14 + 0.36 * q) - mix(0.38, 0.12, q)
    return Math.max(smin((round - 1) * Math.min(X, D) - fall - slack - seam, point, 0.2), -0.66 - v) * h
  }
  const inner: Field = (x, y, z) => shape(x, y, z) + 0.013
  const cut: Field = (x, y, z) => { const [, v, w] = at(x, y, z); return smax(shape(x, y, z), (w - front(v)) * h, 0.008) }
  const c = new Vector3(0, 0.42, 0).applyMatrix4(frame), box: [P, P] = [[c.x - 0.32, c.y - 0.42, c.z - 0.28], [c.x + 0.32, c.y + 0.31, c.z + 0.34]]
  const full = new Grid([...box[0]], [...box[1]], 0.0052).add(cut).blur(1).surface()
  const open = bare(full, (x, y, z) => { const [, v, w] = at(x, y, z); return (inner(x, y, z) < -0.002 && w > front(v) - 0.05) || v < -0.63 })
  const shell = simplify(open, 2300, (x, y, z) => { const [u, v, w] = at(x, y, z); return w > front(v) - 0.12 && v > 0 ? 1.7 : v > 0.9 && w < -0.3 && Math.abs(u) < 0.25 ? 1.5 : 1 }, 0.45)
  // lining and darkness: rings from the rim into the depth
  const rings: number[][][] = [], n = 32, depths = [0.0, 0.08, 0.2, 0.34, 0.42]
  const middle = new Vector3(), p = new Vector3()
  for (const [k, d] of depths.entries()) rings.push(Array.from({ length: n }, (_, i) => {
    const a = i / n * TAU, dx = Math.sin(a), dy = Math.cos(a)
    let r = 0.05
    for (; r < 0.95; r += 0.004) { const v = 0.52 + dy * r; middle.set(dx * r, v, front(v) - d - (k === 0 ? 0.002 : 0)); p.copy(middle).applyMatrix4(frame); if (inner(p.x, p.y, p.z) > (k === 0 ? 0.005 : 0)) break }
    const shrink = k === depths.length - 1 ? 0.8 : 1, v = 0.52 + dy * r * shrink
    return p.set(dx * r * shrink, v, front(v) - d).applyMatrix4(frame).toArray()
  }))
  const tube = (from: number, to: number, close: boolean): Surface => {
    const position = rings.slice(from, to + 1).flat(2), index: number[] = []
    for (let j = 0; j < to - from; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; index.push(a, a + n, b + n, a, b + n, b) }
    if (close) { const o = position.length / 3; position.push(...new Vector3(0, 0.5, -0.1).applyMatrix4(frame).toArray()); for (let i = 0; i < n; i++) index.push((to - from) * n + i, o, (to - from) * n + (i + 1) % n) }
    return { position, index, normal: normals(position, index) }
  }
  const hollow = Tailor.hollow(cut, 0.03, 0.6)
  const skin: Skin = (x, y, z) => {
    const [, v, w0] = at(x, y, z), w: Record<string, number> = {}, down = smooth(0.1, -0.25, v), lower = smooth(-0.1, -0.4, v), tip = smooth(0, -0.4, w0) * smooth(0.7, 1, v), end = smooth(-0.36, -0.54, w0)
    add(w, 'head', (1 - down) * (1 - tip)); add(w, 'hood1', (1 - down) * tip * (1 - end)); add(w, 'hood2', (1 - down) * tip * end)
    const side = x > 0 ? 'L' : 'R', far = smooth(0.13, 0.23, Math.abs(x)) * 0.6
    add(w, 'neck', down * (1 - lower)); add(w, 'chest', down * lower * (1 - far)); add(w, `clavicle_${side}`, down * lower * far)
    return w as Weights
  }
  return [
    { material: 'wool', surface: Tailor.dress(shell, 0.7), skin, colour: (x, y, z, q) => { const k = hollow(x, y, z, q); return [k, k, k] } },
    { material: 'lining', surface: tube(0, 2, false), skin, colour: (x, y, z) => { const [, v, w] = at(x, y, z), k = smooth(0.17, 0.0, front(v) - w); return [0.25 + 0.75 * k, 0.25 + 0.75 * k, 0.25 + 0.75 * k] } },
    { material: 'shadow', surface: tube(2, depths.length - 1, true), skin },
  ]
}

/** Boots to the calf with a turned cuff, heel and sole. */
export function boots(t: Tailor) {
  for (const [side, o] of sides) {
    const f = foot(t.build, t.bind, side, 0.03, leg(t.build, t.bind, side)), a = origin(t.bind[`foot_${side}`]), knee = origin(t.bind[`shin_${side}`]).y, top = knee - 0.065
    // a lean last: 0.29 m from heel to toe
    const last: Field = (x, y, z) => f.at(x, y, a.z + (z - a.z) / 0.93)
    const calf: Field = (x, y, z) => {
      const way = Math.atan2(x - a.x, z - a.z), crease = 0.0025 * Math.sin(y * 105 + 1.5 * Math.sin(way + 0.6 * o)) * smooth(0.075, 0.12, y) * smooth(0.27, 0.17, y)
      return Math.max(last(x, y, z) - 0.009 - 0.003 * smooth(0.2, 0.36, y) - crease, y - top)
    }
    const cuff: Field = (x, y, z) => Math.max(last(x, y, z) - 0.017 + 0.05 * Math.max(0, y - top + 0.03), Math.abs(y - top + 0.03) - 0.034)
    const sole: Field = (x, y, z) => Math.max(last(x, Math.max(y, 0.022), z) - 0.0125, y - 0.02 - (z < a.z + 0.012 ? 0.01 : 0))
    // the heel is cut: the sole leaves the ground under the arch
    const boot: Field = (x, y, z) => Math.max(smin(smin(calf(x, y, z), cuff(x, y, z), 0.006), sole(x, y, z), 0.003), 0.011 * smooth(a.z - 0.022, a.z - 0.012, z) * smooth(a.z + 0.085, a.z + 0.045, z) - y)
    const box: [P, P] = [[a.x - 0.12, -0.02, a.z - 0.15], [a.x + 0.13, top + 0.03, a.z + 0.27]], hollow = Tailor.hollow(boot, 0.018, 0.55)
    t.solidPart('leather', boot, box, 0.0052, 640, short(t.skin.body(0.01)), (_x, y) => y > top + 0.001 && y < top + 0.0, (x, y, z, n) => hollow(x, y, z, n) * (y < 0.024 ? 0.45 : 1))
  }
}

/** The sleeve on an arm, down to a hand's breadth above the wrist. */
export function sleeve(t: Tailor, side: 'L' | 'R'): Field {
  const b = origin(t.bind[`forearm_${side}`]), c = origin(t.bind[`hand_${side}`]), way = c.clone().sub(b).normalize(), end = c.clone().addScaledVector(way, -0.045), skin = arm(t.build, t.bind, side).at, p = new Vector3()
  return (x, y, z) => { const d = p.set(x, y, z).sub(end).dot(way), k = clamp(-d / 0.3); return Math.max(skin(x, y, z) - 0.01 - 0.006 * k + 0.021 * smooth(1.27, 1.4, y) - 0.004 * Math.sin(d * 95 + 2 * Math.sin(d * 23)), d) }
}
/** Gloves, sleeves, trousers. */
export function limbs(t: Tailor, tunic: Grid, hem: number) {
  const { s } = t
  for (const [side] of sides) {
    const a = origin(t.bind[`arm_${side}`]), b = origin(t.bind[`forearm_${side}`]), c = origin(t.bind[`hand_${side}`]), way = c.clone().sub(b).normalize(), p = new Vector3()
    const lo = a.clone().min(c).min(b).subScalar(0.1), hi = a.clone().max(c).max(b).addScalar(0.1)
    t.solidPart('lining', sleeve(t, side), [lo.toArray() as unknown as P, hi.toArray() as unknown as P], 0.0065, 210, t.skin.limb(side), (x, y, z) => Math.abs(x) < ARMHOLE - 0.012 && tunic.at(x, y, z) < -0.008)
    const f = hand(t.build, t.bind, side, 0.006, 0.55, arm(t.build, t.bind, side)), glove: Field = (x, y, z) => { const d = p.set(x, y, z).sub(c).dot(way); return Math.max(f.at(x, y, z) - 0.004 - 0.011 * smooth(-0.045, -0.075, d), -0.085 - d) }
    t.solidPart('leather', glove, [[c.x - 0.14, c.y - 0.24, c.z - 0.14], [c.x + 0.14, c.y + 0.12, c.z + 0.18]], 0.0042, 330, t.skin.limb(side))
  }
  const top = hem + 0.13 * s, low = origin(t.bind.shin_L).y - 0.09, skin = short(t.skin.body(0.012))
  for (const [side, o] of sides) {
    // each leg by itself, so that no web hangs between them
    const own = leg(t.build, t.bind, side).at, cloth: Field = (x, y, z) => Math.max(own(x, y, z) - 0.004 - smooth(low + 0.03, low + 0.09, y) * (0.01 + 0.004 * Math.sin(y * 62 + 3 * Math.sin(Math.atan2(x - 0.1 * o, z)))), low - y, y - top, 0.003 - x * o)
    const alone: Skin = (x, y, z) => { const w = Object.entries(skin(x, y, z)).filter(([bone]) => !bone.endsWith(side === 'L' ? '_R' : '_L')), sum = w.reduce((a, [, share]) => a + share!, 0); return Object.fromEntries(w.map(([bone, share]) => [bone, share! / sum])) }
    t.solidPart('lining', cloth, [[o > 0 ? -0.01 : -0.33, low - 0.02, -0.24], [o > 0 ? 0.33 : 0.01, top + 0.02, 0.24]], 0.0075, 165, alone, (_x, y) => y > top - 0.01, () => 0.72)
  }
}

/** Belt with buckle, satchel on its strap, a knife. Returns the satchel as round limbs for the cloak to lie on. */
export function gear(t: Tailor, on: Grid, waist: number) {
  const chest = origin(t.bind.chest), mid = new Matrix4().setPosition(0, waist, origin(t.bind.spine).z), skin = short(t.skin.gown(0.02)), place = (m: Matrix4, p: P) => new Vector3(...p).applyMatrix4(m)
  t.ring('leather', on.at, mid, 20, [[-0.006, 0.026], [0.012, 0.022], [0.012, -0.022], [-0.006, -0.026]], skin, undefined, 3)
  const reach = (way: number, y: number) => { let r = 0.05; for (; r < 0.4; r += 0.002) if (on.at(Math.sin(way) * r, y, mid.elements[14] + Math.cos(way) * r) > 0) break; return new Vector3(Math.sin(way) * r, y, mid.elements[14] + Math.cos(way) * r) }
  const solid = (material: string, s: Sculpt, c: Vector3, r: number, faces: number, own: Skin, cell = 0.0045) => t.solidPart(material, s.at, [[c.x - r, c.y - r, c.z - r], [c.x + r, c.y + r, c.z + r]], cell, faces, own)
  const buckle = reach(0.05, waist)
  solid('metal', new Sculpt(new Matrix4().setPosition(buckle)).box(0, [0, 0, 0.012], [0.028, 0.031, 0.007], 0.006).box(-0.003, [0, 0, 0.016], [0.016, 0.018, 0.012], 0.003), buckle, 0.05, 90, skin, 0.003)
  // strap from the right shoulder to the left hip, the satchel at its end
  const high = new Vector3(-0.12, chest.y + 0.2, chest.z), low = new Vector3(0.19, waist - 0.09, chest.z - 0.01), front = new Vector3(0, 0, 1), across = front.clone().cross(high.clone().sub(low)).normalize()
  t.ring('leather', on.at, new Matrix4().makeBasis(across.clone().cross(front), across, front).setPosition(high.clone().lerp(low, 0.5).setZ(chest.z)), 26, [[-0.006, 0.017], [0.011, 0.015], [0.011, -0.015], [-0.006, -0.017]], short(t.skin.body(0.02)), undefined, 1)
  const bag = reach(1.35, waist - 0.12), look = new Matrix4().makeRotationY(1.35).setPosition(bag), case_ = new Sculpt(look).box(0, [0, -0.045, 0.027], [0.09, 0.073, 0.025], 0.018).box(0.004, [0, -0.015, 0.035], [0.094, 0.047, 0.025], 0.015)
  solid('leather', case_, place(look, [0, -0.045, 0.035]), 0.15, 190, () => ({ hips: 1 }))
  const corner = (x: number, y: number) => place(look, [x, y, 0.016])
  const packed = [0, -0.09].map(y => ({ bone: 'hips' as const, a: corner(-0.058, y), b: corner(0.058, y), r1: 0.042, r2: 0.042 }))
  const knife = reach(-0.75, waist - 0.02), sheath = new Matrix4().makeRotationY(-0.75).setPosition(knife).multiply(new Matrix4().makeRotationZ(0.32)).multiply(new Matrix4().makeRotationX(0.1))
  solid('leather', new Sculpt(sheath).rod(0, [0, 0.0, 0.018], [0, -0.2, 0.022], 0.017, 0.009).rod(0.003, [0, 0.03, 0.018], [0, 0.085, 0.016], 0.0105, 0.0095), place(sheath, [0, -0.06, 0.02]), 0.17, 110, () => ({ hips: 1 }))
  solid('metal', new Sculpt(sheath).rod(0, [-0.03, 0.022, 0.018], [0.03, 0.022, 0.018], 0.0075).egg(0.003, [0, 0.1, 0.016], [0.014, 0.012, 0.014]).rod(0.002, [0, -0.2, 0.022], [0, -0.215, 0.022], 0.011, 0.006), place(sheath, [0, -0.06, 0.02]), 0.17, 90, () => ({ hips: 1 }), 0.0036)
  return packed
}
/** The clasp that holds the cloak at the throat. */
export function clasp(t: Tailor, outside: Field) {
  const c = origin(t.bind.chest), p = new Vector3(0, c.y + 0.118, c.z)
  while (outside(p.x, p.y, p.z) < 0.002) p.z += 0.002
  const m = new Matrix4().setPosition(p).multiply(new Matrix4().makeRotationX(-0.5)), s = new Sculpt(m).form(0, [0, 0, 0], 0.045, (x, y, z) => { const r = Math.hypot(x, y); return Math.max(Math.abs(z) - 0.006 - 0.004 * smooth(0.012, 0, r) - 0.003 * smooth(0.005, 0, Math.abs(r - 0.021)), r - 0.026) })
  t.solidPart('metal', s.at, [[p.x - 0.04, p.y - 0.04, p.z - 0.04], [p.x + 0.04, p.y + 0.04, p.z + 0.04]], 0.0028, 110, t.skin.body(0.02))
}
