// Trumpeter, helmsman and woman with a lamp: pose, drapery in the sea wind, attributes. Lengths of a person 1.75 m high.
import { Vector3 } from 'three'
import { headFrame, type Face } from '../people/anatomy.ts'
import { length } from '../people/cloth.ts'
import { origin, solve, type Build, type Stance } from '../people/figure.ts'
import { bare, Grid, simplify, type Surface } from '../people/grid.ts'
import { mix, Sculpt, smin, smooth, type Field, type P } from '../people/sdf.ts'
import { hairline } from '../people/tailor.ts'
import { folded, Model, reach, turned } from './drape.ts'

export interface Work { solid: Grid; /** Head, hands and turned things, each with its own fineness. */ parts: Surface[] }
/** A piece in fine grain, without what lies inside the rest. */
export function fine(at: Field, centre: Vector3, r: number, cell: number, faces: number, inside: Field, care?: Field) {
  const c = centre.toArray(), mesh = new Grid(c.map(x => x - r), c.map(x => x + r), cell).add(at).surface()
  return simplify(bare(mesh, (x, y, z) => inside(x, y, z) < -0.006 || Math.max(Math.abs(x - c[0]), Math.abs(y - c[1]), Math.abs(z - c[2])) > r - 2 * cell), faces, care, 0.4)
}
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k)
/** Wind from the sea: it presses, and it swells in slow waves along the cloth. */
const sea = (force: number, up: number, side = 0) => (x: number, y: number, z: number, t: number): P => {
  const k = smooth(0.3, 0.5, t) * force, w = Math.sin(y * 5 + z * 4 - t * 9) * 0.35
  return [k * (side + 0.5 * w + 0.35 * Math.sign(x) * Math.min(1, Math.abs(x) * 4)), k * (up + w * 0.5), -k * (1 + w * 0.4)]
}

/** Hair in heavy waves or curls round the skull, in units of the head. */
export function hair(m: Model, style: { thick: number; line: number; nape: number; curl: 'waves' | 'curls'; beard?: number; add?: (s: Sculpt) => void }): Field {
  const frame = headFrame(m.build, m.bind), h = new Vector3().setFromMatrixColumn(frame, 1).length(), back = frame.clone().invert().elements, k = style.thick, inner = m.head().at
  const cap = new Sculpt(frame).egg(0, [0, 0.672, -0.075], [0.342 + k, 0.336 + k, 0.42 + k]).egg(0.1, [0, 0.45, -0.2], [0.26 + k, 0.26, 0.22 + k]).egg(0.1, [0, 0.72, 0.1], [0.285 + k, 0.25 + k, 0.262 + k])
  const extra = new Sculpt(frame)
  style.add?.(extra)
  if (style.beard) extra.chain(0.08, [[0, 0.07, 0.24, 0.07], [0, -0.03, 0.27, 0.075], [0.01, -0.13, 0.27, 0.04]])
  const waves = (u: number, v: number, w: number) => {
    const a = Math.atan2(Math.abs(u), w + 0.35)
    if (style.curl === 'curls') { const q = Math.sin(a * 11 + 2.2 * Math.sin(v * 17)) * Math.sin(v * 27 + 1.9 * Math.sin(a * 9)); return 0.034 * q }
    // strands run from the parting back to the knot
    const run = Math.atan2(v - 0.62, Math.abs(u) + 0.12), way = w * 6
    return 0.022 * Math.sin(run * 13 + 1.1 * Math.sin(way * 1.4)) + 0.007 * Math.sin(run * 31 + way)
  }
  return (x, y, z) => {
    const u = back[0] * x + back[4] * y + back[8] * z + back[12], v = back[1] * x + back[5] * y + back[9] * z + back[13], w = back[2] * x + back[6] * y + back[10] * z + back[14], a = Math.abs(u)
    const near = cap.at(x, y, z)
    if (near > 0.6 * h) return near * 0.7
    const lock = waves(u, v, w) * h
    let d = smax(near + lock, (hairline(w, a, style.line, 0, style.nape) - v) * h, 0.03 * h)
    if (style.beard) {
      const top = w < 0.02 ? 0.46 : w < 0.2 ? mix(0.44, 0.3, smooth(0.02, 0.2, w)) : mix(0.3, 0.272, smooth(0.2, 0.3, w)), mouth = 1 - Math.hypot(a / 0.1, (v - 0.182 + 0.25 * a) / (v > 0.182 - 0.25 * a ? 0.03 : 0.042)), tress = 0.024 * h * Math.sin(Math.atan2(u, w + 0.2) * 17 + 1.6 * Math.sin(v * 21 + a * 6)) * smooth(0.3, 0.12, v + 0.3 * Math.max(0, 0.15 - a))
      d = smin(d, smax(inner(x, y, z) - style.beard * h * smooth(0, 0.12, top - v + 0.05) + tress, Math.max(v - top, w > 0.2 ? mouth * 0.05 : -1, -0.1 - 0.25 * (w - 0.1) - v, -0.06 - w) * h, 0.012 * h), 0.02 * h)
    }
    return smin(d, extra.at(x, y, z) + (style.beard ? 0.024 * h * Math.sin(Math.atan2(u, w + 0.2) * 17 + 1.6 * Math.sin(v * 21 + a * 6)) : lock * 0.8), 0.03 * h)
  }
}

