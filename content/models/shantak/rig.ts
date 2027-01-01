// Skeleton and the two clips. Bones rest unturned, so a turn is always about the axes of the world;
// only the helper bones of the skins have axes of their own, to be narrowed when the wing folds.
import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Bone, Clip, Pose } from './glb.ts'
import { ANKLE, HIP, HOCK, TOES } from './legs.ts'
import { mix, smooth, world } from './sheet.ts'
import { ELBOW, fingerJoints, FOLDS, SHOULDER, WEBS, WRIST, type Hanger } from './wings.ts'

/** Axes of a skin from its borders: x from one to the other, z along them, y through it; and how far it reaches along x and z. */
function span([p, q]: { at: Vector3; way: Vector3 }[]) {
  const x = q.at.clone().sub(p.at), wide = x.length(), z = p.way.clone().add(q.way)
  x.normalize(); z.addScaledVector(x, -z.dot(x))
  const long = z.length(), y = z.normalize().clone().cross(x)
  return { at: p.at.clone().lerp(q.at, 0.5), turn: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z)), wide, long }
}
const px = (p: number[]) => world(p[0], p[1], p[2])
export const bones: Bone[] = [
  { name: 'root', at: new Vector3() }, { name: 'body', parent: 'root', at: world(455, 272) }, { name: 'chest', parent: 'body', at: world(392, 245) },
  { name: 'neck1', parent: 'chest', at: world(318, 192) }, { name: 'neck2', parent: 'neck1', at: world(314, 152) }, { name: 'neck3', parent: 'neck2', at: world(309, 118) },
  { name: 'neck4', parent: 'neck3', at: world(293, 84) }, { name: 'neck5', parent: 'neck4', at: world(270, 64) }, { name: 'head', parent: 'neck5', at: world(248, 55) },
  { name: 'jaw', parent: 'head', at: world(230, 72) },
  { name: 'tail1', parent: 'body', at: world(535, 295) }, { name: 'tail2', parent: 'tail1', at: world(592, 318) }, { name: 'tail3', parent: 'tail2', at: world(647, 345) }, { name: 'tail4', parent: 'tail3', at: world(697, 372) },
]
const left: Bone[] = [
  { name: 'ear_L', parent: 'head', at: world(236, 40, 14) },
  { name: 'thigh_L', parent: 'body', at: px(HIP) }, { name: 'shank_L', parent: 'thigh_L', at: px(HOCK) }, { name: 'foot_L', parent: 'shank_L', at: px(ANKLE) },
  ...TOES.flatMap(({ name, points }) => [{ name: name + 'a_L', parent: 'foot_L', at: px(points[0]) }, { name: name + 'b_L', parent: name + 'a_L', at: px(points[2]) }]),
  { name: 'humerus_L', parent: 'chest', at: SHOULDER }, { name: 'elbow_L', parent: 'humerus_L', at: ELBOW }, { name: 'forearm_L', parent: 'humerus_L', at: ELBOW },
  { name: 'hand_L', parent: 'forearm_L', at: WRIST }, 
  ...[...WEBS, ...FOLDS].map(({ name, parent, ends }) => { const { at, turn: rest } = span(ends); return { name, parent, at, rest } }),
  ...[1, 2, 3, 4].flatMap(i => ['a', 'b', 'c'].map((part, k) => ({ name: `finger${i}${part}_L`, parent: k ? `finger${i}${'ab'[k - 1]}_L` : 'hand_L', at: fingerJoints(i - 1)[k] }))),
]
const mirrored = (q: Quaternion) => new Quaternion(q.x, -q.y, -q.z, q.w)
const rightName = (n?: string) => n?.replace('_L', '_R')
bones.push(...left, ...left.map(b => ({ name: rightName(b.name)!, parent: rightName(b.parent), at: b.at.clone().multiply(new Vector3(-1, 1, 1)), rest: b.rest && mirrored(b.rest) })))
const rest = Object.fromEntries(bones.map(b => [b.name, b]))

const deg = Math.PI / 180
const turn = (x: number, y = 0, z = 0) => new Quaternion().setFromAxisAngle(new Vector3(x, y, z).normalize(), Math.hypot(x, y, z) * deg)

/** Copies a pose of the left limbs to the right ones. */
function both(pose: Pose): Pose {
  for (const name of Object.keys(pose)) if (name.endsWith('_L')) {
    const { turn: q, move: m, scale } = pose[name]
    pose[rightName(name)!] = { turn: q && mirrored(q), move: m && new Vector3(-m.x, m.y, m.z), scale }
  }
  return pose
}

