// The nine clips. Every person walks on legs of its own length, so nobody's feet slide at the common speed.
import { Matrix4, Vector3 } from 'three'
import { direct, measure, origin, solve, turned, type Arm, type Build, type Frames, type Leg, type P, type Side, type Stance } from './figure.ts'
import { clamp, mix, smooth } from './sdf.ts'

export const SPEED = 1.3
const TAU = 2 * Math.PI, wave = (t: number, lag = 0, turns = 1) => Math.sin(TAU * (t * turns - lag))
const add = (a: P, b: P, t = 1): P => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t]
const blend = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
export const mixArm = (a: Arm, b: Arm, t: number): Arm => ({
  at: blend(a.at, b.at, t), elbow: blend(a.elbow ?? [0.25, -0.3, -1], b.elbow ?? [0.25, -0.3, -1], t), fingers: blend(a.fingers ?? [0, -1, 0], b.fingers ?? [0, -1, 0], t),
  palm: blend(a.palm ?? [-1, 0, 0.15], b.palm ?? [-1, 0, 0.15], t), curl: mix(a.curl ?? 0.2, b.curl ?? 0.2, t), shrug: blend(a.shrug ?? [0, 0, 0], b.shrug ?? [0, 0, 0], t),
})

/** How a person holds itself, and what its hands do while it stands or walks. */
export interface Habit {
  build: Build
  /** Arms that hold something keep still; free arms hang and swing. */
  hold?: Partial<Record<Side, Arm>>
  /** The burden on the shoulder or head. */
  bear?: Partial<Record<Side, Arm>>
  stoop?: number
  /** Where the thing it owns is, for each clip. */
  prop?: (clip: string, f: Frames) => Matrix4
  /** Part of the cycle for which a foot stands: below one half it trots. */
  stance?: number
  swing?: number
  apart?: number
  /** The stance in which it is dressed, instead of the first moment of `stand`. */
  dressed?: Stance
}
export const hang: Arm = { at: [0.075, -0.545, 0.05], elbow: [0.35, 0, -1], fingers: [-0.05, -1, 0.16], palm: [-1, -0.1, -0.12], curl: 0.35 }
const FOOT: P = [0.0, 0.08, 0]

/** One leg at a phase that starts with its heel striking the ground: ankle in metres from the hip's own place, pitch and bend of the toes. */
export function step(m: ReturnType<typeof measure>, speed: number, seconds: number, share: number, t: number, behind = 0.068) {
  const s = m.s, rise = 58, land = 17, heel = [-m.ankle, -behind * s], ball = [-m.ankle + 0.022 * s, m.ball], way = speed * seconds
  const turn = ([y, z]: number[], deg: number) => { const a = deg * Math.PI / 180; return [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)] }
  const flat = (t: number) => way * (share * 0.385 - t)
  const ground = (t: number) => {
    const pitch = t < 0.08 ? -land * (1 - t / 0.08) ** 1.5 : rise * smooth(share * 0.5, share * 1.32, t) / smooth(share * 0.5, share * 1.32, share)
    const on = pitch < 0 ? heel : ball, [y, z] = turn(on, pitch)
    return { y: (pitch < 0 ? 0 : 0.022 * s) - y, z: flat(t) + on[1] - z, pitch, toes: Math.max(0, pitch) }
  }
  if (t < share) return ground(t)
  const e = 1e-3, a = ground(share), a0 = ground(share - e), b = ground(0), b1 = ground(e), u = (t - share) / (1 - share), k = (1 - share) / e
  const curve = (p: number, dp: number, q: number, dq: number) => (2 * u ** 3 - 3 * u ** 2 + 1) * p + (u ** 3 - 2 * u ** 2 + u) * dp + (3 * u ** 2 - 2 * u ** 3) * q + (u ** 3 - u ** 2) * dq
  const pitch = mix(rise * (1 + 0.12 * Math.sin(Math.PI * Math.min(1, u * 3))) * smooth(0.62, 0, u), -land, smooth(0.4, 0.95, u)), z = curve(a.z, (a.z - a0.z) * k, b.z, (b1.z - b.z) * k)
  let y = curve(a.y, (a.y - a0.y) * k * 0.6, b.y, Math.min(0, (b1.y - b.y) * k) * 0.4) + 0.01 * s
  // no part of the foot touches the ground on its way
  const toes = Math.max(0, pitch) * smooth(0.75, 0.05, u), bent = turn([-0.022 * s, 0.078 * s], pitch - toes)
  for (const low of [turn(heel, pitch)[0], turn(ball, pitch)[0] - 0.022 * s, turn(ball, pitch)[0] + bent[0]]) y = Math.max(y, 0.02 * s * Math.min(1, 8 * u, 8 * (1 - u)) - low)
  return { y, z, pitch, toes }
}

