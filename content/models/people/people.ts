// The eight people of Celephais: age, build, bearing, dress and what they carry. Lengths are metres of a person 1.75 m high.
import { Matrix4, Vector3 } from 'three'
import { arm, foot, headFrame, leg } from './anatomy.ts'
import { length, type Cloth } from './cloth.ts'
import { origin, sides, type Arm, type Frames, type Side } from './figure.ts'
import { Grid } from './grid.ts'
import { wreath } from './blossom.ts'
import { hang, shaft, type Habit } from './rig.ts'
import { mix, Sculpt, smin, smooth, type Field, type P } from './sdf.ts'
import { hairline, Tailor } from './tailor.ts'

const hemOf = (c: Cloth) => { let y = 9; for (let i = 1; i < c.p.length; i += 3) y = Math.min(y, c.p[i]); return y }
/** The highest place of the hem. */
const crest = (c: Cloth) => { const last = Math.max(...c.flat.map(f => f[1])); return Math.max(...c.flat.map((f, i) => f[1] > last - 1e-6 ? c.p[i * 3 + 1] : 0)) }
const on = (m: Matrix4, p: P) => new Vector3(...p).applyMatrix4(m)
const moved = (m: Matrix4, at: P) => m.clone().multiply(new Matrix4().makeTranslation(...at))
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k)

/** Hair: a cap over the skull that ends at the hairline, with locks, plus what the style adds. */
function hair(t: Tailor, style: { thick?: number; line?: number; nape?: number; sides?: number; add?: (s: Sculpt) => void; locks?: number; beard?: { thick: number; long: number } }, triangles: number, over?: (hair: Field) => Field) {
  const frame = headFrame(t.build, t.bind), h = t.m.head, k = style.thick ?? 0.03, line = style.line ?? 0.76, nape = style.nape ?? 0.2
  const cap = new Sculpt(frame).egg(0, [0, 0.672, -0.075], [0.342 + k, 0.336 + k, 0.42 + k]).egg(0.1, [0, 0.45, -0.2], [0.26 + k, 0.26, 0.22 + k]).egg(0.1, [0, 0.72, 0.1], [0.285 + k, 0.25 + k, 0.262 + k])
  const extra = new Sculpt(frame), inner = t.head.at, { beard } = style
  style.add?.(extra)
  if (beard) extra.chain(0.08, [[0, 0.07, 0.24, 0.07], [0, 0.03 - beard.long, 0.25, 0.04 + 0.2 * beard.long]])
  const at: Field = (x, y, z) => {
    const [u, v, w] = t.headAt(x, y, z), a = Math.abs(u), lock = (style.locks ?? 1) * 0.012 * Math.sin(Math.atan2(a, w + 0.4) * 19 + v * 6) * smooth(1.02, 0.85, v)
    let d = smax(cap.at(x, y, z) + lock * h, (hairline(w, a, line, style.sides ?? 0, nape) - v) * h, 0.035 * h)
    if (beard) {
      // from the ear down to the jaw, round the mouth, with a moustache
      const top = w < 0.02 ? 0.46 : w < 0.2 ? mix(0.44, 0.3, smooth(0.02, 0.2, w)) : mix(0.3, 0.272, smooth(0.2, 0.3, w)), mouth = 1 - Math.hypot(a / 0.075, (v - 0.182) / (v > 0.182 ? 0.022 : 0.034)), under = -0.1 - 0.25 * (w - 0.1)
      const thick = beard.thick * smooth(0, 0.12, top - v + 0.05) * (0.9 + 0.1 * Math.sin(a * 60 + v * 20))
      d = smin(d, smax(inner(x, y, z) - thick * h, Math.max(v - top, w > 0.2 ? mouth * 0.05 : -1, under - v, -0.06 - w) * h, 0.012 * h), 0.02 * h)
    }
    return smin(d, extra.at(x, y, z) + lock * h * 0.6, 0.03 * h)
  }
  const c = origin(t.bind.head), r = 0.32 * t.s, hidden = over?.(at)
  const surface = Tailor.twin(at, [[0, c.y - r * 1.5, c.z - r * 1.1], [r, c.y + r * 1.15, c.z + r]], 0.0042 * t.s, triangles, () => 1, (x, y, z) => inner(x, y, z) < -0.012 * h || (!!hidden && hidden(x, y, z) < -0.009))
  const hollow = Tailor.hollow(at, 0.02 * t.s, 0.6)
  t.add('hair', surface, t.skin.body(0.03), (x, y, z, n) => { const q = hollow(x, y, z, n); return [q, q, q] }, 0.6)
  return { at, cover: hidden ?? at, both: hidden ? (x: number, y: number, z: number) => Math.min(at(x, y, z), hidden(x, y, z)) : at }
}

