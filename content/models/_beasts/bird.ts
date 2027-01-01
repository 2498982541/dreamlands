// Birds of few triangles: a turned body, wings of separate feathers that beat, spread and fold.
import type { Vector3 } from 'three'
import { writeGlb, type Palette } from './glb.ts'
import { curve, Mesh, shade, to, v3, type Weights } from './mesh.ts'
import { lay, placed, turn, wave, type Bone, type Clip, type Pose } from './rig.ts'
import { mix, step } from './shape.ts'

export interface BirdSpec {
  name: string; palette: Palette
  /** Rows of the body from tail to face: z, y, half width, half height. */
  body: [number, number, number, number][]; sides: number; face: Vector3; coat: (p: Vector3) => Vector3
  /** Beak from its base: z, y, half width, half height. */
  beak: [number, number, number, number][]
  eye: { at: Vector3; r: number; sides: number; colour: Vector3 }
  /** Shoulder, elbow, wrist, end of the hand; chord and thickness of the arm at these. */
  wing: { joints: Vector3[]; chord: number[]; thick: number; tertials: number; secondaries: number; primaries: number; long: [body: number, wrist: number, inner: number, longest: number]; wide: number; finger: number; fan: [inner: number, outer: number]; colour: (span: number, along: number) => Vector3 }
  tail: { count: number; long: number; wedge: number; spread: number; wide: number; at: Vector3; colour: Vector3 }
  legs: (mesh: Mesh) => void
  hip: Vector3; ankle: Vector3; foot: Vector3; neck: Vector3; middle: Vector3
}
const TAU = 2 * Math.PI, deg = Math.PI / 180

