// A sculptor's model: a body goes from standing to its pose while the cloth on it is dropped and blown.
import { Matrix4, Vector3 } from 'three'
import { arm, foot, hand, leg, skull, torso, type Face } from '../people/anatomy.ts'
import { shirt, type Air, type Cloth, type Rod } from '../people/cloth.ts'
import { measure, origin, sides, solve, type Build, type Frames, type Side, type Stance } from '../people/figure.ts'
import { Grid, normals, type Surface } from '../people/grid.ts'
import { mixArm } from '../people/rig.ts'
import { SPREAD } from '../people/tailor.ts'
import { clamp, mix, smooth, type Field, type P, type Sculpt } from '../people/sdf.ts'

const lerp = (a: P = [0, 0, 0], b: P = [0, 0, 0], t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const upright: Stance = { arm_L: SPREAD, arm_R: SPREAD, leg_L: { at: [0.02, 0.08, 0] }, leg_R: { at: [0.02, 0.08, 0] } }
function between(a: Stance, b: Stance, t: number): Stance {
  const leg = (x: Stance['leg_L'], y: Stance['leg_L']) => ({ at: lerp(x.at, y.at, t), knee: lerp(x.knee ?? [0.12, 0, 1], y.knee ?? [0.12, 0, 1], t), foot: lerp(x.foot ?? [0, 8, 0], y.foot ?? [0, 8, 0], t) })
  return {
    hips: { at: lerp(a.hips?.at, b.hips?.at, t), turn: lerp(a.hips?.turn, b.hips?.turn, t) }, spine: lerp(a.spine, b.spine, t), chest: lerp(a.chest, b.chest, t), neck: lerp(a.neck, b.neck, t), head: lerp(a.head, b.head, t),
    arm_L: mixArm(a.arm_L, b.arm_L, t), arm_R: mixArm(a.arm_R, b.arm_R, t), leg_L: leg(a.leg_L, b.leg_L), leg_R: leg(a.leg_R, b.leg_R),
  }
}
export interface Cut { long: number; wide: number; span: number; sleeve: number; neck: P; spacing: number; belt?: number; flare?: number; stiff?: number }

export class Model {
  build: Build; face: Face; stance: Stance; bind: Frames; rest: Frames; s: number; posed: Grid; curls: Record<Side, number | readonly number[]>
  constructor(build: Build, face: Face, stance: Stance, curls: Record<Side, number | readonly number[]>) {
    this.build = build; this.face = face; this.stance = stance; this.curls = curls; this.s = measure(build).s
    this.bind = solve(build, stance); this.rest = solve(build, upright)
    this.posed = new Grid([-1.1, -0.05, -1.1], [1.1, 2.3, 1.1], 0.013).add(this.body(0.02).at)
  }
  /** The naked body in its pose; `melt` is how much fingers and toes grow together. Head and hands are made apart, in a finer grain. */
  body(melt = 0.004, whole = true): Sculpt {
    const { build, bind } = this, s = torso(build, bind)
    for (const [side] of sides) { arm(build, bind, side, s); if (whole) hand(build, bind, side, melt, this.curls[side], s); leg(build, bind, side, s); foot(build, bind, side, melt, s) }
    if (whole) s.shapes.push(...this.head().shapes)
    return s
  }
  /** A hand; its forearm sinks into the arm of the body. */
  hand(side: Side): Field {
    const at = hand(this.build, this.bind, side, 0.003, this.curls[side], arm(this.build, this.bind, side)).at, wrist = origin(this.bind[`hand_${side}`]), up = origin(this.bind[`forearm_${side}`]).sub(wrist).normalize()
    return (x, y, z) => at(x, y, z) + 0.012 * smooth(0.035, 0.085, (x - wrist.x) * up.x + (y - wrist.y) * up.y + (z - wrist.z) * up.z)
  }
  head() { return skull(this.build, this.face, this.bind) }

  private last?: { u: number; f: Frames }
  frames = (t: number): Frames => {
    const u = smooth(0.04, 0.42, t)
    if (this.last?.u !== u) this.last = { u, f: u >= 1 ? this.bind : solve(this.build, between(upright, this.stance, u)) }
    return this.last.f
  }
  /** The moving body as rods. */
  rods = (t: number): Rod[] => {
    const f = this.frames(t), { s } = this, g = this.build.girth ?? 1, m = this.build.female ?? 0, out: Rod[] = []
    const rod = (frame: Matrix4, a: P, b: P, r1: number, r2 = r1) => out.push({ a: new Vector3(...a).multiplyScalar(s).applyMatrix4(frame), b: new Vector3(...b).multiplyScalar(s).applyMatrix4(frame), r1: r1 * s, r2: r2 * s })
    rod(f.hips, [-0.068, 0, 0], [0.068, 0, 0], 0.1); rod(f.hips, [-0.07, -0.07, -0.045], [0.07, -0.07, -0.045], 0.08); rod(f.spine, [-0.04, 0.02, 0.005], [0.04, 0.02, 0.005], 0.09)
    rod(f.chest, [-0.06, 0.02, 0], [0.06, 0.02, 0], 0.103); rod(f.chest, [-0.08, 0.1, -0.012], [0.08, 0.1, -0.012], 0.088); rod(f.chest, [-0.13, 0.152, -0.02], [0.13, 0.152, -0.02], 0.055)
    if (m > 0.4) for (const x of [1, -1]) rod(f.chest, [0.07 * x, 0.03, 0.08], [0.07 * x, 0.031, 0.08], 0.054)
    rod(f.neck, [0, -0.04, -0.015], [0, 0.09, 0.005], 0.05); rod(f.head, [0, 0.03, 0.01], [0, 0.13, 0], 0.1)
    for (const [side] of sides) {
      const [a, b, c, d, e, k, n, h] = (['arm', 'forearm', 'hand', 'fingers', 'thigh', 'shin', 'foot', 'toes'] as const).map(x => origin(f[`${x}_${side}`]))
      out.push({ a, b, r1: 0.06 * s * g, r2: 0.043 * s * g }, { a: b, b: c, r1: 0.042 * s * g, r2: 0.028 * s }, { a: c, b: d.clone().add(d.clone().sub(c).multiplyScalar(0.8)), r1: 0.032 * s, r2: 0.032 * s })
      out.push({ a: e, b: k, r1: 0.086 * s, r2: 0.056 * s }, { a: k, b: n, r1: 0.056 * s, r2: 0.036 * s }, { a: n, b: h, r1: 0.04 * s, r2: 0.03 * s })
    }
    return out
  }
  /** Distance to the body as it is now; the finished pose counts from the moment it is reached. */
  private field(seconds: number) {
    let time = 0, rods: Rod[] = []
    const at: Field = (x, y, z) => {
      let d = 1
      for (const { a, b, r1, r2 } of rods) {
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, px = x - a.x, py = y - a.y, pz = z - a.z, u = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))
        d = Math.min(d, Math.sqrt((px - u * dx) ** 2 + (py - u * dy) ** 2 + (pz - u * dz) ** 2) - r1 - (r2 - r1) * u)
      }
      return time > 0.5 ? Math.min(d, this.posed.at(x, y, z)) : d
    }
    void seconds
    return { at, rods: (t: number) => { time = t; return (rods = this.rods(t)) } }
  }
  drop(cloth: Cloth, seconds: number, air: Air, friction = 0.5, more?: Field) {
    const f = this.field(seconds)
    cloth.gap = 0.011 * this.s
    return cloth.run(seconds, more ? (x, y, z) => Math.min(f.at(x, y, z), more(x, y, z)) : f.at, f.rods, air, friction)
  }
  /** A place that moves with a bone, given where it is on the standing body. */
  follow(bone: 'chest' | 'hips' | 'spine' | `arm_${Side}` | `forearm_${Side}` | `hand_${Side}`, p: P) {
    const own = new Vector3(...p).applyMatrix4(this.rest[bone].clone().invert())
    return (t: number) => own.clone().applyMatrix4(this.frames(t)[bone])
  }

  /** A chiton, cut like the gowns of the living and pinned on the shoulders. */
  chiton(cut: Cut, seconds: number, air: Air, over?: Field) {
    const { s, rest } = this, k = (x: number) => x * s, joint = origin(rest.arm_L), top = joint.y + 0.06 * s
    const cloth = shirt({ long: k(cut.long), wide: k(cut.wide), span: k(cut.span), sleeve: k(cut.sleeve), neck: cut.neck.map(k) as unknown as P, spacing: k(cut.spacing), stiff: cut.stiff }, (u, v, front) => {
      const x = Math.abs(u) / s, body = smooth(0.1, 0.3, v / s), w = cut.wide * s, a = clamp(u / w, -1, 1) * Math.PI / 2
      const open = 0.15 * s * smooth(0, 0.14, v / s) * mix(1, 0.7, smooth(0.2, 0.5, x)), wave = 1 + 0.12 * Math.sin(a * 15 + (front ? 0 : 1.7)) * smooth(0.25, 0.8, v / s)
      const flat = u * mix(1, Math.abs(u) > w ? 1 : Math.sin(Math.abs(a)) * w * 0.72 / (Math.abs(u) + 1e-6), body), z = mix(open, Math.max(0.02 * s, Math.cos(a) * w * 0.6), body)
      return [flat * wave, top + 0.03 * s + 0.03 * s * smooth(0.12, 0, x) - v * 0.97, (front ? z : -z) * wave - 0.02 * s]
    })
    if (cut.belt) {
      const waist = top - k(cut.belt), base = origin(rest.spine), row = Math.round((k(cut.belt) + 0.03 * s) / k(cut.spacing))
      cloth.flat.forEach(([, v], i) => { if (Math.abs(v / k(cut.spacing) - row) < 1.1) cloth.belt.push({ i, y: waist - base.y - (v - row * k(cut.spacing)), gap: 0.012 * s }) })
      cloth.level = t => { const m = this.frames(t).spine; return { at: origin(m), up: new Vector3(0, 1, 0).transformDirection(m) } }
    }
    const { flare = 1 } = cut
    if (flare !== 1) cloth.ease((_u, v) => [mix(1, flare, smooth(k(cut.long) * 0.3, k(cut.long), v)), 1])
    cloth.flat.forEach(([u, v], i) => {
      const x = Math.abs(u), side: Side = u > 0 ? 'L' : 'R'
      if (v > 0 || x < k(cut.neck[0] + 0.01)) return
      if (x < joint.x) cloth.holds.push({ i, at: this.follow('chest', [u, joint.y + 0.052 * s - 0.12 * Math.max(0, x - 0.1 * s), joint.z]), strength: 0.4 })
      else if (x > joint.x + 0.03 * s && x < joint.x + measure(this.build).arm) cloth.holds.push({ i, at: this.follow(`arm_${side}`, [u, joint.y + 0.064 * s, joint.z]), strength: 0.15 })
    })
    return this.drop(cloth, seconds, air, 0.5, over)
  }
  world(bone: keyof Frames, p: P) { return new Vector3(...p).multiplyScalar(this.s).applyMatrix4(this.bind[bone]) }
}
/** Finer cloth with folds that run along it: round ridges, narrow valleys. `deep` in metres, `apart` between two ridges. */
export function folded(c: Cloth, apart: number, deep: (u: number, v: number) => number) {
  const p = [...c.p], flat = c.flat.map(f => [f[0], f[1]]), index: number[] = [], middle = new Map<string, number>()
  const half = (a: number, b: number) => {
    const key = a < b ? a + ',' + b : b + ',' + a
    if (!middle.has(key)) {
      middle.set(key, p.length / 3)
      for (let k = 0; k < 3; k++) p.push((p[a * 3 + k] + p[b * 3 + k]) / 2)
      flat.push([(flat[a][0] + flat[b][0]) / 2, (flat[a][1] + flat[b][1]) / 2])
    }
    return middle.get(key)!
  }
  for (let t = 0; t < c.index.length; t += 3) {
    const [a, b, d] = c.index.slice(t, t + 3), x = half(a, b), y = half(b, d), z = half(d, a)
    index.push(a, x, z, x, b, y, z, y, d, x, y, z)
  }
  // one pass of smoothing rounds the coarse faces of the simulation
  const soft = p.slice(), sum = new Float64Array(p.length), count = new Float64Array(p.length / 3)
  for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) { const a = index[t + k], b = index[t + (k + 1) % 3]; count[a]++; count[b]++; for (let m = 0; m < 3; m++) { sum[a * 3 + m] += p[b * 3 + m]; sum[b * 3 + m] += p[a * 3 + m] } }
  for (let i = 0; i < soft.length; i++) soft[i] = (p[i] + sum[i] / count[Math.floor(i / 3)]) / 2
  const n = normals(soft, index)
  for (let i = 0; i < flat.length; i++) {
    const [u, v] = flat[i], way = u / apart + 0.22 * Math.sin(v * 3.1 + u * 5) + 0.3 * Math.sin(u * 11), h = deep(u, v) * (Math.abs(Math.sin(Math.PI * way)) * 2 - 0.5) * (0.75 + 0.25 * Math.sin(u * 17 + 1))
    for (let k = 0; k < 3; k++) soft[i * 3 + k] += n[i * 3 + k] * h
  }
  return { p: Float64Array.from(soft), index }
}
/** Where a hand must be, in the measure of a stance, to have its wrist at a place in the world. */
export function reach(build: Build, stance: Stance, side: Side, wrist: Vector3): P {
  const f = solve(build, stance), s = measure(build).s, own = wrist.clone().sub(origin(f[`arm_${side}`])).divideScalar(s), chest = f.chest.clone().setPosition(0, 0, 0).invert()
  own.applyMatrix4(chest)
  return [own.x * (side === 'L' ? 1 : -1), own.y, own.z]
}

