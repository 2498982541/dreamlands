// Skeletons that rest unturned, so a turn is always about the axes of the parent; legs that find their feet; gaits.
import { Matrix4, Quaternion, Vector3 } from 'three'
import { mix, step } from './shape.ts'

export interface Bone { name: string; parent?: string; at: Vector3 }
export type Pose = Record<string, { turn?: Quaternion; move?: Vector3 }>
export interface Clip { name: string; seconds: number; frames: number; pose: (phase: number) => Pose }
const deg = Math.PI / 180, X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1)

/** Degrees about x (positive lowers the front), y (to the animal's left) and z, as one rotation vector. */
export const turn = (x: number, y = 0, z = 0) => new Quaternion().setFromAxisAngle(new Vector3(x, y, z).normalize(), Math.hypot(x, y, z) * deg)
export const wave = (phase: number, lag = 0, times = 1) => Math.sin(2 * Math.PI * (phase * times - lag))
/** A bump from `a` over `b` back to nothing at `c`, on the circle of the phase. */
export const bump = (phase: number, a: number, b: number, c: number) => { const p = (phase - a + 2) % 1 + a; return p < b ? step(a, b, p) : step(c, b, p) }

const basis = (d: Vector3, n: Vector3) => { const x = d.clone().normalize(), z = x.clone().cross(n).normalize(); return new Matrix4().makeBasis(x, z.clone().cross(x), z) }
/** Where a bone stands in a pose. */
export function placed(at: Record<string, Bone>, pose: Pose, name?: string): Matrix4 {
  if (!name) return new Matrix4()
  const bone = at[name], own = pose[name], from = bone.at.clone().sub(bone.parent ? at[bone.parent].at : new Vector3()).add(own?.move ?? new Vector3())
  return placed(at, pose, bone.parent).multiply(new Matrix4().compose(from, own?.turn ?? new Quaternion(), new Vector3(1, 1, 1)))
}
/** Turns a bone so that `rest`, with `up` across it, comes to lie along `way` with `out` across it, all as directions in the world. */
export function lay(at: Record<string, Bone>, pose: Pose, name: string, rest: Vector3, up: Vector3, way: Vector3, out: Vector3) {
  const world = new Quaternion().setFromRotationMatrix(basis(way, out).multiply(basis(rest, up).invert())), parent = new Quaternion()
  placed(at, pose, at[name].parent).decompose(new Vector3(), parent, new Vector3())
  pose[name] = { ...pose[name], turn: parent.invert().multiply(world) }
}

/** `toe` is the point of the hoof or paw that stands on the ground. Bones: upper, lower, cannon, foot. */
export interface Leg { bones: string[]; parent: string; joints: Vector3[]; toe: Vector3 }
/** Angles a leg likes to have, in degrees, and how firmly it keeps to them. */
export interface Wish { angles: number[]; firm?: number[] }

export class Rig {
  bones: Bone[]
  legs: Record<'FL' | 'FR' | 'HL' | 'HR', Leg>
  at: Record<string, Bone>
  slip = 0
  worst = ''
  constructor(bones: Bone[], fore: { joints: number[][]; toe: number[]; parent: string }, hind: { joints: number[][]; toe: number[]; parent: string }) {
    const leg = (names: string[], { joints, toe, parent }: typeof fore, side: 1 | -1): Leg => {
      const flip = (p: number[]) => new Vector3(p[0] * side, p[1], p[2])
      return { bones: names.map(n => n + (side > 0 ? '_L' : '_R')), parent, joints: joints.map(flip), toe: flip(toe) }
    }
    const F = ['shoulder', 'forearm', 'cannon', 'hoof'], H = ['thigh', 'gaskin', 'shank', 'foot']
    this.legs = { FL: leg(F, fore, 1), FR: leg(F, fore, -1), HL: leg(H, hind, 1), HR: leg(H, hind, -1) }
    this.bones = [...bones, ...Object.values(this.legs).flatMap(l => l.bones.map((name, i) => ({ name, parent: i ? l.bones[i - 1] : l.parent, at: l.joints[i] })))]
    this.at = Object.fromEntries(this.bones.map(b => [b.name, b]))
  }