export function makeBird(s: BirdSpec) {
  const mesh = new Mesh(), UP = v3(0, 1, 0), J = s.wing.joints
  const trunk = (p: Vector3): Weights => { const t = step(s.neck.z - 0.025, s.neck.z + 0.03, p.z); return { body: 1 - t, head: t } }
  // body
  const row = ([z, y, w, h]: number[]) => Array.from({ length: s.sides }, (_, j) => {
    const a = (j + 0.5) / s.sides * TAU, p = v3(Math.sin(a) * w, y + Math.cos(a) * h * (Math.cos(a) < 0 ? 1.08 : 0.94), z)
    return mesh.add(p, trunk(p), s.coat(p))
  })
  const rows = s.body.map(row), first = s.body[0], rump = mesh.add(v3(0, first[1], first[0] - 0.02), { body: 1 }, s.coat(v3(0, first[1], first[0]))), face = mesh.add(s.face, { head: 1 }, s.coat(s.face))
  mesh.weave('feather', rows.map(r => r.toReversed()), true)
  for (let j = 0; j < s.sides; j++) { const k = (j + 1) % s.sides; mesh.face('feather', rump, rows[0][j], rows[0][k]); mesh.face('feather', face, rows.at(-1)![k], rows.at(-1)![j]) }
  // beak: four-sided, its ridge bent down to the point
  const bill = s.beak.slice(0, -1).map(([z, y, w, h]) => [[0, 1], [1, -0.1], [0, -1], [-1, -0.1]].map(([a, b]) => mesh.add(v3(a * w, y + b * h, z), { head: 1 }))), last = s.beak.at(-1)!, point = mesh.add(v3(0, last[1], last[0]), { head: 1 })
  mesh.weave('beak', bill.map(r => r.toReversed()), true)
  for (let j = 0; j < 4; j++) mesh.face('beak', point, bill.at(-1)![(j + 1) % 4], bill.at(-1)![j])
  mesh.both(() => mesh.eye(s.eye.at, v3(1, 0.12, 0.3), s.eye.r, 'head', s.eye.colour, s.eye.sides))

  /** One feather, both faces, slightly domed; the tilt lets each lie over the next. */
  const feather = (root: Vector3, way: Vector3, long: number, wide: number, tilt: number, w: (along: number) => Weights, colour: (along: number) => Vector3) => {
    const d = way.clone().normalize(), across = d.clone().cross(UP).normalize().addScaledVector(UP, tilt).normalize(), up = across.clone().cross(d)
    const outline = [[-0.32, 0], [0.32, 0], [0.5, 0.72], [0.12, 1], [-0.5, 0.8]] as const
    for (const face of [1, -1]) {
      const v = outline.map(([a, b]) => mesh.add(root.clone().addScaledVector(d, b * long).addScaledVector(across, a * wide).addScaledVector(up, 0.0012 * face), w(b), colour(b).multiplyScalar(face > 0 ? 1 : 0.8), up.clone().multiplyScalar(face).addScaledVector(across, a * 0.5).normalize()))
      for (const t of [[0, 1, 2], [0, 2, 4], [4, 2, 3]]) face > 0 ? mesh.face('feather', v[t[0]], v[t[1]], v[t[2]]) : mesh.face('feather', v[t[0]], v[t[2]], v[t[1]])
    }
  }
  const [S, E, W, H] = J, wing = s.wing
  mesh.both(() => {
    // arm with its coverts: a flat four-sided tube over the roots of the feathers
    const at = [v3(0.012, S.y, S.z + 0.01), S, E, E.clone().lerp(W, 0.5), W, H], chord = [wing.chord[0], wing.chord[0], wing.chord[1], (wing.chord[1] + wing.chord[2]) / 2, wing.chord[2], wing.chord[3]]
    const bones: Weights[] = [{ body: 1 }, { body: 0.5, humerus_L: 0.5 }, { humerus_L: 0.5, forearm_L: 0.5 }, { forearm_L: 1 }, { forearm_L: 0.5, hand_L: 0.5 }, { hand_L: 1 }]
    const ring = at.map((p, i) => { const c = chord[i], h = wing.thick * [1.3, 1.2, 1, 0.8, 0.6, 0.25][i], k = i === 2 ? 0.045 : 0; return [[0.2 * c + k, 0], [-0.15 * c + k, h], [-c, 0.002], [-0.2 * c + k, -h * 0.7]].map(([z, y]) => { const q = p.clone().add(v3(0, y, z)); 
      // the hind edge goes with the feathers when they close
      const [closing, share] = ([['tert_L', 0], ['tert_L', 1], ['tert_L', 0.8], ['sec_L', 0.6], ['sec_L', 0.4], ['prim_L', 1]] as const)[i], w = y === 0.002 ? { ...Object.fromEntries(Object.entries(bones[i]).map(([b, x]) => [b, x * (1 - share)])), [closing]: share } : bones[i]
      return mesh.add(q, w, wing.colour(q.x, 0)) }) })
    mesh.weave('feather', ring, true)
    mesh.quad('feather', ring[5][0], ring[5][1], ring[5][2], ring[5][3])
    const [body, wrist, inner, longest] = wing.long
    for (let i = 0; i < wing.tertials; i++) { const t = (i + 0.6) / wing.tertials, r = S.clone().lerp(E, t).add(v3(0, -0.002, -0.02)); feather(r, v3(0.1, -0.02, -1), body * (0.86 + 0.14 * t), wing.wide * 1.25, -0.14, b => ({ humerus_L: 1 - b, tert_L: b }), b => wing.colour(r.x, b)) }
    for (let i = 0; i < wing.secondaries; i++) { const t = (i + 0.5) / wing.secondaries, r = E.clone().lerp(W, t).add(v3(0, -0.002, -0.012)); feather(r, v3(mix(0.1, 0.32, t), -0.02, -1), mix(body, wrist, t), wing.wide, -0.14, b => ({ forearm_L: 1 - b, sec_L: b }), b => wing.colour(r.x, b)) }
    for (let i = 0; i < wing.primaries; i++) {
      const t = i / (wing.primaries - 1), r = W.clone().lerp(H, t).add(v3(0, -0.002, -0.008)), a = mix(wing.fan[0], wing.fan[1], t ** 0.85) * deg
      const long = t < 0.8 ? mix(inner, longest, step(0, 0.8, t)) : mix(longest, longest * 0.9, (t - 0.8) / 0.2)
      feather(r, v3(Math.sin(a), 0.03 * t, -Math.cos(a)), long, wing.wide * mix(1, wing.finger, t), -0.14, b => ({ hand_L: 1 - b * (1 - t), prim_L: b * (1 - t) }), b => wing.colour(r.x + Math.sin(a) * long * b, b))
    }
  })
  for (let i = 0; i < s.tail.count; i++) {
    const t = s.tail.count > 1 ? i / (s.tail.count - 1) * 2 - 1 : 0, a = t * s.tail.spread * deg
    feather(s.tail.at.clone().add(v3(-t * 0.012, -0.003 * Math.abs(t), 0)), v3(-Math.sin(a), 0, -Math.cos(a)), s.tail.long * (1 - s.tail.wedge * t * t), s.tail.wide, t * 0.12, () => ({ tail: 1 }), b => s.tail.colour.clone().multiplyScalar(mix(0.8, 1, b)))
  }
  mesh.both(() => s.legs(mesh))

  const left: Bone[] = [
    { name: 'humerus_L', parent: 'body', at: S }, { name: 'forearm_L', parent: 'humerus_L', at: E }, { name: 'hand_L', parent: 'forearm_L', at: W },
    { name: 'tert_L', parent: 'humerus_L', at: S.clone().lerp(E, 0.5).add(v3(0, 0, -0.1)) }, { name: 'sec_L', parent: 'forearm_L', at: E.clone().lerp(W, 0.5).add(v3(0, 0, -0.1)) }, { name: 'prim_L', parent: 'hand_L', at: W.clone().add(v3(0.05, 0, -0.1)) },
    { name: 'leg_L', parent: 'body', at: s.hip }, { name: 'tarsus_L', parent: 'leg_L', at: s.ankle }, { name: 'foot_L', parent: 'tarsus_L', at: s.foot },
  ]
  const other = (n?: string) => n?.replace('_L', '_R')
  const bones: Bone[] = [
    { name: 'root', at: v3() }, { name: 'body', parent: 'root', at: s.middle }, { name: 'head', parent: 'body', at: s.neck }, { name: 'tail', parent: 'body', at: s.tail.at },
    ...left, ...left.map(b => ({ name: other(b.name)!, parent: other(b.parent), at: b.at.clone().multiply(v3(-1, 1, 1)) })),
  ]
  const known = Object.fromEntries(bones.map(b => [b.name, b]))
  const both = (pose: Pose) => {
    for (const [name, { turn: q, move: m }] of Object.entries(pose)) if (name.endsWith('_L')) {
      const r = q?.clone()
      pose[other(name)!] = { turn: r && (r.set(r.x, -r.y, -r.z, r.w)), move: m && v3(-m.x, m.y, m.z) }
    }
    return pose
  }
  /** Wing laid against the body. Ways and places (from the middle of the body) are in its frame; the feathers are drawn together by the bones at their ends. */
  const fold = (pose: Pose, out: Vector3, arm: Vector3, fore: Vector3, hand: Vector3, ends: Record<'tert' | 'sec' | 'prim', { at: Vector3; way: Vector3 }>) => {
    const turned = (way: Vector3) => way.clone().transformDirection(placed(known, pose, 'body')), side = turned(out)
    lay(known, pose, 'humerus_L', E.clone().sub(S), UP, turned(arm), side)
    lay(known, pose, 'forearm_L', W.clone().sub(E), UP, turned(fore), side)
    lay(known, pose, 'hand_L', H.clone().sub(W), UP, turned(hand), side)
    for (const [key, { at, way }] of Object.entries(ends)) {
      const name = key + '_L', bone = known[name], parent = known[bone.parent!]
      lay(known, pose, name, v3(1), UP, turned(way), side)
      pose[name].move = at.clone().applyMatrix4(placed(known, pose, 'body')).applyMatrix4(placed(known, pose, parent.name).invert()).sub(bone.at).add(parent.at)
    }
    return pose
  }
  const tucked: Pose = { leg_L: { turn: turn(82), move: v3(0, 0.012, 0) }, tarsus_L: { turn: turn(34) }, foot_L: { turn: turn(50) } }
  /** One beat: level and falling at 0, lowest at 0.25, highest at 0.75; the wrist folds on the way up. */
  const beat = (seconds: number, frames: number, high: number, low: number): Clip => ({
    name: 'flap', seconds, frames, pose: p => {
      const h = -wave(p), up = Math.max(0, wave(p, 0.48)), push = Math.cos(TAU * p), angle = mix(-low, high, (h + 1) / 2)
      return both({
        ...tucked, body: { move: v3(0, -0.018 * push, 0), turn: turn(1.5 * wave(p, 0.1)) }, head: { turn: turn(-1.5 * wave(p, 0.1)) }, tail: { turn: turn(3 * push) },
        humerus_L: { turn: turn(0, 0, angle).multiply(turn(-7 * push, 14 * up)) }, forearm_L: { turn: turn(0, -26 * up, 9 * h - 8 * push) }, hand_L: { turn: turn(-8 * push, 34 * up, -16 * push - 10 * up) },
        prim_L: { move: v3(0.03 * up, 0.012 * push, 0) },
      })
    },
  })
  const glide = (seconds: number, frames: number, raise: number): Clip => ({
    name: 'glide', seconds, frames, pose: p => {
      const pose = both({ ...tucked, humerus_L: { turn: turn(0, 0, raise + 1.2 * wave(p, 0.1)) }, forearm_L: { turn: turn(0, 0, -raise * 0.5) }, hand_L: { turn: turn(0, 4 + 3 * wave(p, 0.2), 1 + 2 * wave(p, 0.25, 2)) }, prim_L: { move: v3(0, 0.004 * wave(p, 0.3, 2), 0) } })
      return { ...pose, body: { move: v3(0, 0.008 * wave(p)), turn: turn(0, 0, 3 * wave(p, 0.1)) }, head: { turn: turn(4, 7 * wave(p, 0.3), -2 * wave(p, 0.1)) }, tail: { turn: turn(0, 0, 6 * wave(p, 0.25)) } }
    },
  })
  return {
    mesh, bones, known, both, fold, beat, glide,
    write: async (path: string, clips: Clip[], empties: { name: string; parent: string; at: Vector3 }[] = []) => { await writeGlb(path, { name: s.name, meshes: [{ name: s.name + '_mesh', mesh }], bones, clips, palette: s.palette, empties }) },
  }
}
export { curve, shade, to }