/** Body, cloth and attributes as one casting. */
function casting(m: Model, cloths: { p: Float64Array; index: number[] }[], locks: Field, solids: Field[], parts: Surface[], hem: number, box: [P, P], half = 0.008): Work {
  const cell = 0.0062, g = new Grid([...box[0]], [...box[1]], cell).add(m.body(0.004, false).at)
  for (const c of cloths) g.sheet(c.p, c.index, half, 0.012)
  g.fill(() => hem, 0.012)
  for (const f of solids) g.add(f, 0.006)
  g.blur(1)
  const skin = m.head().at, back = headFrame(m.build, m.bind).invert(), p = new Vector3()
  const head = fine((x, y, z) => smin(skin(x, y, z), locks(x, y, z), 0.003), m.world('head', [0, 0.05, 0.0]), 0.215, 0.0025, 3100, g.at, (x, y, z) => { p.set(x, y, z).applyMatrix4(back); return p.z > 0.12 && p.y > 0.02 && p.y < 0.68 && Math.abs(p.x) < 0.27 ? 3 : p.y < -0.05 ? 0.5 : 1 })
  const hands = (['L', 'R'] as const).map(side => fine(m.hand(side), m.world(`hand_${side}`, [0, 0.06, 0]), 0.15, 0.0028, 850, g.at))
  return { solid: g, parts: [head, ...hands, ...parts] }
}
const lowest = (c: { p: Float64Array }) => { let y = 9; for (let i = 1; i < c.p.length; i += 3) y = Math.min(y, c.p[i]); return y }