  /** Bends a leg so that its toe stands at `goal` with the foot pitched by `pitch` degrees, near the wished angles. Returns the distance missed. */
  reach(pose: Pose, leg: Leg, goal: Vector3, pitch: number, wish: Wish) {
    const base = placed(this.at, pose, leg.parent), firm = wish.firm ?? [1, 1, 1, 0.3], from = this.at[leg.parent].at, limb = [...leg.joints, leg.toe], fore = leg.bones[0].startsWith('shoulder')
    const lean = (a: Vector3, b: Vector3) => Math.atan2(b.z - a.z, a.y - b.y) / deg, straight = lean(limb[1], limb[2]) - lean(limb[0], limb[1]) - 3
    const chain = (a: number[]) => {
      const m = base.clone(), side = new Quaternion().setFromAxisAngle(Z, a[4] * deg)
      for (let i = 0; i < 4; i++) {
        const q = new Quaternion().setFromAxisAngle(X, a[i] * deg)
        m.multiply(new Matrix4().compose(limb[i].clone().sub(i ? limb[i - 1] : from), i ? q : side.clone().multiply(q), new Vector3(1, 1, 1)))
      }
      return { toe: limb[4].clone().sub(limb[3]).applyMatrix4(m), front: new Vector3(0, 0, 1).transformDirection(m) }
    }
    const miss = (a: number[]) => {
      const { toe, front } = chain(a)
      return [
        (toe.x - goal.x) * 2000, (toe.y - goal.y) * 2000, (toe.z - goal.z) * 2000, (Math.atan2(-front.y, front.z) / deg - pitch) * 5,
        ...[0, 1, 2, 3].map(i => (a[i] - wish.angles[i]) * firm[i] * 0.15), a[4] * 0.1,
        // no joint bends the wrong way: elbow and knee, stifle and hock
        Math.max(0, fore ? a[1] - straight : -24 - a[1]) * 3, Math.max(0, fore ? -3 - a[2] : a[2] - 28) * 3,
      ]
    }
    // a leg that stands almost straight has to be told that it may give way
    const tries = [[0, 0, 0, 0], ...fore ? [[16, -26, 8, 2], [30, -52, 30, -8]] : [[-10, 20, -20, 8]]].map(give => {
      let a = [...wish.angles.map((x, i) => x + give[i]), 0], r = miss(a), cost = r.reduce((s, x) => s + x * x, 0), damp = 1
      for (let round = 0; round < 120; round++) {
        const J = a.map((_, k) => miss(a.map((x, i) => i === k ? x + 0.05 : x)).map((x, i) => (x - r[i]) / 0.05))
        const A = J.map((p, i) => J.map((q, j) => p.reduce((s, x, n) => s + x * q[n], 0) * (i === j ? 1 + damp : 1))), b = J.map(p => -p.reduce((s, x, n) => s + x * r[n], 0))
        const d = solve(A, b), next = a.map((x, i) => x + d[i]), s = miss(next), c = s.reduce((q, x) => q + x * x, 0)
        if (c < cost) { const gain = cost - c; a = next; r = s; cost = c; damp = Math.max(damp / 5, 1e-6); if (gain < 1e-6) break } else damp *= 4
      }
      return { a, r, cost }
    }), { a, r } = tries.reduce((best, t) => t.cost < best.cost - 0.5 ? t : best)
    leg.bones.forEach((name, i) => { const q = new Quaternion().setFromAxisAngle(X, a[i] * deg); pose[name] = { turn: i ? q : new Quaternion().setFromAxisAngle(Z, a[4] * deg).multiply(q) } })
    return Math.hypot(r[0], r[1], r[2]) / 2000
  }