/** Sandals: a sole and two straps; or closed slippers. */
function shoes(t: Tailor, hem: number, kind: 'sandal' | 'slipper' | 'bare', skinTriangles: number, trousers?: Field) {
  const { s } = t
  for (const [side] of sides) {
    const f = foot(t.build, t.bind, side, 0.012, leg(t.build, t.bind, side)), a = origin(t.bind[`foot_${side}`]), top = Math.max(hem + 0.13 * s, 0.13 * s), box: [P, P] = [[a.x - 0.11 * s, -0.015, a.z - 0.13 * s], [a.x + 0.12 * s, Math.min(top, 0.55 * s), a.z + 0.24 * s]]
    const legs = t.skin.body(0.01), c = 0.0045 * s
    const sole = kind === 'bare' ? 0 : 0.012 * s, up: Field = (x, y, z) => f.at(x, y - sole, z)
    if (kind === 'slipper') {
      t.solidPart('leather', (x, y, z) => smax(Math.max(up(x, Math.max(y, 0.024 * s), z) - 0.004 * s, -y), y - (0.075 * s + (z - a.z) * -0.25), 0.006), box, c, 64, legs)
      t.solidPart('skin', (x, y, z) => Math.max(up(x, y, z), 0.05 * s - y), box, c * 1.3, 30, legs)
      continue
    }
    const hidden = (x: number, y: number, z: number) => y > top - 0.012 * s || y < sole * 0.6 || (!!trousers && trousers(x, y, z) < -0.006)
    t.solidPart('skin', up, box, c, skinTriangles, legs, hidden, undefined, (_x, y) => y < 0.09 * s ? 1.5 : 1)
    if (kind === 'sandal') {
      const strap = (z0: number, tilt: number, wide: number): Field => (x, y, z) => Math.max(up(x, y, z) - 0.005 * s, Math.abs(z - a.z - z0 * s - (y - 0.05 * s) * tilt) - wide * s)
      const straps = [strap(0.105, -0.5, 0.013), strap(0.02, -0.9, 0.012)]
      t.solidPart('leather', (x, y, z) => Math.min(Math.max(f.at(x, Math.max(y, 0.02 * s), z) - 0.007 * s, Math.abs(y - sole * 0.55) - sole * 0.55), ...straps.map(q => q(x, y, z))), [box[0], [box[1][0], 0.14 * s, box[1][2]]], 0.0038 * s, 60, legs, (x, y, z) => up(x, y, z) < -0.004)
    }
  }
}
/** An underskirt: pleats hanging from the knee, seen below a shorter gown. */
const pleats = (t: Tailor, hem: number, top: number, wide: number, deep: number, count: number, depth = 0.012): Field => {
  const { s } = t, z0 = -0.01 * s
  return (x, y, z) => {
    const v = smooth(top * s, hem * s, y), a = Math.atan2(x, z - z0), k = 1 + (depth / 0.2) * (0.3 + 0.7 * v) * (Math.sin(a * count) + 0.45 * Math.sin(a * (count * 0.5 + 1) + 1.3))
    const rx = mix(wide * 0.86, wide, v) * s * k, rz = mix(deep * 0.86, deep, v) * s * k, l = Math.hypot(x / rx, (z - z0) / rz)
    return Math.max((l - 1) * Math.min(rx, rz) * 0.85, hem * s - y, y - top * s)
  }
}
/** Sleeves that follow the arm, from the shoulder to `end` metres before the wrist. */
const turban = (t: Tailor, turns: number, fat: number): Field => {
  const s = new Sculpt(headFrame(t.build, t.bind))
  s.egg(0, [0, 0.8, -0.06], [0.36, 0.3, 0.42])
  // each turn of the cloth crosses the forehead and climbs at the back
  for (let i = 0; i < turns; i++) {
    const tilt = (i % 2 ? 1 : -1) * (0.09 + 0.02 * i), y = 0.79 + 0.055 * i, r = 1 - 0.09 * i, points: [number, number, number, number][] = []
    for (let k = 0; k <= 20; k++) { const a = k / 20 * 2 * Math.PI; points.push([Math.sin(a) * 0.37 * r, y + tilt * Math.sin(a) + 0.05 * Math.cos(a), Math.cos(a) * 0.43 * r - 0.06, fat * (1 + 0.15 * Math.sin(3 * a + i))]) }
    s.chain(0.025, points)
  }
  s.egg(0.05, [0, 1.08, -0.1], [0.2, 0.09, 0.22])
  return s.at
}
const headBox = (t: Tailor, r: number): [P, P] => { const c = on(headFrame(t.build, t.bind), [0, 0.6, 0]), q = r * t.m.head; return [[c.x - q, c.y - q, c.z - q], [c.x + q, c.y + q, c.z + q]] }

const hidden = (t: Tailor, g: Grid) => t.covered(g)
const chestAt = (f: Frames, at: P) => { const m = moved(f.chest, at); return m }

export interface Character { name: string; face: ConstructorParameters<typeof Tailor>[1]; habit: Habit; palette: Record<string, readonly number[]>; make(t: Tailor): void }
const GOLD = [0.83, 0.55, 0.17], LEATHER = [0.16, 0.075, 0.04]

const shoulderArm: Arm = { at: [0.03, 0.17, 0.17], elbow: [0.9, 0.1, 0.5], fingers: [-0.45, 0.8, -0.2], palm: [-0.75, -0.2, -0.5], curl: 0.3, shrug: [10, 4, 0] }
const cradle: Record<Side, Arm> = {
  L: { at: [-0.1, -0.33, 0.235], elbow: [0.8, -0.6, -0.35], fingers: [-1, 0.1, 0.2], palm: [0.1, 0.35, -0.9], curl: 0.35 },
  R: { at: [-0.12, -0.36, 0.225], elbow: [0.8, -0.6, -0.35], fingers: [-1, 0.12, 0.3], palm: [0.1, 0.5, -0.85], curl: 0.35 },
}