/** A turned thing: a profile of [along, radius] round an axis, closed at both ends. */
export function turned(from: Vector3, way: Vector3, profile: readonly (readonly [number, number])[], count: number): Surface {
  const y = way.clone().normalize(), x = new Vector3(Math.abs(y.x) < 0.9 ? 1 : 0, 0, Math.abs(y.x) < 0.9 ? 0 : 1).cross(y).normalize(), z = x.clone().cross(y), position: number[] = [], index: number[] = [], m = profile.length
  for (const [d, r] of profile) for (let i = 0; i < count; i++) { const a = i / count * 2 * Math.PI, p = from.clone().addScaledVector(y, d).addScaledVector(x, Math.cos(a) * r).addScaledVector(z, Math.sin(a) * r); position.push(p.x, p.y, p.z) }
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < count; i++) { const a = j * count + i, b = j * count + (i + 1) % count; index.push(a, a + count, b + count, a, b + count, b) }
  for (const [j, flip] of [[0, false], [m - 1, true]] as const) if (profile[j][1] > 0) for (let i = 1; i < count - 1; i++) { const o = j * count; index.push(...flip ? [o, o + i + 1, o + i].reverse() : [o, o + i, o + i + 1].reverse()) }
  return { position, index, normal: normals(position, index) }
}
