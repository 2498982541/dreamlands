// A human being as joints: proportions, and a stance solved into one frame per bone.
// Trunk frames: y up, z front. Limbs: y along the limb, z the side it bends to (knee: the kneecap), x outward.
// Hands: y to the fingers, z out of the palm, x to the thumb. Feet: y up, z to the toes, x outward.
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { limb, mix, v3, type P } from './sdf.ts'
export type { P } from './sdf.ts'

export interface Build {
  height: number
  /** Height of the head as a part of the height, 0.13 for an adult. */
  head?: number
  female?: number
  /** Widths against the average: whole body, shoulders, hips. */
  girth?: number; shoulders?: number; hips?: number
  muscle?: number; belly?: number
  legs?: number
}
export type Side = 'L' | 'R'
export const sides: [Side, 1 | -1][] = [['L', 1], ['R', -1]]
const trunk = ['hips', 'spine', 'chest', 'neck', 'head'] as const, paired = ['clavicle', 'arm', 'forearm', 'hand', 'fingers', 'thigh', 'shin', 'foot', 'toes'] as const
export type Bone = typeof trunk[number] | `${typeof paired[number]}_${Side}` | `skirt_${'front' | 'back'}${'' | '_low'}` | 'prop'
export const parents: Record<Bone, Bone | null> = {
  hips: null, spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck',
  clavicle_L: 'chest', arm_L: 'clavicle_L', forearm_L: 'arm_L', hand_L: 'forearm_L', fingers_L: 'hand_L',
  clavicle_R: 'chest', arm_R: 'clavicle_R', forearm_R: 'arm_R', hand_R: 'forearm_R', fingers_R: 'hand_R',
  thigh_L: 'hips', shin_L: 'thigh_L', foot_L: 'shin_L', toes_L: 'foot_L', thigh_R: 'hips', shin_R: 'thigh_R', foot_R: 'shin_R', toes_R: 'foot_R',
  skirt_front: 'hips', skirt_front_low: 'skirt_front', skirt_back: 'hips', skirt_back_low: 'skirt_back', prop: null,
}
export const bones = Object.keys(parents) as Bone[]
export type Frames = Record<Bone, Matrix4>

/** Lengths in metres. */
export function measure(b: Build) {
  const s = b.height / 1.75, f = b.female ?? 0, leg = (b.legs ?? 1) * s, head = (b.head ?? 0.1286) * b.height
  const thigh = 0.43 * leg, shin = 0.42 * leg, ankle = 0.08 * s, hip = thigh + shin + ankle, top = b.height - head
  return {
    s, f, head, thigh, shin, ankle, hip, hipWide: 0.088 * s * (b.hips ?? 1), pelvis: hip + 0.04 * s, trunk: top + 0.025 * s - hip - 0.04 * s,
    shoulder: mix(0.178, 0.158, f) * s * (b.shoulders ?? 1), arm: 0.31 * s, forearm: 0.25 * s, hand: mix(0.185, 0.172, f) * s, ball: 0.125 * s,
  }
}
export type Sizes = ReturnType<typeof measure>

export interface Arm {
  /** Wrist, in metres of a body 1.75 m high: from the shoulder joint, along the axes of the chest (x outward). `world` gives it from the ground instead. */
  at: P; world?: boolean
  /** Where the elbow points, where the fingers point and where the palm looks; x outward. */
  elbow?: P; fingers?: P; palm?: P
  curl?: number
  /** Degrees by which the shoulder is lifted and brought forward. */
  shrug?: P
}
export interface Leg {
  /** Ankle joint, in metres of a body 1.75 m high, from the ground under the hip; x outward. */
  at: P
  knee?: P
  /** Degrees: toes down, toes outward, toes bent up. */
  foot?: P
}
export interface Stance {
  /** Pelvis against its standing height, and turns in degrees: bow forward, turn to the left, lean to the left. */
  hips?: { at?: P; turn?: P }
  spine?: P; chest?: P; neck?: P; head?: P
  arm_L: Arm; arm_R: Arm; leg_L: Leg; leg_R: Leg
  prop?: Matrix4 | ((frames: Frames) => Matrix4)
  /** Front and back of a skirt in degrees from the vertical, forward positive: above the knee, below it, turn to the left. Absent: the legs push it. */
  skirt?: { front: P; back: P }
}
const deg = Math.PI / 180
export const turned = ([x, y, z]: P) => new Matrix4().makeRotationFromEuler(new Euler(x * deg, y * deg, -z * deg, 'YXZ'))
export const origin = (m: Matrix4) => new Vector3().setFromMatrixPosition(m)
export const direct = (m: Matrix4, p: P) => v3(p).transformDirection(m)