export const characters: Character[] = [
  {
    name: 'merchant', face: { age: 0.5, cheek: 1.1, nose: 1.0, jaw: 1.0 },
    habit: {
      build: { height: 1.66, female: 1, girth: 1.1, hips: 1.06, belly: 0.4 }, hold: cradle, apart: 0.05,
      bear: { R: shoulderArm, L: { ...hang, at: [0.1, -0.5, 0.1] } },
      prop: (clip, f) => clip === 'carry' ? chestAt(f, [-0.2, 0.33, 0.0]).multiply(new Matrix4().makeRotationY(1.35)) : clip === 'row' || clip === 'sweep' ? new Matrix4().makeTranslation(0.52, 0.12, 0.1) : chestAt(f, [0.02, -0.075, 0.25]),
    },
    palette: { skin: [0.5, 0.27, 0.165], hair: [0.018, 0.013, 0.012], 'cloth-a': [0.21, 0.014, 0.035], 'cloth-b': [0.62, 0.42, 0.2], leather: [0.12, 0.02, 0.025], gold: GOLD },
    make(t) {
      lap(t)
      const { s } = t, dress = t.gown({ long: 1.36, wide: 0.36, span: 0.56, sleeve: 0.24, neck: [0.095, 0.12, 0.03] }, { at: 0.36, gap: 0.014 }, 2.0), hem = hemOf(dress), g = t.cast([dress], hem)
      const shawl = wrap(t, g, 2.0, 0.62)
      const all = t.cast([dress, shawl], hem, [], 'long')
      t.cloth('cloth-a', all, 1000, t.skin.gown(0.035, 'long'))
      const garnet = [0.42, 0.045, 0.2], cream = [1, 1, 1]
      for (const [x, y, z, tilt, long, high, tint] of [[0, -0.045, 0, 0, 0.2, 0.036, garnet], [0.012, 0.024, -0.008, 3, 0.19, 0.034, cream], [-0.006, 0.09, -0.016, -3, 0.185, 0.034, garnet]] as const)
        t.bolt('cloth-b', t.bind.prop.clone().multiply(new Matrix4().makeRotationZ(tilt * Math.PI / 180).setPosition(x * s, y * s, z * s)), long, high, 0.075, t.skin.only('prop'), tint, 0.3)
      const locks = hair(t, { thick: 0.045, line: 0.77, add: q => { q.egg(0, [0, 0.66, -0.56], [0.15, 0.15, 0.13]); q.rod(0.03, [0, 0.62, -0.4], [0, 0.65, -0.52], 0.12, 0.13) } }, 200)
      t.bust(all, 430, locks.both); t.gaze()
      for (const [side] of sides) t.hand(side, hidden(t, all), 90)
      t.ears()
      shoes(t, hem, 'slipper', 40)
      necklace(t, all, 0.75, 0.006)
    },
  },
  {
    name: 'sailor', face: { age: 0.35, jaw: 1.08, brow: 1.15, nose: 1.05 },
    habit: { build: { height: 1.79, muscle: 0.85, shoulders: 1.06, girth: 0.98, belly: 0 }, swing: 1.1, apart: 0.07, bear: { R: shoulderArm } },
    palette: { skin: [0.36, 0.175, 0.095], hair: [0.02, 0.014, 0.012], 'cloth-a': [0.7, 0.66, 0.56], 'cloth-b': [0.05, 0.12, 0.24], leather: LEATHER, prop: [0.42, 0.3, 0.17] },
    make(t) {
      const { s } = t, shirt = t.gown({ long: 0.82, wide: 0.31, span: 0.4, sleeve: 0.19, neck: [0.1, 0.17, 0.03] }, { at: 0.47, gap: 0.01 }, 1.35, 2), hem = hemOf(shirt), g = t.cast([shirt], hem)
      t.cloth('cloth-a', g, 600, t.skin.gown(0.02, 'short', 0.6))
      const legs = trousers(t, 0.24, hem + 0.12 * s, 0.02)
      t.solidPart('cloth-b', legs, [[-0.32 * s, 0.2 * s, -0.24 * s], [0.32 * s, hem + 0.12 * s, 0.26 * s]], 0.007, 230, t.skin.body(0.012), (_x, y) => y > hem + 0.1 * s)
      const waist = origin(t.bind.arm_L).y + 0.054 * s - 0.47 * s
      t.ring('cloth-b', g.at, level(t, waist), 18, [[-0.006, 0.036], [0.015, 0.029], [0.017, -0.025], [-0.006, -0.036]], t.skin.gown(0.02), a => 0.01 * Math.sin(3 * a), 3)
      const knot = new Sculpt(headFrame(t.build, t.bind)).chain(0.03, [[0, 0.6, -0.5, 0.055], [0.05, 0.45, -0.56, 0.05], [0.06, 0.2, -0.5, 0.02]])
      const locks = hair(t, { thick: 0.025, line: 0.74, nape: 0.18, beard: { thick: 0.045, long: 0 } }, 210, at => (x, y, z) => { const [, v, w] = t.headAt(x, y, z), h = t.m.head; return smin(smax(at(x, y, z) - 0.05 * h, (0.73 - 0.2 * smooth(0.3, -0.3, w) - v) * h, 0.02 * h), knot.at(x, y, z), 0.03 * h) })
      t.solidPart('cloth-b', locks.cover, headBox(t, 0.8), 0.005, 130, t.skin.only('head'), (x, y, z) => t.head.at(x, y, z) < 0)
      t.bust(g, 410, locks.both); t.gaze()
      for (const [side] of sides) t.hand(side, hidden(t, g), 120, 0.46)
      t.ears()
      shoes(t, 0.2 * s, 'sandal', 70, legs)
      // a coil of rope from the right shoulder to the left hip
      const [high, low] = [[-0.13, 0.17, 0], [0.16, -0.19, 0]].map(([x, y, z]) => origin(moved(t.bind.chest, [x * s, y * s, z * s]))), front = new Vector3(0, 0, 1), across = front.clone().cross(high.clone().sub(low)).normalize()
      const sash = new Matrix4().makeBasis(across.clone().cross(front), across, front).setPosition(high.lerp(low, 0.5).setZ(origin(t.bind.chest).z))
      t.ring('prop', g.at, sash, 22, [[-0.006, 0.032], [0.02, 0.024], [0.01, 0.004], [0.022, -0.016], [-0.006, -0.03]], t.skin.body(0.02), undefined, 1)
    },
  },
  {
    name: 'woman-with-jar', face: { age: 0.25, jaw: 0.98, nose: 0.92, lips: 1.15 },
    habit: {
      build: { height: 1.68, female: 1, girth: 0.95, belly: 0.1 }, apart: 0.05, swing: 0.8,
      hold: { L: { at: [0.17, -0.27, 0.13], elbow: [0.6, -0.5, -0.8], fingers: [0.25, -0.75, 0.6], palm: [0.75, -0.1, -0.35], curl: 0.2 } },
      bear: { R: { at: [0.06, 0.24, 0.09], elbow: [0.9, 0.2, 0.5], fingers: [-0.55, 0.75, -0.1], palm: [-0.75, -0.55, -0.1], curl: 0.3, shrug: [12, 0, 0] } },
      prop: (clip, f) => clip === 'carry' ? chestAt(f, [-0.215, 0.36, -0.015]).multiply(new Matrix4().makeRotationZ(0.12)) : clip === 'stand' || clip === 'walk' || clip === 'talk' || clip === 'bow' ? moved(f.spine, [0.25, 0.0, 0.05]).multiply(new Matrix4().makeRotationZ(-0.16)) : new Matrix4().makeTranslation(0.5, 0.18, 0.12),
    },
    palette: { skin: [0.44, 0.235, 0.14], hair: [0.03, 0.017, 0.012], 'cloth-a': [0.03, 0.21, 0.24], 'cloth-b': [0.78, 0.72, 0.6], leather: LEATHER, gold: GOLD, prop: [0.46, 0.2, 0.1] },
    make(t) {
      lap(t)
      const { s } = t, dress = t.gown({ long: 1.33, wide: 0.37, span: 0.27, sleeve: 0.2, neck: [0.105, 0.13, 0.08] }, { at: 0.34, gap: 0.01 }, 1.75), hem = hemOf(dress), g = t.cast([dress], hem)
      const waist = origin(t.bind.arm_L).y + 0.054 * s - 0.34 * s
      t.cloth('cloth-a', g, 840, t.skin.gown(0.02), undefined, waist)
      t.ring('cloth-b', g.at, level(t, waist), 16, [[-0.006, 0.02], [0.015, 0.016], [0.017, -0.014], [-0.006, -0.02]], t.skin.gown(0.02), undefined, 3)
      jar(t)
      const tail = new Sculpt(headFrame(t.build, t.bind)).egg(0, [0, 0.42, -0.36], [0.22, 0.22, 0.19]).chain(0.05, [[0, 0.3, -0.42, 0.11], [0, 0.05, -0.44, 0.09], [0, -0.22, -0.47, 0.03]])
      const locks = hair(t, { thick: 0.03, line: 0.74 }, 130, at => (x, y, z) => { const [u, v, w] = t.headAt(x, y, z), h = t.m.head; return smin(smax(at(x, y, z) - 0.05 * h, (w - mix(-0.1, 0.17, smooth(0.45, 0.95, v)) + 0.08 * Math.abs(u)) * h, 0.02 * h), tail.at(x, y, z), 0.04 * h) })
      t.solidPart('cloth-b', locks.cover, [headBox(t, 0.85)[0], headBox(t, 0.7)[1]], 0.005, 160, t.skin.body(0.03), (x, y, z) => t.head.at(x, y, z) < 0)
      t.bust(g, 410, locks.both); t.gaze(0.9)
      for (const [side] of sides) t.hand(side, hidden(t, g), 160, 0.27)
      shoes(t, hem, 'sandal', 60)
    },
  },
  {
    name: 'priest', face: { age: 0.95, nose: 1.12, cheek: 0.8 },
    habit: {
      build: { height: 1.74, girth: 0.92, belly: 0.05, shoulders: 0.95 }, apart: 0.05,
      hold: {
        L: { at: [-0.13, -0.35, 0.215], elbow: [0.9, -0.6, -0.2], fingers: [-1, -0.12, 0.12], palm: [0, 0.1, -1], curl: 0.3 },
        R: { at: [-0.13, -0.33, 0.235], elbow: [0.9, -0.6, -0.2], fingers: [-1, -0.12, 0.12], palm: [0, 0.1, -1], curl: 0.35 },
      },
      bear: { R: shoulderArm, L: { ...hang, at: [0.1, -0.5, 0.1] } },
    },
    palette: { skin: [0.42, 0.22, 0.13], hair: [0.36, 0.34, 0.32], 'cloth-a': [0.86, 0.83, 0.76], 'cloth-b': [0.78, 0.71, 0.58], leather: LEATHER, gold: GOLD, blossom: [1, 1, 1] },
    make(t) {
      const { s } = t, under = pleats(t, 0.085, 0.62, 0.215, 0.185, 14, 0.011); t.solid.add(under)
      const robe = t.gown({ long: 1.0, wide: 0.54, span: 0.64, sleeve: 0.6, neck: [0.1, 0.16, 0.03] }, undefined, 1.05, 2.4), hem = hemOf(robe), g = t.cast([robe], hem, [], 'long')
      t.cloth('cloth-a', g, 750, t.skin.gown(0.045, 'long'))
      t.solidPart('cloth-b', under, [[-0.33 * s, 0.05 * s, -0.33 * s], [0.33 * s, 0.63 * s, 0.33 * s]], 0.0075, 240, t.skin.gown(0.04), (x, y, z) => y > crest(robe) + 0.1 * s || g.at(x, y, z) < -0.012, (x, y, z) => mix(0.55, 1, smooth(-0.013 * s, 0.012 * s, Math.hypot(x, z) - 0.2 * s)) * (y < 0.1 ? 0.95 : 1))
      const locks = hair(t, { thick: 0.05, line: 0.8, nape: 0.02, sides: 0.03, locks: 1.6, beard: { thick: 0.06, long: 0.1 } }, 240)
      t.bust(g, 400, locks.both); t.gaze(1.2)
      for (const [side] of sides) t.hand(side, hidden(t, g), 84)
      shoes(t, 0.085 * s, 'sandal', 50)
      t.ears()
      wreath(t, 8)
    },
  },
  {
    name: 'child', face: { age: 0, jaw: 0.95, nose: 0.75, cheek: 1.15, lips: 1.05 },
    habit: { build: { height: 1.2, head: 0.163, female: 0.45, girth: 1.0, shoulders: 0.94, legs: 0.93, muscle: 0.1, belly: 0.35 }, stance: 0.47, swing: 1.25, apart: 0.05, bear: { R: { ...shoulderArm, at: [0.06, 0.2, 0.14] } } },
    palette: { skin: [0.52, 0.29, 0.18], hair: [0.05, 0.024, 0.014], 'cloth-a': [0.8, 0.24, 0.13], 'cloth-b': [0.82, 0.74, 0.55], leather: LEATHER, gold: GOLD },
    make(t) {
      const { s } = t, dress = t.gown({ long: 0.98, wide: 0.33, span: 0.38, sleeve: 0.2, neck: [0.1, 0.08, 0.03], spacing: 0.026 }, { at: 0.42, gap: 0.012 }, 1.7, 2), hem = hemOf(dress), g = t.cast([dress], hem, [], 'short', 0.0095)
      const waist = origin(t.bind.arm_L).y + 0.054 * s - 0.42 * s
      t.cloth('cloth-a', g, 640, t.skin.gown(0.02, 'short', 0.7), undefined, waist)
      t.ring('cloth-b', g.at, level(t, waist), 16, [[-0.006, 0.026], [0.015, 0.021], [0.017, -0.018], [-0.006, -0.026]], t.skin.gown(0.02), undefined, 3)
      const locks = hair(t, { thick: 0.055, line: 0.7, nape: 0.16, sides: 0.1, locks: 1.5, add: q => q.egg(0, [0, 0.42, -0.24], [0.33, 0.27, 0.2]) }, 230)
      t.bust(g, 400, locks.both); t.gaze(0.7)
      for (const [side] of sides) t.hand(side, hidden(t, g), 140, 0.38)
      shoes(t, hem, 'sandal', 80)
    },
  },
  {
    name: 'camel-driver', face: { age: 0.8, nose: 1.2, jaw: 0.98, cheek: 0.85, brow: 1.15 },
    habit: {
      build: { height: 1.82, girth: 0.97, belly: 0.1, muscle: 0.55 }, apart: 0.065, stoop: 2,
      hold: { L: { at: [0.1, -0.31, 0.27], elbow: [0.45, -0.6, -0.7], fingers: [0.0, 0.1, 1], palm: [-1, 0, 0], curl: 0.85 } }, bear: { R: shoulderArm },
    },
    palette: { skin: [0.32, 0.155, 0.085], hair: [0.42, 0.39, 0.36], 'cloth-a': [0.72, 0.33, 0.03], 'cloth-b': [0.72, 0.64, 0.49], leather: LEATHER, prop: [0.5, 0.37, 0.22] },
    make(t) {
      const { s } = t, under = pleats(t, 0.1, 0.6, 0.2, 0.18, 11, 0.012); t.solid.add(under)
      const robe = t.gown({ long: 1.17, wide: 0.43, span: 0.52, sleeve: 0.33, neck: [0.1, 0.16, 0.03] }, { at: 0.45, gap: 0.02 }, 1.5, 2.2), hem = hemOf(robe), scarf = collar(t), g = t.cast([robe], hem, [scarf], 'long')
      const waist = origin(t.bind.arm_L).y + 0.054 * s - 0.45 * s
      t.cloth('cloth-a', g, 700, t.skin.gown(0.03), undefined, waist)
      t.ring('cloth-a', g.at, level(t, waist), 18, [[-0.006, 0.055], [0.015, 0.044], [0.017, -0.038], [-0.006, -0.055]], t.skin.gown(0.03), a => 0.012 * Math.sin(2 * a + 1), 3, () => 0.8)
      t.solidPart('cloth-b', under, [[-0.33 * s, 0.05 * s, -0.33 * s], [0.33 * s, 0.6 * s, 0.33 * s]], 0.0075, 140, t.skin.gown(0.04), (x, y, z) => y > crest(robe) + 0.1 * s || g.at(x, y, z) < -0.012)
      const cuffs = sleeves(t, g, 0.012, 70), bareHand = hidden(t, g)
      const cap = turban(t, 4, 0.085)
      t.solidPart('cloth-a', cap, headBox(t, 0.78), 0.005, 170, t.skin.only('head'), (x, y, z) => t.head.at(x, y, z) < -0.004)
      const locks = hair(t, { thick: 0.03, line: 0.75, beard: { thick: 0.055, long: 0.07 } }, 210, () => cap)
      t.bust(g, 400, locks.both); t.gaze(1.2)
      for (const [side] of sides) t.hand(side, (x, y, z, n) => bareHand(x, y, z, n) || cuffs(x, y, z) < -0.003, 110)
      shoes(t, 0.1 * s, 'sandal', 70)
      t.ears()
      rope(t)
    },
  },
  {
    name: 'gardener', face: { age: 0.7, cheek: 1.2, nose: 1.15, jaw: 1.08 },
    habit: {
      build: { height: 1.7, girth: 1.14, belly: 0.9, muscle: 0.6 }, stoop: 4, apart: 0.075, swing: 0.9,
      hold: { R: { at: [0.13, -0.18, 0.3], elbow: [0.5, -0.7, -0.5], fingers: [-0.35, 0.1, 0.9], palm: [-1, 0, -0.3], curl: 0.9 } },
      bear: { R: { at: [0.02, -0.15, 0.24], elbow: [0.45, -0.9, -0.3], fingers: [-0.5, 0.5, 0.35], palm: [-0.75, -0.1, -0.7], curl: 0.9 } },
      prop: (clip, f) => {
        const h = on(f.hand_R, [0, 0.09, 0.03])
        if (clip === 'sweep') { const l = on(f.hand_L, [0, 0.09, 0.03]); return broomAt(h, l, h.y) }
        if (clip === 'walk' || clip === 'carry') { const back = on(f.chest, [-0.175, 0.255, -0.05]); return shaft(h.clone().add(h.clone().sub(back).setLength(0.42)), h) }
        if (clip === 'row') return new Matrix4().makeRotationX(Math.PI / 2).setPosition(-0.5, 0.05, -0.6)
        const foot = new Vector3(h.x - 0.02, 0, h.z + 0.05)
        return shaft(foot, h)
      },
    },
    palette: { skin: [0.42, 0.2, 0.115], hair: [0.2, 0.17, 0.14], 'cloth-a': [0.13, 0.2, 0.085], 'cloth-b': [0.5, 0.4, 0.26], leather: LEATHER, prop: [0.62, 0.45, 0.2] },
    make(t) {
      const { s } = t, tunic = t.gown({ long: 0.95, wide: 0.39, span: 0.44, sleeve: 0.24, neck: [0.105, 0.1, 0.03] }, { at: 0.5, gap: 0.012 }, 1.25, 2), hem = hemOf(tunic), g = t.cast([tunic], hem)
      const waist = origin(t.bind.arm_L).y + 0.054 * s - 0.5 * s
      t.cloth('cloth-a', g, 620, t.skin.gown(0.022, 'short', 0.6), undefined, waist)
      t.ring('leather', g.at, level(t, waist), 16, [[-0.006, 0.02], [0.015, 0.016], [0.017, -0.014], [-0.006, -0.02]], t.skin.gown(0.022), undefined, 3)
      const legs = trousers(t, 0.17, hem + 0.12 * s, 0.03)
      t.solidPart('cloth-b', legs, [[-0.34 * s, 0.13 * s, -0.24 * s], [0.34 * s, hem + 0.12 * s, 0.26 * s]], 0.007, 240, t.skin.body(0.012), (_x, y) => y > hem + 0.1 * s)
      const hat = strawHat(t)
      t.solidPart('prop', hat, headBox(t, 1.15), 0.006, 170, t.skin.only('head'), (x, y, z) => t.head.at(x, y, z) < 0.0, (x, y, z, n) => (n[1] < -0.3 ? 0.55 : 1) * (Math.hypot(...t.headAt(x, y, z)) > 0 ? 1 : 1))
      const locks = hair(t, { thick: 0.03, line: 0.75, beard: { thick: 0.05, long: 0.02 } }, 210, () => hat)
      t.bust(g, 400, locks.both); t.gaze(1.2)
      for (const [side] of sides) t.hand(side, hidden(t, g), 140, 0.44)
      shoes(t, 0.14 * s, 'sandal', 60, legs)
      t.ears()
      broom(t)
    },
  },
  {
    name: 'noblewoman', face: { age: 0.4, jaw: 0.96, nose: 0.95, cheek: 0.95, lips: 1.1 },
    habit: {
      build: { height: 1.74, female: 1, girth: 0.9, shoulders: 0.98 }, apart: 0.04, swing: 0.45,
      hold: { L: { at: [-0.05, -0.31, 0.23], elbow: [0.7, -0.7, -0.4], fingers: [-0.9, 0.15, 0.4], palm: [0, -0.15, -1], curl: 0.45 } }, bear: { R: shoulderArm },
    },
    palette: { skin: [0.56, 0.33, 0.22], hair: [0.022, 0.012, 0.01], 'cloth-a': [0.045, 0.19, 0.27], 'cloth-b': [0.8, 0.68, 0.5], leather: [0.3, 0.16, 0.06], gold: GOLD },
    make(t) {
      lap(t)
      const { s } = t, dress = t.gown({ long: 1.42, wide: 0.38, span: 0.46, sleeve: 0.26, neck: [0.12, 0.14, 0.05] }, { at: 0.31, gap: 0.01 }, 2.1), hem = hemOf(dress), g = t.cast([dress], hem)
      const waist = origin(t.bind.arm_L).y + 0.054 * s - 0.31 * s
      t.ring('gold', g.at, level(t, waist), 18, [[-0.006, 0.016], [0.01, 0.012], [0.011, -0.01], [-0.006, -0.016]], t.skin.gown(0.025), a => 0.02 * Math.max(0, Math.cos(a)) ** 4, 2)
      const cape = mantle(t, g, 1.15, 1.34), m = t.grid(0.01).sheet(cape.p, cape.index, 0.012 * s)
      t.cloth('cloth-a', g, 700, t.skin.gown(0.025), t.covered(m, 0.03), waist)
      t.shell('cloth-b', cape, 400, t.skin.gown(0.05), 0.012, m.at)
      const locks = hair(t, { thick: 0.045, line: 0.77, locks: 1.3, add: q => { q.egg(0, [0, 0.9, -0.44], [0.2, 0.19, 0.17]); q.rod(0.03, [0, 0.82, -0.3], [0, 0.88, -0.4], 0.2, 0.17) } }, 210)
      t.bust(g, 410, locks.both); t.gaze(0.9)
      const brow = headFrame(t.build, t.bind).multiply(new Matrix4().makeTranslation(0, 0.86, -0.08)).multiply(new Matrix4().makeRotationX(-0.12)).multiply(new Matrix4().makeScale(1 / t.m.head, 1 / t.m.head, 1 / t.m.head))
      t.ring('gold', locks.at, brow, 14, [[-0.002, 0.008], [0.004, 0.004], [0.004, -0.004], [-0.002, -0.006]], t.skin.only('head'), a => 0.012 * Math.max(0, Math.cos(a)) ** 6, 1)
      for (const [side] of sides) t.hand(side, hidden(t, g), 120, 0.46)
      t.ears()
      necklace(t, g, 0.62, 0.012)
      shoes(t, hem, 'slipper', 40)
    },
  },
]