/** Where a bone stands in a pose, and the pose that makes it stand somewhere. */
function placed(pose: Pose, name?: string): Matrix4 {
  if (!name) return new Matrix4()
  const bone = rest[name], own = pose[name], at = bone.at.clone().sub(bone.parent ? rest[bone.parent].at : new Vector3()).add(own?.move ?? new Vector3())
  return placed(pose, bone.parent).multiply(new Matrix4().compose(at, (own?.turn ?? new Quaternion()).clone().multiply(bone.rest ?? new Quaternion()), own?.scale ?? new Vector3(1, 1, 1)))
}
function stand(pose: Pose, name: string, at: Vector3, own: Quaternion, scale: Vector3) {
  const bone = rest[name], move = new Vector3(), q = new Quaternion(), size = new Vector3()
  placed(pose, bone.parent).invert().multiply(new Matrix4().compose(at, own, scale)).decompose(move, q, size)
  pose[name] = { turn: q.multiply((bone.rest ?? new Quaternion()).clone().invert()), move: move.sub(bone.at.clone().sub(rest[bone.parent!].at)), scale: size }
}
const carried = (pose: Pose, bone: string, p: Vector3) => p.clone().sub(rest[bone].at).applyMatrix4(placed(pose, bone))
const turnOf = (pose: Pose, bone: string) => { const q = new Quaternion(); placed(pose, bone).decompose(new Vector3(), q, new Vector3()); return q }

/** Lays a bone from one place to another, as long as it takes; `out` is where the upper face of the wing looks. */
function lay(pose: Pose, name: string, restNext: Vector3, from: Vector3, to: Vector3, out: Vector3, share = 1) {
  const basis = (d: Vector3, n: Vector3) => { const x = d.clone().normalize(), z = x.clone().cross(n).normalize(); return new Matrix4().makeBasis(x, z.clone().cross(x), z) }
  const was = restNext.clone().sub(rest[name].at), is = to.clone().sub(from)
  const own = new Quaternion().setFromRotationMatrix(basis(is, out).multiply(basis(was, new Vector3(0, 1, 0)).invert()))
  if (share < 1) own.copy(turnOf(pose, rest[name].parent!).slerp(own, share))
  stand(pose, name, from, own, new Vector3().setScalar(share < 1 ? 1 : is.length() / was.length()))
}

/** Hangs the helper bone of a skin between its borders, wherever they are now; `sag` is in metres, towards the upper face. */
function hang(pose: Pose, { name, ends }: Hanger, sag: number) {
  const was = span(ends), is = span(ends.map(({ bone, at, way }) => { const p = carried(pose, bone, at); return { at: p, way: carried(pose, bone, at.clone().add(way)).sub(p) } }))
  stand(pose, name, is.at.addScaledVector(new Vector3(0, 1, 0).applyQuaternion(is.turn), sag), is.turn, new Vector3(is.wide / was.wide, Math.min(1, is.wide / was.wide), is.long / was.long))
}

// folded wing, in pixels of the side view: joints of the arm; root, knuckles and tip of each finger, and where its upper face looks
const FOLD = {
  shoulder: [392, 202, 58], elbow: [498, 181, 77], wrist: [342, 194, 91],
  fingers: [
    { joints: [[349, 214, 86], [445, 287, 92], [526, 310, 86], [600, 339, 70]], out: [1, -0.2, 0] },
    { joints: [[355, 208, 94], [482, 289, 110], [548, 318, 101], [612, 348, 80]], out: [1, -0.05, 0] },
    { joints: [[361, 201, 98], [584, 260, 124], [674, 300, 117], [768, 378, 92]], out: [1, 0.2, 0] },
    { joints: [[361, 200, 80], [542, 188, 69], [640, 234, 73], [728, 312, 58]], out: [0.6, 0.8, 0] },
  ],
}
function folded(pose: Pose) {
  const s = px(FOLD.shoulder), e = px(FOLD.elbow), w = px(FOLD.wrist), wing: Pose = {}, out = new Vector3(1, 0.3, 0)
  lay(wing, 'humerus_L', ELBOW, s, e, new Vector3(0.3, 1, 0))
  lay(wing, 'forearm_L', WRIST, e, w, out)
  wing.elbow_L = { turn: new Quaternion().slerp(wing.forearm_L.turn!, 0.5), move: wing.forearm_L.move }
  // the hand goes part of the way from the arm to the fingers, so that no joint is bent sharply
  lay(wing, 'hand_L', fingerJoints(2)[1].clone().lerp(fingerJoints(1)[1], 0.5), w, px([470, 262, 112]), out, 0.68)
  FOLD.fingers.forEach(({ joints, out }, i) => ['a', 'b', 'c'].forEach((part, k) =>
    lay(wing, `finger${i + 1}${part}_L`, fingerJoints(i)[k + 1], px(joints[k]), px(joints[k + 1]), new Vector3().fromArray(out))))
  for (const skin of [...WEBS, ...FOLDS]) hang(wing, skin, 0)
  return Object.assign(pose, wing)
}

const wave = (phase: number, lag = 0, turns = 1) => Math.sin(2 * Math.PI * (phase * turns - lag))