export function trumpeter(): Work {
  const build: Build = { height: 1.75, muscle: 0.75, female: 0.15, belly: 0, girth: 0.98 }, face: Face = { age: 0.3, jaw: 1, nose: 1 }
  const stance: Stance = {
    hips: { at: [0.02, -0.075, 0.03], turn: [-6, -14, 3] }, spine: [-7, 5, -4], chest: [-9, 12, -5], neck: [-8, 4, -2], head: [-15, 2, -2],
    leg_L: { at: [-0.01, 0.08, 0.27], knee: [0.15, 0, 1], foot: [0, 10, 0] }, leg_R: { at: [0.03, 0.155, -0.36], knee: [0.25, 0, 1], foot: [38, 22, 36] },
    arm_L: { at: [0.3, -0.33, -0.22], elbow: [0.3, -0.2, -1], fingers: [0.5, -0.55, -0.6], palm: [-0.3, -0.5, 0.8], curl: 0.35, shrug: [2, -8, 0] }, arm_R: { at: [0.1, 0.2, 0.4], curl: 1 },
  }
  // the horn starts at the lips and points over the sea
  const head = headFrame(build, solve(build, stance)), lips = new Vector3(0, 0.185, 0.4).applyMatrix4(head), way = new Vector3(-0.06, 0.55, 0.83).normalize(), at = (d: number, x = 0, y = 0, z = 0) => lips.clone().addScaledVector(way, d).add(new Vector3(x, y, z))
  stance.arm_R = { at: reach(build, stance, 'R', at(0.42, -0.03, -0.085, -0.005)), elbow: [0.9, -0.35, 0.1], fingers: [-0.35, 0.85, 0.1], palm: [-0.8, -0.1, 0.55], curl: 1.05, shrug: [14, 6, 0] }
  const m = new Model(build, face, stance, { L: 0.35, R: 1.15 })
  const robe = m.chiton({ long: 1.2, wide: 0.46, span: 0.3, sleeve: 0.2, neck: [0.1, 0.13, 0.05], spacing: 0.02, belt: 0.42, flare: 1.8, stiff: 0.06 }, 1.35, { wind: sea(20, 0.1), drag: 2.2 })
  // the cloak: pinned on both shoulders, it opens behind him like a pair of wings
  const wide = 1.7, long = 1.35, top = origin(m.rest.arm_L).y + 0.07
  const cloak = length(wide, long, 0.024, (u, v) => { const a = (u / wide - 0.5) * 2, r = mix(0.16, 0.55, smooth(0, 0.5, v)); return [a * r * 1.1, top - v * 0.96, -0.09 - 0.16 * smooth(0, 0.15, v) + 0.045 * Math.sin(a * 11) * smooth(0, 0.4, v)] }, 0.1)
  cloak.flat.forEach(([u, v], i) => { const a = (u / wide - 0.5) * 2; if (v < 0.001) cloak.holds.push({ i, at: m.follow('chest', [Math.sign(a) * mix(0.03, 0.175, Math.abs(a) ** 0.6), top - 0.012 - 0.02 * Math.abs(a), -0.075 + 0.075 * Math.abs(a) ** 2]), strength: 0.5 }) })
  const skirt = new Grid([-1, 0, -1], [1, 1.7, 1], 0.014).sheet(robe.p, robe.index, 0.012)
  m.drop(cloak, 1.25, { wind: (x, y, _z, t) => { const k = 44 * smooth(0.25, 0.5, t); return [k * 0.75 * Math.sign(x) * Math.min(1, Math.abs(x) * 5), k * (0.42 + 0.2 * Math.sin(x * 9 + t * 5)), -k * (0.8 + 0.25 * Math.sin(y * 8 - t * 11))] }, drag: 2.5 }, 0.4, (x, y, z) => skirt.at(x, y, z))
  const horn = turned(lips, way, [[-0.02, 0], [-0.018, 0.017], [0, 0.016], [0.02, 0.0115], [0.29, 0.0125], [0.295, 0.021], [0.315, 0.021], [0.32, 0.0135], [0.6, 0.0165], [0.605, 0.025], [0.63, 0.025], [0.635, 0.018], [0.82, 0.023], [0.92, 0.034], [1.0, 0.054], [1.06, 0.081], [1.1, 0.112], [1.108, 0.112], [1.1, 0.104], [1.04, 0.062], [0.98, 0.036], [0.93, 0]], 14)
  const skirts = folded(robe, 0.12, (_u, v) => 0.015 + 0.014 * smooth(0.4, 0.8, v)), wings = folded(cloak, 0.15, (_u, v) => 0.016 * smooth(0, 0.25, v))
  return casting(m, [skirts, wings], hair(m, { thick: 0.05, line: 0.76, nape: 0.12, curl: 'curls' }), [], [horn], lowest(robe) + 0.05, [[-1.0, -0.05, -1.15], [1.0, 2.1, 1.0]])
}