/** Middle joint of a limb of two parts; `pole` is where it points. */
function bend(from: Vector3, to: Vector3, a: number, b: number, pole: Vector3) {
  const d = to.clone().sub(from), l = Math.min(d.length(), (a + b) * 0.9995), along = d.normalize(), end = from.clone().addScaledVector(along, l)
  const x = (a * a - b * b + l * l) / (2 * l), out = pole.clone().addScaledVector(along, -pole.dot(along)).normalize()
  return { end, joint: from.clone().addScaledVector(along, x).addScaledVector(out, Math.sqrt(Math.max(0, a * a - x * x))), out }
}

export function solve(b: Build, stance: Stance): Frames {
  const m = measure(b), { s } = m, out = {} as Frames
  const place = (parent: Matrix4, at: P, turn: P = [0, 0, 0]) => parent.clone().multiply(new Matrix4().makeTranslation(...at)).multiply(turned(turn))
  const h = stance.hips ?? {}
  out.hips = place(new Matrix4(), [(h.at?.[0] ?? 0) * s, m.pelvis + (h.at?.[1] ?? 0) * s, (h.at?.[2] ?? 0) * s], h.turn)
  const up = m.trunk / 0.58
  out.spine = place(out.hips, [0, 0.12 * up, -0.012 * s], stance.spine)
  out.chest = place(out.spine, [0, 0.17 * up, -0.008 * s], stance.chest)
  out.neck = place(out.chest, [0, 0.2 * up, -0.022 * s], stance.neck)
  out.head = place(out.neck, [0, 0.09 * up, 0.018 * s], stance.head)
  for (const [side, o] of sides) {
    const arm = stance[`arm_${side}`], leg = stance[`leg_${side}`], flip = ([x, y, z]: P): P => [x * o, y, z]
    const c = arm.shrug ?? [0, 0, 0]
    const clavicle = place(out.chest, [0.02 * s * o, 0.155 * up, 0.03 * s], [0, -c[1] * o, -c[0] * o])
    out[`clavicle_${side}`] = clavicle
    const shoulder = new Vector3((m.shoulder - 0.02 * s) * o, 0, -0.035 * s).applyMatrix4(clavicle)
    const wrist = arm.world ? v3(arm.at).multiplyScalar(s) : v3(flip(arm.at)).multiplyScalar(s).transformDirection(out.chest).multiplyScalar(Math.hypot(...arm.at) * s).add(shoulder)
    const { end, joint, out: pole } = bend(shoulder, wrist, m.arm, m.forearm, direct(out.chest, flip(arm.elbow ?? [0.25, -0.3, -1])))
    const front = pole.clone().negate()
    const sided = (f: Matrix4) => o === 1 ? f.multiply(new Matrix4().makeScale(-1, 1, 1)) : f
    out[`arm_${side}`] = sided(limb(shoulder, joint, front))
    const along = end.clone().sub(joint).normalize()
    const fingers = arm.fingers ? direct(out.chest, flip(arm.fingers)) : along.clone()
    const palm = direct(out.chest, flip(arm.palm ?? [-1, 0, 0.15]))
    const hand = sided(limb(end, end.clone().add(fingers), palm))
    const flex = joint.clone().sub(shoulder).normalize().negate()
    const lower = limb(joint, end, front.clone().addScaledVector(along, -front.dot(along)).lengthSq() > 0.03 ? front : flex)
    // the forearm takes half of the twist of the hand
    const zf = new Vector3().setFromMatrixColumn(lower, 2), zh = new Vector3().setFromMatrixColumn(hand, 2)
    zh.addScaledVector(along, -zh.dot(along)).normalize()
    out[`forearm_${side}`] = sided(limb(joint, end, zf.dot(zh) < -0.95 ? zh.clone().cross(along) : zf.add(zh)))
    out[`hand_${side}`] = hand
    out[`fingers_${side}`] = place(hand, [0, 0.52 * m.hand, 0.002 * s], [(arm.curl ?? 0.2) * 90, 0, 0])

    const hip = new Vector3(m.hipWide * o, m.hip - m.pelvis, 0).applyMatrix4(out.hips)
    const ankle = new Vector3(m.hipWide * o + leg.at[0] * o * s, leg.at[1] * s, leg.at[2] * s)
    const l = bend(hip, ankle, m.thigh, m.shin, v3(flip(leg.knee ?? [0.12, 0, 1])))
    out[`thigh_${side}`] = sided(limb(hip, l.joint, l.out))
    out[`shin_${side}`] = sided(limb(l.joint, l.end, l.out))
    const [down, outward, toes] = leg.foot ?? [0, 8, 0]
    const foot = new Matrix4().setPosition(l.end).multiply(turned([0, outward * o, 0])).multiply(turned([down, 0, 0])).multiply(new Matrix4().makeScale(o, 1, 1))
    out[`foot_${side}`] = foot
    out[`toes_${side}`] = place(foot, [0, -m.ankle + 0.022 * s, m.ball], [-toes, 0, 0])
  }
  const skirt = stance.skirt ?? pushed(out), middle = origin(out.thigh_L).lerp(origin(out.thigh_R), 0.5)
  for (const part of ['front', 'back'] as const) {
    const [high, low, yaw] = skirt[part], top = new Matrix4().setPosition(middle).multiply(turned([0, yaw + (h.turn?.[1] ?? 0), 0])).multiply(turned([-high, 0, 0]))
    out[`skirt_${part}`] = top
    out[`skirt_${part}_low`] = place(top, [0, -m.thigh, 0], [high - low, 0, 0])
  }
  out.prop = typeof stance.prop === 'function' ? stance.prop(out) : stance.prop ?? out.hand_R.clone()
  return out
}