/** Bends hip and hock so that the foot stands `forward` metres from where it was modelled, flat on the ground. */
function step(pose: Pose, side: string, forward: number) {
  const [h, k, a] = [HIP, HOCK, ANKLE].map(px), goal = a.clone().add(new Vector3(0, 0, forward))
  const angle = (from: Vector3, to: Vector3) => Math.atan2(to.z - from.z, to.y - from.y), flat = (p: Vector3, q: Vector3) => Math.hypot(p.y - q.y, p.z - q.z)
  const upper = flat(h, k), lower = flat(k, a), reach = Math.min(flat(h, goal), upper + lower - 1e-3)
  const bend = Math.acos((upper ** 2 + reach ** 2 - lower ** 2) / (2 * upper * reach)), way = Math.sign(Math.sin(angle(h, k) - angle(h, a)))
  const thigh = angle(h, goal) + way * bend, knee = new Vector3(0, h.y + Math.cos(thigh) * upper, h.z + Math.sin(thigh) * upper)
  const first = (thigh - angle(h, k)) / deg, second = (angle(knee, goal) - angle(k, a)) / deg
  pose['thigh' + side] = { turn: turn(first) }; pose['shank' + side] = { turn: turn(second - first) }; pose['foot' + side] = { turn: turn(-second) }
}

function perched(phase: number): Pose {
  const breath = wave(phase), slow = wave(phase, 0.2)
  const pose = folded({
    chest: { turn: turn(-0.5 * breath) },
    neck1: { turn: turn(0.9 * breath, 0.6 * slow) }, neck3: { turn: turn(0.6 * slow, 0.8 * slow) }, neck5: { turn: turn(-0.8 * breath) }, head: { turn: turn(-0.8 * slow, 1.2 * wave(phase, 0.1)) },
    tail1: { turn: turn(0, 0.8 * slow) }, tail2: { turn: turn(0, 1.2 * wave(phase, 0.3)) }, tail3: { turn: turn(0, 1.6 * wave(phase, 0.4)) },
  })
  both(pose)
  step(pose, '_L', 1); step(pose, '_R', -0.05)
  return pose
}

/** One beat: level and falling at 0, lowest at 0.25, level and rising at 0.5, highest at 0.75. */
function fly(phase: number): Pose {
  const beat = -wave(phase), lift = Math.max(0, wave(phase - 0.5 + 0.02)) ** 1.2, fold = smooth(0.2, 0.5, phase) * smooth(0.86, 0.6, phase)
  const push = Math.cos(2 * Math.PI * phase)
  const pose: Pose = {
    root: { move: new Vector3(0, -0.34 * push, 0.06 * wave(phase)) },
    body: { turn: turn(9 + 2.5 * wave(phase, 0.1)) },
    neck1: { turn: turn(1 + 2.5 * push) }, neck2: { turn: turn(1 + 2 * push) }, neck3: { turn: turn(-1) }, neck4: { turn: turn(-2 - push) }, neck5: { turn: turn(-3 - 2 * push) }, head: { turn: turn(-4 - 3 * push) },
    tail1: { turn: turn(-1 + 3 * wave(phase, 0.35)) }, tail2: { turn: turn(-2 + 4 * wave(phase, 0.45)) }, tail3: { turn: turn(-2 + 5 * wave(phase, 0.55)) }, tail4: { turn: turn(-2 + 5 * wave(phase, 0.65)) },
    humerus_L: { turn: turn(0, 16 * fold, 0).premultiply(turn(0, 0, mix(-24, 36, (beat + 1) / 2))).premultiply(turn(-9 + 5 * wave(phase, 0.05))) },
    forearm_L: { turn: turn(0, -30 * fold, 4 * beat - 6 * push) },
    hand_L: { turn: turn(0, 40 * fold, -9 * push - 14 * fold) },
    thigh_L: { turn: turn(16 + 3 * push, 0, -7) }, shank_L: { turn: turn(50 + 4 * wave(phase, 0.2), 0, -4) }, foot_L: { turn: turn(22) },
  }
  pose.elbow_L = { turn: new Quaternion().slerp(pose.forearm_L.turn!, 0.5) }
  for (let i = 0; i < 4; i++) {
    const joints = fingerJoints(i), bend = 7 * push - 5 * lift
    for (const [k, part] of ['a', 'b', 'c'].entries()) {
      const d = joints[k + 1].clone().sub(joints[k]).normalize(), axis = d.cross(new Vector3(0, 1, 0)).normalize()
      const close = k === 0 ? turn(0, [15, 10, 5, 0][i] * fold) : new Quaternion()
      pose[`finger${i + 1}${part}_L`] = { turn: new Quaternion().setFromAxisAngle(axis, bend * [0.6, 1, 1.5][k] * deg).multiply(close) }
    }
  }
  for (const skin of WEBS) hang(pose, skin, 0.65 * Math.cos(2 * Math.PI * (phase - 0.04)) - 0.05)
  for (const skin of FOLDS) hang(pose, skin, 0.16 * push)
  for (const { name } of TOES) { pose[name + 'a_L'] = { turn: turn(name === 'toe4' ? -30 : 30) }; pose[name + 'b_L'] = { turn: turn(name === 'toe4' ? -25 : 35) } }
  return both(pose)
}

export const clips: Clip[] = [{ name: 'fly', seconds: 2.4, frames: 24, pose: fly }, { name: 'perched', seconds: 4, frames: 16, pose: perched }]
export const seat = { parent: 'chest', at: world(376, 168) }