export function woman(): Work {
  const build: Build = { height: 1.74, female: 1, muscle: 0.35, belly: 0, girth: 0.97 }, face: Face = { age: 0.3, jaw: 0.97, nose: 0.95, lips: 1.15 }
  const stance: Stance = {
    hips: { at: [-0.05, -0.022, -0.03], turn: [-4, 10, -7] }, spine: [-8, -4, 8], chest: [-9, -8, 5], neck: [-10, -3, -2], head: [-16, -2, -3],
    leg_L: { at: [0.02, 0.115, 0.15], knee: [0.1, 0, 1], foot: [24, 14, 24] }, leg_R: { at: [-0.03, 0.08, -0.05], knee: [0.15, 0, 1], foot: [0, 16, 0] },
    arm_L: { at: [0, 0.35, 0.35] }, arm_R: { at: [0, 0.35, 0.35] },
  }
  const head = origin(solve(build, stance).head), lamp = head.clone().add(new Vector3(0.0, 0.42, 0.5))
  for (const [side, o] of [['L', 1], ['R', -1]] as const) stance[`arm_${side}`] = { at: reach(build, stance, side, lamp.clone().add(new Vector3(0.125 * o, -0.13, -0.05))), elbow: [0.75, -0.6, 0.1], fingers: [-0.25, 0.75, 0.6], palm: [-0.35, 0.8, -0.5], curl: 0.3, shrug: [16, 8, 0] }
  const m = new Model(build, face, stance, { L: 0.3, R: 0.3 })
  // the gown spans from leg to leg and does not fall in between
  const [a, b, c, d] = (['thigh_L', 'thigh_R', 'foot_L', 'foot_R'] as const).map(k => origin(m.bind[k])), lap = new Sculpt().rod(0, a.lerp(b, 0.5).toArray() as unknown as P, c.lerp(d, 0.5).toArray() as unknown as P, 0.12, 0.125)
  const gown = m.chiton({ long: 1.5, wide: 0.5, span: 0.24, sleeve: 0.19, neck: [0.105, 0.13, 0.1], spacing: 0.02, belt: 0.33, flare: 2.1, stiff: 0.06 }, 1.5, { wind: sea(12, 0.05), drag: 2.2 }, lap.at)
  const under = new Grid([-1, 0, -1], [1, 1.7, 1], 0.014).sheet(gown.p, gown.index, 0.012)
  // a long veil from arm to arm behind her, carried out in one great curve
  const wide = 0.55, long = 3.0, top = origin(m.rest.arm_L).y + 0.09
  const veil = length(wide, long, 0.024, (u, v) => { const x = v - long / 2, a = Math.abs(x), side = Math.min(1, a / 0.3); return [x * mix(1, 0.75, side * smooth(0.5, 1.5, a)), top - u * 0.9 - 0.02 * side, -0.13 - 0.12 * Math.min(1, u / 0.1) - 0.3 * smooth(0.5, 1.5, a)] }, 0.1)
  veil.flat.forEach(([u, v], i) => {
    const x = v - long / 2, side = x > 0 ? 'L' as const : 'R' as const
    if (u < 0.05 && Math.abs(Math.abs(x) - 0.2) < 0.03) veil.holds.push({ i, at: m.follow(`arm_${side}`, [x, top - 0.02 - u, -0.02]), strength: 0.4 })
  })
  m.drop(veil, 1.45, { wind: (x, y, z, t) => { const k = 24 * smooth(0.25, 0.5, t); return [k * (0.3 * Math.sign(x) * Math.min(1, Math.abs(x) * 3) - 0.1), k * 0.35 * Math.sin(z * 7 + t * 7), -k * (0.75 + 0.75 * Math.sin(y * 5.5 + 0.8))] }, drag: 2.5 }, 0.4, (x, y, z) => under.at(x, y, z))
  const up = new Vector3(0, 1, 0), bowl = turned(lamp, up, [[-0.12, 0], [-0.118, 0.052], [-0.106, 0.056], [-0.094, 0.036], [-0.082, 0.05], [-0.066, 0.115], [-0.034, 0.178], [0.004, 0.216], [0.014, 0.22], [0.014, 0.208], [-0.018, 0.17], [-0.045, 0.1], [-0.055, 0]], 20)
  const flame = new Sculpt().chain(0.03, [[lamp.x, lamp.y - 0.04, lamp.z, 0.05], [lamp.x - 0.012, lamp.y + 0.025, lamp.z - 0.01, 0.05], [lamp.x + 0.016, lamp.y + 0.095, lamp.z - 0.035, 0.028], [lamp.x - 0.006, lamp.y + 0.165, lamp.z - 0.075, 0.007]])
  const skirts = folded(gown, 0.11, (_u, v) => 0.014 + 0.018 * smooth(0.33, 0.8, v)), scarf = folded({ ...veil, flat: veil.flat.map(([u, v]) => [v * 0.02 + u, v]) } as typeof veil, 0.12, () => 0.013)
  return casting(m, [skirts, scarf], hair(m, { thick: 0.045, line: 0.77, nape: 0.18, curl: 'waves', add: s => { s.egg(0, [0, 0.72, -0.56], [0.17, 0.17, 0.14]).rod(0.03, [0, 0.68, -0.4], [0, 0.71, -0.5], 0.13, 0.13) } }), [flame.at], [bowl], lowest(gown) + 0.05, [[-1.0, -0.05, -1.45], [1.0, 2.35, 0.95]])
}