/** How far the legs push a hanging skirt forward and back. */
export function pushed(f: Frames): NonNullable<Stance['skirt']> {
  const hip = origin(f.thigh_L).lerp(origin(f.thigh_R), 0.5), long = origin(f.thigh_L).distanceTo(origin(f.shin_L))
  const legs = sides.map(([side]) => ({ knee: origin(f[`shin_${side}`]), ankle: origin(f[`foot_${side}`]) }))
  const angle = (a: Vector3, b: Vector3) => Math.atan2(b.z - a.z, a.y - b.y) / deg
  const [l, r] = legs.map(({ knee }) => angle(hip, knee)), yaw = Math.max(-24, Math.min(24, (r - l) * 0.45))
  const part = (most: (...x: number[]) => number): P => {
    const high = most(0, l, r), at = hip.clone().add(new Vector3(0, -Math.cos(high * deg), Math.sin(high * deg)).multiplyScalar(long))
    return [high, Math.max(high - 24, most(0, ...legs.map(({ ankle }) => ankle.y < at.y - 0.05 ? angle(at, ankle) : 0))), yaw * 0.6]
  }
  return { front: part(Math.max), back: part(Math.min) }
}

/** Where a bone goes between two solved stances, as a node of a skeleton that rests unturned in the first. */
export function carry(bind: Matrix4, now: Matrix4) {
  const q = new Quaternion(), p = new Vector3(), size = new Vector3()
  now.clone().multiply(bind.clone().setPosition(0, 0, 0).invert()).decompose(p, q, size)
  return { at: origin(now), turn: q }
}