  /** All four feet where they were modelled. */
  planted(pose: Pose, wishes: Partial<Record<keyof Rig['legs'], Wish>> = {}, shift: Partial<Record<keyof Rig['legs'], Vector3>> = {}) {
    for (const [name, leg] of Object.entries(this.legs) as [keyof Rig['legs'], Leg][])
      this.slip = Math.max(this.slip, this.reach(pose, leg, leg.toe.clone().add(shift[name] ?? new Vector3()), 0, wishes[name] ?? { angles: [0, 0, 0, 0] }))
    return pose
  }

  gait(name: string, g: Gait): Clip {
    this.slip = 0
    const pose = (phase: number) => {
      const pose = g.body(phase)
      for (const [key, leg] of Object.entries(this.legs) as [keyof Rig['legs'], Leg][]) {
        const f = key[0] === 'F' ? 0 : 1, duty = g.duty[f], u = (phase - g.start[key] + 2) % 1, half = g.speed * g.seconds * duty / 2, goal = leg.toe.clone()
        goal.z += g.centre?.[f] ?? 0
        goal.x *= g.narrow ?? 1
        // the knee stays locked while the leg carries
        let pitch = 0, angles = [0, 0, 0, 0], lock = 1
        if (u < duty) {
          goal.z += half - 2 * half * u / duty
          pitch = (g.push?.[f] ?? 25) * step(0.72, 1, u / duty) ** 1.5
        } else {
          // the foot leaves and lands nearly at the speed of the ground
          const s = (u - duty) / (1 - duty), v = -2 * half / duty * (1 - duty) * (g.follow ?? 0.55), h = s * s * (3 - 2 * s)
          goal.z += mix(-half, half, h) + v * (s * (1 - s) ** 2 - s * s * (1 - s))
          goal.y = g.lift[f] * Math.sin(Math.PI * s ** 0.8) ** 1.3
          const fold = Math.sin(Math.PI * s ** 0.75) ** 1.5
          pitch = (g.push?.[f] ?? 25) * step(0.45, 0, s) + (g.tuck?.[f] ?? 60) * fold - 6 * bump(s, 0.7, 0.9, 1)
          angles = g.fold[f].map(a => a * fold)
          lock = step(0.3, 0, s) + step(0.85, 1, s)
        }
        const missed = this.reach(pose, leg, goal, pitch, { angles, firm: [0.7, 1, f ? 1 : mix(1, 5, lock), mix(0.5, 0.2, lock)] })
        if (u < duty && missed > this.slip) { this.slip = missed; this.worst = `${key} at ${(u / duty).toFixed(2)} of its stance` }
      }
      return pose
    }
    const clip = { name, seconds: g.seconds, frames: g.frames, pose }
    for (let i = 0; i < g.frames; i++) pose(i / g.frames)
    console.log(`${name}: ${g.speed} m/s, stride ${(g.speed * g.seconds).toFixed(2)} m, feet miss the ground track by at most ${(this.slip * 1000).toFixed(0)} mm, ${this.worst}`)
    return clip
  }
}

/** Pairs are for fore and hind legs. */
export interface Gait {
  seconds: number; frames: number; speed: number; duty: [number, number]; start: Record<'FL' | 'FR' | 'HL' | 'HR', number>
  lift: [number, number]; fold: [number[], number[]]; body: (phase: number) => Pose
  tuck?: [number, number]; push?: [number, number]; centre?: [number, number]; narrow?: number; follow?: number
}

function solve(A: number[][], b: number[]) {
  const m = A.map((r, i) => [...r, b[i]]), n = b.length
  for (let i = 0; i < n; i++) {
    const p = m.slice(i).reduce((best, r, k) => Math.abs(r[i]) > Math.abs(m[best][i]) ? i + k : best, i)
    ;[m[i], m[p]] = [m[p], m[i]]
    for (let k = i + 1; k < n; k++) { const f = m[k][i] / m[i][i]; for (let j = i; j <= n; j++) m[k][j] -= f * m[i][j] }
  }
  const x = new Array<number>(n).fill(0)
  for (let i = n - 1; i >= 0; i--) x[i] = (m[i][n] - m[i].reduce((s, a, j) => j > i && j < n ? s + a * x[j] : s, 0)) / m[i][i]
  return x
}