export function helmsman(): Work {
  const build: Build = { height: 1.8, muscle: 0.95, shoulders: 1.08, girth: 1.06, belly: 0 }, face: Face = { age: 0.75, jaw: 1.05, nose: 1.1, brow: 1.25 }
  const stance: Stance = {
    hips: { at: [0.0, -0.05, 0.03], turn: [2, -10, 3] }, spine: [-2, 6, -3], chest: [-4, 14, -4], neck: [0, 8, 2], head: [-3, 12, 0],
    leg_L: { at: [0.03, 0.3, 0.27], knee: [0.2, 0, 1], foot: [0, 12, 0] }, leg_R: { at: [0.07, 0.08, -0.2], knee: [0.25, 0, 1], foot: [0, 26, 0] },
    arm_L: { at: [0.33, 0.13, 0.42], elbow: [0.4, -0.8, -0.2], fingers: [0.55, 0.3, 0.8], palm: [0.3, -1, 0.1], curl: 0.0, shrug: [8, 10, 0] }, arm_R: { at: [0.2, -0.05, 0.2] },
  }
  // the steering oar stands beside him, its blade behind his heel
  const foot = new Vector3(-0.42, 0.02, -0.12), tip = new Vector3(-0.5, 2.06, 0.3), along = tip.clone().sub(foot).normalize(), shaft = (d: number) => foot.clone().addScaledVector(along, d)
  stance.arm_R = { at: reach(build, stance, 'R', shaft(1.42).add(new Vector3(0.03, -0.035, -0.075))), elbow: [0.8, -0.6, -0.4], fingers: [0.3, 0.3, 1], palm: [0.9, 0.0, -0.3], curl: 1.1, shrug: [4, 2, 0] }
  const m = new Model(build, face, stance, { L: [0.02, 1.25, 1.35, 1.4], R: 1.15 })
  const tunic = m.chiton({ long: 1.02, wide: 0.46, span: 0.36, sleeve: 0.2, neck: [0.1, 0.13, 0.04], spacing: 0.02, belt: 0.45, flare: 1.8, stiff: 0.06 }, 1.35, { wind: sea(18, 0.12, 0.2), drag: 2.2 })
  const under = new Grid([-1, 0, -1], [1, 1.7, 1], 0.014).sheet(tunic.p, tunic.index, 0.012)
  const wide = 1.45, long = 1.45, top = origin(m.rest.arm_L).y + 0.075
  const cloak = length(wide, long, 0.024, (u, v) => { const a = (u / wide - 0.5) * 2; return [a * mix(0.17, 0.5, smooth(0, 0.5, v)), top - v * 0.96, -0.09 - 0.16 * smooth(0, 0.15, v) + 0.045 * Math.sin(a * 9) * smooth(0, 0.4, v)] }, 0.1)
  cloak.flat.forEach(([u, v], i) => { const a = (u / wide - 0.5) * 2; if (v < 0.001) cloak.holds.push({ i, at: m.follow('chest', [Math.sign(a) * mix(0.03, 0.16, Math.abs(a) ** 0.6), top - 0.01 - 0.02 * Math.abs(a), -0.08 + 0.13 * Math.abs(a) ** 2]), strength: 0.5 }) })
  m.drop(cloak, 1.3, { wind: (x, y, _z, t) => { const k = 30 * smooth(0.25, 0.5, t); return [k * (0.55 + 0.2 * Math.sin(y * 7)), k * (0.16 + 0.28 * Math.sin(x * 8 + t * 6)), -k * (0.85 + 0.3 * Math.sin(y * 7 - t * 9))] }, drag: 2.5 }, 0.4, (x, y, z) => under.at(x, y, z))
  const loom = turned(shaft(0.5), along, [[0, 0], [0.002, 0.02], [0.3, 0.021], [1.44, 0.018], [1.45, 0.026], [1.49, 0.026], [1.5, 0.018], [1.53, 0.03], [1.57, 0.026], [1.59, 0]], 10)
  const across = new Vector3(1, 0, 0).addScaledVector(along, -along.x).normalize(), thin = across.clone().cross(along), q = new Vector3()
  const blade: Field = (x, y, z) => { q.set(x, y, z).sub(foot); const d = q.dot(along), a = Math.abs(q.dot(across)), b = Math.abs(q.dot(thin)), wide = 0.105 * smooth(0.8, 0.42, d) + 0.008, rib = 0.014 * smooth(0.08, 0, a); return Math.max(Math.hypot(Math.max(0, a - wide), Math.max(0, b - 0.004 - rib)) - 0.008, -d, d - 0.82) }
  // a bollard with rope round it lifts his foot
  const l = origin(m.bind.foot_L), rope = (y: number) => [[y, 0.112], [y + 0.006, 0.138], [y + 0.02, 0.146], [y + 0.034, 0.138], [y + 0.04, 0.112]] as [number, number][]
  const block = turned(new Vector3(l.x + 0.01, 0, l.z + 0.05), new Vector3(0, 1, 0), [[-0.01, 0], [-0.01, 0.135], [0.03, 0.135], [0.04, 0.112], ...rope(0.05), ...rope(0.09), ...rope(0.13), [0.178, 0.112], [0.186, 0.142], [0.213, 0.142], [0.22, 0.13], [0.22, 0]], 20)
  const skirts = folded(tunic, 0.12, (_u, v) => 0.015 + 0.013 * smooth(0.42, 0.75, v)), mantle = folded(cloak, 0.14, (_u, v) => 0.015 * smooth(0, 0.25, v))
  return casting(m, [skirts, mantle], hair(m, { thick: 0.045, line: 0.76, nape: 0.15, curl: 'curls', beard: 0.07 }), [blade], [loom, block], lowest(tunic) + 0.05, [[-0.95, -0.05, -1.3], [1.15, 2.1, 1.1]])
}