interface Gait { seconds: number; speed: number; share: number; lean: number; swing: number; apart: number; /** From the ankle back to the heel, on shoes. */ behind?: number }
/** The legs, and the height of the hips that these legs allow, for a whole cycle. */
export function gait(b: Build, g: Gait) {
  const m = measure(b), n = 48, { s } = m
  const leg = (t: number, side: Side) => step(m, g.speed, g.seconds, g.share, (t + (side === 'L' ? 0 : 0.5)) % 1, g.behind)
  const reach = (m.thigh + m.shin) * 0.994
  const free = Array.from({ length: n }, (_, i) => Math.min(...(['L', 'R'] as const).map(side => { const l = leg(i / n, side); return l.y + Math.sqrt(Math.max(0.01, reach ** 2 - l.z ** 2 - (0.03 * s) ** 2)) })))
  const soft = free.map((_, i) => { let sum = 0, w = 0; for (let k = -7; k <= 7; k++) { const q = Math.exp(-((k / 3) ** 2)); sum += q * Math.min(m.hip - 0.006 * s, free[(i + k + n) % n]); w += q } return sum / w })
  const drop = Math.max(...soft.map((h, i) => h - free[i]))
  const height = (t: number) => { const x = t * n, i = Math.floor(x); return mix(soft[i % n], soft[(i + 1) % n], x - i) - Math.max(0, drop) - m.hip }
  return (t: number): Pick<Stance, 'hips' | 'spine' | 'chest' | 'neck' | 'head' | 'leg_L' | 'leg_R'> & { back: number } => {
    const of = (side: Side): Leg => { const l = leg(t, side); return { at: [-(m.hipWide / s) + g.apart, l.y / s, l.z / s], knee: [0.1, 0, 1], foot: [l.pitch, 7, l.toes] } }
    const back = Math.cos(TAU * t), yaw = -6 * back, over = Math.cos(TAU * (t - 0.3))
    return {
      hips: { at: [0.016 * over, height(t) / s, 0], turn: [g.lean, yaw, -2.5 * over] }, spine: [0, -yaw * 0.9, 2 * over], chest: [1, -yaw * 0.9, 1.5 * over], neck: [-g.lean * 0.6, yaw * 0.5, -0.6 * over], head: [-g.lean * 0.4 - 0.8 * wave(t, 0.1, 2), yaw * 0.3, -0.4 * over],
      leg_L: of('L'), leg_R: of('R'), back,
    }
  }
}

const swinging = (back: number, side: Side, amount: number): Arm => {
  const f = -back * (side === 'L' ? 1 : -1) * amount, bent = Math.max(0, f)
  return { at: [0.075, -0.535 + 0.07 * bent + 0.03 * f * f, 0.035 + 0.21 * f], elbow: [0.35, 0, -1], fingers: [-0.06, -1, 0.2 + 0.45 * f], palm: [-1, -0.1, -0.1], curl: 0.35 }
}