/** A shawl laid behind the neck, over both shoulders and forearms. */
function wrap(t: Tailor, _under: Grid, long: number, wide: number): Cloth {
  const { s } = t, top = origin(t.bind.arm_L).y + 0.09 * s, h = 0.025 * s
  const c = length(wide * s, long * s, h, (u, v) => {
    const x = v - long * s / 2, a = Math.abs(x) / s, front = 0.17 * s * smooth(0.12, 0.3, a), d = u - front, side = smooth(0.02, 0.2, a)
    return [x, top - Math.abs(d) * 0.96 - 0.05 * s * smooth(0.05, 0.2, a) + 0.03 * s * (1 - side), (d < 0 ? 0.06 + 0.14 * Math.min(1, -d / (0.1 * s)) : -0.1 - 0.1 * Math.min(1, d / (0.1 * s))) * s - 0.03 * s * (1 - side)]
  }, 0.1)
  c.gap = 0.03 * s
  c.flat.forEach(([u, v], i) => { const x = Math.abs(v - long * s / 2) / s; if (Math.abs(x - 0.15) < 0.03 && Math.abs(u - 0.09 * s) < 0.03 * s) c.holds.push({ i, at: [c.p[i * 3], top - 0.04 * s, -0.02 * s], strength: 0.25 }) })
  return c.run(2.4, t.solid.at, t.rods, {}, 0.6)
}
/** A mantle pinned on both shoulders, falling behind to the ground. */
function mantle(t: Tailor, under: Grid, wide: number, long: number): Cloth {
  const { s } = t, top = origin(t.bind.arm_L).y + 0.075 * s
  const c = length(wide * s, long * s, 0.027 * s, (u, v) => {
    const a = (u / (wide * s) - 0.5) * 2, x = a * mix(0.17, 0.3, smooth(0, 0.6, v / s)) * s
    return [x, top - v * 0.98, -0.05 * s - 0.17 * s * smooth(0, 0.12, v / s) * (1 - 0.35 * a * a) + 0.02 * s * Math.sin(a * 15) * smooth(0.02, 0.3, v / s)]
  }, 0.1)
  c.flat.forEach(([u, v], i) => { const a = Math.abs(u / (wide * s) - 0.5) * 2; if (v < 0.001 && a > 0.45) c.holds.push({ i, at: [c.p[i * 3], c.p[i * 3 + 1] - 0.02 * s, -0.03 * s], strength: 0.5 }) })
  c.gap = 0.03 * s
  return c.run(2.2, (x, y, z) => Math.min(under.at(x, y, z), t.solid.at(x, y, z)), () => [], {}, 0.4)
}
const trousers = (t: Tailor, hem: number, top: number, loose: number): Field => {
  const { s } = t, legs = sides.map(([side]) => leg(t.build, t.bind, side).at)
  return (x, y, z) => {
    const i = x > 0 ? 0 : 1, c = origin(t.bind[`shin_${i ? 'R' : 'L'}`]), a = Math.atan2(x - c.x, z), v = smooth(0.7 * s, hem * s, y)
    const fold = 0.005 * s * Math.sin(5 * a + y / s * 9) * v + 0.004 * s * Math.sin(y / s * 60 + 3 * Math.sin(a)) * smooth(0.45 * s, 0.6 * s, y)
    return Math.max(Math.min(legs[0](x, y, z), legs[1](x, y, z)) - (0.008 + loose * v) * s - fold, hem * s - y, y - top)
  }
}
/** Tight sleeves of the undergarment, between the wide sleeve and the wrist. */
function sleeves(t: Tailor, over: Grid, loose: number, triangles: number): Field {
  const { s } = t, both: Field[] = []
  for (const [side] of sides) {
    const a = origin(t.bind[`forearm_${side}`]), b = origin(t.bind[`hand_${side}`]), end = b.clone().lerp(a, 0.06), skin = arm(t.build, t.bind, side).at, lo = a.clone().min(b).subScalar(0.09 * s), hi = a.clone().max(b).addScalar(0.09 * s), along = b.clone().sub(a).normalize(), p = new Vector3()
    const at: Field = (x, y, z) => { const d = p.set(x, y, z).sub(end).dot(along); return Math.max(skin(x, y, z) - loose * s * (1 + 0.25 * Math.sin(d * 190 / s)), d) }
    t.solidPart('cloth-b', at, [[lo.x, lo.y, lo.z], [hi.x, hi.y, hi.z]], 0.0055, triangles, t.skin.body(0.02), (x, y, z) => over.at(x, y, z) < -0.008)
    both.push(at)
  }
  return (x, y, z) => Math.min(both[0](x, y, z), both[1](x, y, z))
}
/** A scarf wound twice about the neck. */
function collar(t: Tailor): Field {
  const c = moved(t.bind.chest, [0, 0.185 * t.s, -0.005 * t.s]), q = new Sculpt(c), { s } = t
  for (const [r, y, fat, lag] of [[0.105, 0.0, 0.034, 0], [0.088, 0.036, 0.031, 1.4]]) {
    const points: [number, number, number, number][] = []
    for (let i = 0; i <= 22; i++) { const a = i / 22 * 2 * Math.PI; points.push([Math.sin(a) * r * 1.1 * s, (y - 0.04 * Math.cos(a) + 0.01 * Math.sin(2 * a + lag)) * s, (Math.cos(a) * r * 1.05 + 0.005) * s, fat * (1 + 0.12 * Math.sin(5 * a + lag)) * s]) }
    q.chain(0.012 * s, points)
  }
  return q.at
}
/** A round chain lying on the collar bones. */
function necklace(t: Tailor, over: Grid, drop: number, fat: number) {
  const { s } = t, body = t.solid.at, frame = moved(t.bind.chest, [0, 0.205 * s, -0.02 * s]).multiply(new Matrix4().makeRotationX(drop))
  t.ring('gold', (x, y, z) => Math.min(over.at(x, y, z), body(x, y, z)), frame, 14, [[-0.003, fat], [fat + 0.003, 0], [-0.003, -fat]], t.skin.body(0.02), undefined, 1, undefined, 0.125)
}
/** Fills the space between the legs, so that a gown does not fall in there and look like trousers. */
const lap = (t: Tailor) => { const { s } = t; t.solid.add(new Sculpt().rod(0, [0, 0.95 * s, 0.01 * s], [0, 0.1 * s, 0.0], 0.112 * s, 0.1 * s).at) }
/** Axes of a belt at a height. */
const level = (t: Tailor, y: number) => new Matrix4().setPosition(0, y, origin(t.bind.spine).z)
function jar(t: Tailor) {
  const q = new Sculpt(t.bind.prop), { s } = t
  q.egg(0, [0, 0.0, 0], [0.125 * s, 0.135 * s, 0.125 * s]).rod(0.05 * s, [0, 0.09 * s, 0], [0, 0.17 * s, 0], 0.05 * s, 0.045 * s).rod(0.02 * s, [0, 0.182 * s, 0], [0, 0.186 * s, 0], 0.062 * s).rod(0.04 * s, [0, -0.1 * s, 0], [0, -0.135 * s, 0], 0.06 * s, 0.055 * s)
  q.rod(-0.005, [0, 0.2 * s, 0], [0, 0.26 * s, 0], 0.046 * s)
  for (const x of [1, -1]) q.chain(0.01 * s, [[0.05 * x * s, 0.165 * s, 0, 0.012 * s], [0.105 * x * s, 0.15 * s, 0, 0.011 * s], [0.11 * x * s, 0.075 * s, 0, 0.012 * s]])
  const p = origin(t.bind.prop), r = 0.27 * s
  t.solidPart('prop', q.at, [[p.x - r, p.y - r, p.z - r], [p.x + r, p.y + r, p.z + r]], 0.0055, 210, t.skin.only('prop'), undefined, (x, y, z) => { const v = new Vector3(x, y, z).applyMatrix4(t.bind.prop.clone().invert()).y / s; return Math.abs(v - 0.045) < 0.025 ? 0.35 : 1 })
}
const broomAt = (right: Vector3, left: Vector3, _y: number) => { const way = right.clone().sub(left).normalize(), k = Math.max(0, right.y / Math.max(0.3, -way.y)); return shaft(right.clone().addScaledVector(way, k - 0.02), left) }
function broom(t: Tailor) {
  const q = new Sculpt(t.bind.prop), twigs = new Sculpt(t.bind.prop), { s } = t
  q.rod(0, [0, 0.3, 0], [0, 1.5, 0], 0.014, 0.012)
  twigs.egg(0, [0, 0.4, 0], [0.032, 0.06, 0.032]).chain(0.02, [[0, 0.4, 0, 0.03], [0, 0.2, 0, 0.05], [0, 0.06, 0, 0.055]]).chain(0.02, [[0.05, 0.2, 0, 0.02], [0.085, 0.03, 0, 0.022]]).chain(0.02, [[-0.05, 0.2, 0, 0.02], [-0.085, 0.03, 0, 0.022]])
  const at: Field = (x, y, z) => Math.min(q.at(x, y, z), twigs.at(x, y, z)), lo = new Vector3(9, 9, 9), hi = new Vector3(-9, -9, -9)
  for (const y of [0, 1.52]) { const p = on(t.bind.prop, [0, y, 0]); lo.min(p.clone().subScalar(0.13)); hi.max(p.clone().addScalar(0.13)) }
  t.solidPart('prop', at, [lo.toArray() as unknown as P, hi.toArray() as unknown as P], 0.006, 130, t.skin.only('prop'), undefined, (x, y, z) => { const p = new Vector3(x, y, z).applyMatrix4(t.bind.prop.clone().invert()); return p.y > 0.42 ? 0.45 : 0.75 })
  void s
}
function strawHat(t: Tailor): Field {
  return (x, y, z) => {
    const [u, v, w] = t.headAt(x, y, z), r = Math.hypot(u, w + 0.06), brim = 0.82 - 0.16 * r * r - 0.03 * u, h = t.m.head
    const dome = Math.hypot(u / 0.42, Math.max(0, v - 0.78) / 0.42, (w + 0.06) / 0.47) - 1
    return smin(Math.max(Math.abs(v - brim) - 0.022, r - 0.88) * 0.9, Math.max(dome * 0.4, 0.78 - v), 0.05) * h
  }
}
/** The lead of the camel: a loop in the fist and an end that hangs. */
function rope(t: Tailor) {
  const h = t.bind.hand_L, { s } = t, c = on(h, [0, 0.085 * s, 0.03 * s]), q = new Sculpt(new Matrix4().setPosition(c))
  const loop = (wide: number, long: number, turn: number) => { const points: [number, number, number, number][] = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 2 * Math.PI; points.push([Math.sin(a) * wide * Math.cos(turn), -long * (1 - Math.cos(a)) / 2, Math.sin(a) * wide * Math.sin(turn) , 0.0095]) } q.chain(0.002, points) }
  loop(0.05, 0.36, 0.5); loop(0.045, 0.29, 1.5)
  q.chain(0.004, [[0, 0, 0, 0.01], [-0.012, -0.02, 0.05, 0.0095], [-0.012, -0.08, 0.075, 0.009]])
  t.solidPart('prop', q.at, [[c.x - 0.1, c.y - 0.42, c.z - 0.1], [c.x + 0.1, c.y + 0.06, c.z + 0.14]], 0.0045, 120, t.skin.only('hand_L'))
}