export interface Clip { name: string; seconds: number; frames: number; pose: (t: number) => Stance }
export function clips(who: Habit): Clip[] {
  const { build } = who, m = measure(build), { s } = m, stoop = who.stoop ?? 0, g = gait(build, { seconds: 1.1, speed: SPEED, share: who.stance ?? 0.62, lean: 2 + stoop * 0.4, swing: 1, apart: who.apart ?? 0.055 })
  const arm = (side: Side, back: number, table: Habit['hold'] = who.hold): Arm => {
    const held = table?.[side]
    return held ? { ...held, at: add(held.at, [0, 0.004 * back, 0.006 * back]) } : swinging(back, side, who.swing ?? 1)
  }
  const trunk = (x: Pick<Stance, 'chest' | 'neck'>, more: number) => ({ chest: add(x.chest ?? [0, 0, 0], [stoop * more, 0, 0]), neck: add(x.neck ?? [0, 0, 0], [stoop * 0.5 * more, 0, 0]) })
  const standing = (shift: number): Pick<Stance, 'hips' | 'leg_L' | 'leg_R' | 'spine'> => {
    // the hip over the free leg sinks and that knee gives
    const x = 0.024 * shift
    return { hips: { at: [x, -0.006 - 0.008 * Math.abs(shift), 0], turn: [1, 3 * shift, -2.6 * shift] }, spine: [0, -2 * shift, 3 * shift], leg_L: { at: [FOOT[0], FOOT[1], 0.012], knee: [0.15, 0, 1], foot: [0, 9, 0] }, leg_R: { at: [FOOT[0], FOOT[1], -0.012], knee: [0.18, 0, 1], foot: [0, 13, 0] } }
  }
  const prop = (clip: string) => who.prop && ((f: Frames) => who.prop!(clip, f))
  const still = (side: Side, t: number, table = who.hold): Arm => { const held = table?.[side]; const b = wave(t); return held ? { ...held, at: add(held.at, [0, 0.003 * b, 0.002 * b]) } : { ...hang, at: add(hang.at, [0.006 * b, 0.002 * b, 0.006 * wave(t, 0.2)]) } }
  const walk = (t: number, table = who.hold): Stance => { const { back, ...body } = g(t); return { ...body, ...trunk(body, 1), arm_L: arm('L', back, table), arm_R: arm('R', back, table) } }

  const seat = 0.45, sat = (t: number): Stance => {
    const low = (seat + 0.105 * s * (build.girth ?? 1) ** 0.5 - m.pelvis) / s, knee = seat + 0.06 * s, dangle = knee < m.shin + m.ankle - 0.02 ? 0 : wave(t) * 5
    const y = Math.max(0.08, (knee - m.shin) / s - 0.0), z = m.thigh / s - 0.015
    const foot = (o: number): Leg => ({ at: [0.02, y, z + (y > 0.085 ? 0.03 * wave(t, o) : o * 0.05)], knee: [0.12, 1, 0.4], foot: [y > 0.085 ? 14 + dangle * o : 0, 10, 0] })
    const b = wave(t)
    return {
      hips: { at: [0, low, 0], turn: [-4, 0, 0] }, spine: [5 + 0.6 * b, 0, 0], chest: [4 + stoop - 0.8 * b, 2 * wave(t, 0.3), 0], neck: [stoop * 0.5, 4 * wave(t, 0.3), 0], head: [2, 7 * wave(t, 0.35), 2 * wave(t, 0.1)],
      leg_L: foot(0.4), leg_R: foot(-0.2),
      arm_L: who.hold?.L ?? { at: [0.02, -0.36 + 0.003 * b, 0.33], elbow: [0.6, -0.4, -0.7], fingers: [-0.35, -0.25, 1], palm: [-0.1, -1, -0.1], curl: 0.35 },
      arm_R: who.hold?.R ?? { at: [0.02, -0.365 + 0.003 * b, 0.3], elbow: [0.6, -0.4, -0.7], fingers: [-0.4, -0.25, 1], palm: [-0.1, -1, -0.1], curl: 0.35 },
      skirt: { front: [88, 12, 0], back: [84, -8, 0] }, prop: prop('sit'),
    }
  }
  /** Both hands on the loom of an oar: reach, catch, pull, feather. The hands go round a flat loop. */
  const row = (t: number): Stance => {
    const base = sat(0), u = t < 0.1 ? t + 1 : t, drive = u < 0.55 ? smooth(0.1, 0.55, u) : 1 - smooth(0.55, 1.1, u), lift = Math.cos(TAU * (t - 0.325))
    const lean = mix(30, -14, drive), hand = (o: number, y: number): Arm => ({ world: true, at: [o, mix(0.83, 0.98, drive) + 0.045 * lift + y, mix(0.68, 0.3, drive)], elbow: [mix(0.4, 0.8, drive), -0.5, -0.6], fingers: [-0.25, 0.25, 0.9], palm: [0, -0.9, 0.35], curl: 0.85 })
    const at = (build.height < 1.4 ? 0.92 : 1), z = (a: Arm): Arm => ({ ...a, at: [a.at[0], a.at[1] / s * mix(1, s, 0.5) * at, a.at[2]] })
    return { ...base, hips: { ...base.hips, turn: [lean * 0.45, 0, 0] }, spine: [lean * 0.3 + 4, 0, 0], chest: [lean * 0.25 + 3, 0, 0], neck: [-lean * 0.35, 0, 0], head: [-lean * 0.35, 0, 0], arm_L: z(hand(0.13, 0.0)), arm_R: z(hand(-0.13, 0.0)), skirt: { front: [88, 12, 0], back: [84, -8, 0] }, prop: prop('row') }
  }
  /** Long strokes from right to left before the feet, both hands on the broom. */
  const sweep = (t: number): Stance => {
    const c = Math.cos(TAU * t), k = wave(t), x = 0.2 * c, lift = 0.05 * Math.max(0, -k)
    const base = standing(-0.5 * c)
    return {
      ...base, hips: { at: [-0.02 * c, -0.035, 0], turn: [9, 9 * c, 0] }, spine: [8, 6 * c, 0], chest: [9, 5 * c, 0], neck: [4, -5 * c, 0], head: [8, -4 * c, 0],
      leg_L: { at: [0.03, 0.08, 0.13], foot: [0, 12, 0] }, leg_R: { at: [0.03, 0.08, -0.12], foot: [0, 16, 0] },
      arm_L: { world: true, at: [0.05 + x * 0.55, 1.1 + lift, 0.36], elbow: [0.7, -0.5, -0.4], fingers: [-0.7, 0.05, 0.55], palm: [-0.4, -0.3, -0.8], curl: 0.95 },
      arm_R: { world: true, at: [-0.13 + x * 0.95, 0.8 + lift, 0.44], elbow: [0.7, -0.4, -0.5], fingers: [-0.45, -0.45, 0.6], palm: [-0.5, -0.5, 0.6], curl: 0.95 },
      prop: prop('sweep'),
    }
  }
  const bow = (t: number): Stance => {
    const d = smooth(0.05, 0.38, t) * smooth(0.92, 0.6, t), base = standing(0)
    const heart: Arm = { at: [-0.15, -0.16, 0.2], elbow: [0.8, -0.6, 0], fingers: [-0.9, 0.35, 0.1], palm: [0, 0.1, -1], curl: 0.25 }
    return { ...base, hips: { at: [0, -0.006, -0.06 * d], turn: [1 + 22 * d, 0, 0] }, spine: [12 * d, 0, 0], chest: [stoop + 10 * d, 0, 0], neck: [stoop * 0.5 + 8 * d, 0, 0], head: [10 * d, 0, 0], arm_L: who.hold?.L ?? mixArm(hang, { ...hang, at: [0.07, -0.52, 0.14] }, d), arm_R: who.hold?.R ?? mixArm(hang, heart, smooth(0, 0.8, d)), prop: prop('bow') }
  }
  const talk = (t: number): Stance => {
    const w = wave(t), base = standing(0.6 * wave(t, 0.1)), beat = Math.max(0, wave(t, 0.0, 3)), up = smooth(0, 0.14, t) * smooth(0.62, 0.48, t), also = smooth(0.42, 0.56, t) * smooth(1, 0.86, t)
    const say = (open: number): Arm => ({ at: [0.05 + 0.05 * open, -0.25 + 0.05 * beat, 0.29], elbow: [0.5, -0.8, -0.35], fingers: [0.15 + 0.3 * open, 0.35, 0.9], palm: [-0.55, 0.75, -0.1], curl: 0.18 })
    return { ...base, chest: [stoop + 1.5 * beat * up, 5 * w, 0], neck: [stoop * 0.5, 4 * w, 0], head: [-2 + 4 * wave(t, 0.2, 3), 8 * wave(t, 0.06), 3 * wave(t, 0.3)], arm_L: who.hold?.L ?? mixArm(hang, say(0.4), also), arm_R: who.prop && who.hold?.R ? who.hold.R : mixArm(who.hold?.R ?? hang, say(w), up), prop: prop('talk') }
  }
  const stand = (t: number): Stance => {
    const base = standing(0.55 + 0.45 * wave(t, 0.2)), b = wave(t)
    return { ...base, chest: [stoop - 0.9 * b, -1.5, -1.2], neck: [stoop * 0.5, 2 * wave(t, 0.15), 0], head: [0.8 * b, 6 * wave(t, 0.1), 0.8], arm_L: still('L', t), arm_R: still('R', t), prop: prop('stand') }
  }
  /** The Elder Sign, traced before the face by whichever hand is free: a stroke down and two twigs off it. Then the hand goes to the heart. */
  const sign = (t: number): Stance => {
    const side: Side = who.hold?.L ? 'R' : 'L', base = standing(0.3 * wave(t, 0.1))
    const trace = (x: number, y: number): Arm => ({ at: [x, y, 0.37], elbow: [0.7, -0.7, -0.2], fingers: [-0.15, 1, 0.25], palm: [-0.15, -0.1, 1], curl: 0.12 })
    const keys: [number, Arm][] = [[0.1, who.hold?.[side] ?? hang], [0.24, trace(-0.09, 0.19)], [0.38, trace(-0.09, -0.17)], [0.45, trace(-0.09, 0.0)], [0.52, trace(0.09, 0.15)], [0.58, trace(-0.09, 0.0)], [0.65, trace(-0.27, 0.15)],
      [0.76, { at: [-0.14, -0.14, 0.2], elbow: [0.8, -0.6, 0], fingers: [-0.9, 0.35, 0.1], palm: [0, 0.1, -1], curl: 0.25 }], [0.86, { at: [-0.14, -0.14, 0.2], elbow: [0.8, -0.6, 0], fingers: [-0.9, 0.35, 0.1], palm: [0, 0.1, -1], curl: 0.25 }], [0.98, who.hold?.[side] ?? hang]]
    const i = keys.findIndex(([at]) => at > t)
    const hand = i < 0 ? keys.at(-1)![1] : i === 0 ? keys[0][1] : mixArm(keys[i - 1][1], keys[i][1], smooth(keys[i - 1][0], keys[i][0], t))
    const bent = smooth(0.66, 0.78, t) * smooth(0.95, 0.86, t)
    const other: Side = side === 'L' ? 'R' : 'L', arms = { [side]: hand, [other]: still(other, t) } as Record<Side, Arm>
    return { ...base, chest: [stoop + 5 * bent, 0, 0], neck: [stoop * 0.5 + 6 * bent, 0, 0], head: [-3 + 16 * bent, 0, 0], arm_L: arms.L, arm_R: arms.R, prop: prop('sign') }
  }
  return [
    { name: 'walk', seconds: 1.1, frames: 22, pose: t => ({ ...walk(t), prop: prop('walk') }) },
    { name: 'stand', seconds: 4, frames: 16, pose: stand },
    { name: 'talk', seconds: 5, frames: 40, pose: talk },
    { name: 'carry', seconds: 1.1, frames: 22, pose: t => { const w = walk(t, who.bear ?? who.hold); return { ...w, head: [0, (w.head?.[1] ?? 0) * 0.5, 0], prop: prop('carry') } } },
    { name: 'sit', seconds: 4, frames: 12, pose: sat },
    { name: 'row', seconds: 2.4, frames: 24, pose: row },
    { name: 'sweep', seconds: 2, frames: 20, pose: sweep },
    { name: 'bow', seconds: 3, frames: 20, pose: bow },
    { name: 'sign', seconds: 7, frames: 42, pose: sign },
  ]
}
export const bindStance = (who: Habit): Stance => { if (who.dressed) return who.dressed; const s = clips(who).find(c => c.name === 'stand')!.pose(0); const x = who.stoop ?? 0; return { ...s, hips: { at: [0, -0.004, 0] as P, turn: [0, 0, 0] as P }, spine: [0, 0, 0] as P, chest: [x, 0, 0] as P, neck: [x / 2, 0, 0] as P, head: [0, 0, 0] as P } }
export const solved = (who: Habit) => {
  const bind = solve(who.build, bindStance(who))
  return { bind, clips: clips(who).map(({ name, seconds, frames, pose }) => ({ name, seconds, poses: Array.from({ length: frames + 1 }, (_, i) => solve(who.build, pose(i % frames / frames))) })) }
}
export const between = (f: Frames, a: Side, b: Side) => origin(f[`hand_${a}`]).lerp(origin(f[`hand_${b}`]), 0.5)
/** A matrix with its y axis from one point to another. */
export function shaft(from: Vector3, to: Vector3, front = new Vector3(0, 0, 1)) {
  const y = to.clone().sub(from).normalize(), x = y.clone().cross(front).normalize(), z = x.clone().cross(y)
  return new Matrix4().makeBasis(x, y, z).setPosition(from)
}
export { add, clamp, direct, turned, wave }
