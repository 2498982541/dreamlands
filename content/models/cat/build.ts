// node content/models/cat/build.ts [out.glb]   A cat of Ulthar in three coats that share one skeleton, 0.25 m at the shoulder, made from nothing.
import type { Vector3 } from 'three'
import { writeGlb, type Palette } from '../_beasts/glb.ts'
import { curve, Mesh, shade, v3, type Weights } from '../_beasts/mesh.ts'
import { bump, lay, placed, Rig, turn, wave, type Clip, type Pose } from '../_beasts/rig.ts'
import { Body, mix, skin, step } from '../_beasts/shape.ts'

const palette: Palette = { hide: [[0.86, 0.82, 0.76], 0.9], eye: [[0.75, 0.75, 0.6], 0.08], beak: [[0.55, 0.3, 0.27], 0.6] }
const mesh = new Mesh()
const count = (name: string, make: () => void) => { const n = mesh.faces.length; make(); console.log(name.padEnd(9), mesh.faces.length - n) }

const body = new Body()
body.loft([
  [0, 0.198, -0.172, 0.02, 0.028, 0.018], [0, 0.196, -0.14, 0.042, 0.046, 0.032], [0, 0.192, -0.075, 0.054, 0.048, 0.038], [0, 0.19, 0.005, 0.05, 0.053, 0.04], [0, 0.19, 0.075, 0.052, 0.061, 0.041],
  [0, 0.194, 0.13, 0.053, 0.056, 0.036], [0, 0.205, 0.168, 0.036, 0.04, 0.026],
], 0.012, [['hips'], ['body', 1.7, 0.6], ['chest', 3.7, 0.7]])
body.loft([[0, 0.205, 0.13, 0.04, 0.044, 0.032], [0, 0.24, 0.175, 0.032, 0.035, 0.029], [0, 0.272, 0.2, 0.026, 0.03, 0.026]], 0.02, [['chest'], ['neck', 0.6, 0.5], ['head', 1.8, 0.35]])
body.egg([0, 0.292, 0.212], [0.036, 0.034, 0.038], 0.012, [], { weights: () => ({ head: 1 }) }) // skull
body.egg([0.019, 0.276, 0.228], [0.02, 0.02, 0.022], 0.012) // cheeks
body.egg([0, 0.279, 0.252], [0.0165, 0.0135, 0.0165], 0.012) // muzzle
body.rod([0, 0.301, 0.24], [0, 0.288, 0.262], 0.0085, 0.0055, 0.01) // bridge of the nose
body.egg([0, 0.268, 0.25], [0.01, 0.008, 0.012], 0.006) // chin
body.egg([0.0165, 0.2965, 0.247], [0.0085, 0.0075, 0.007], 0.006, [], { cut: true })
body.egg([0.029, 0.196, 0.108], [0.016, 0.043, 0.028], 0.022, [-18]) // shoulder blade
body.egg([0.031, 0.172, -0.112], [0.022, 0.052, 0.042], 0.02, [-15], { weights: () => ({ thigh_L: 1 }) }) // haunch
body.loft([[0.03, 0.18, 0.105, 0.024, 0.027, 0.016], [0.032, 0.145, 0.093, 0.017, 0.02, 0.014], [0.03, 0.095, 0.1, 0.0115, 0.0115, 0.0108], [0.028, 0.045, 0.105, 0.0098, 0.0098, 0.0098], [0.028, 0.022, 0.111, 0.011, 0.01, 0.0122], [0.028, 0.0115, 0.126, 0.011, 0.0115, 0.0135]],
  0.016, [['shoulder_L'], ['forearm_L', 1, 0.5], ['cannon_L', 3, 0.5], ['hoof_L', 4, 0.4]])
body.loft([[0.03, 0.18, -0.12, 0.04, 0.038, 0.02], [0.035, 0.135, -0.1, 0.029, 0.031, 0.018], [0.031, 0.098, -0.133, 0.0145, 0.016, 0.0125], [0.028, 0.068, -0.162, 0.0105, 0.0115, 0.0098], [0.028, 0.04, -0.155, 0.009, 0.01, 0.0095], [0.028, 0.021, -0.143, 0.0108, 0.01, 0.012], [0.028, 0.0115, -0.127, 0.011, 0.0115, 0.0135]],
  0.016, [['thigh_L'], ['gaskin_L', 1, 0.5], ['shank_L', 3, 0.5], ['foot_L', 5, 0.4]])

// coats: painted per vertex, the same places for all
const back = (p: Vector3) => step(0.17, 0.235, p.y) * step(0.24, 0.17, p.z), paws = (p: Vector3) => step(0.035, 0.02, p.y), muzzle = (p: Vector3) => step(0.25, 0.262, p.z) * step(0.292, 0.28, p.y), bib = (p: Vector3) => step(0.155, 0.185, p.z) * step(0.262, 0.24, p.y)
const coats: Record<string, { fur: (p: Vector3) => Vector3; ear: Vector3; iris: Vector3; nose: Vector3 }> = {
  'cat-black': { fur: p => shade(mix(0.034, 0.022, back(p)), 0.08), ear: shade(0.09, 0.15), iris: v3(0.95, 0.62, 0.06), nose: shade(0.06) },
  'cat-grey': { fur: p => { const s = 0.5 + 0.5 * Math.sin(p.z * 190 + p.y * 40), v = mix(mix(0.25, 0.12, back(p)) * mix(1, 0.72, s * step(0.05, 0.12, p.y)), 0.62, Math.max(paws(p), muzzle(p), bib(p) * 0.8)); return v3(v, v * 1.02, v * 1.12) }, ear: v3(0.42, 0.3, 0.28), iris: v3(0.42, 0.8, 0.2), nose: shade(0.5) },
  'cat-white': { fur: p => shade(mix(0.98, 0.9, back(p)), 0.01), ear: v3(0.85, 0.55, 0.5), iris: v3(0.12, 0.5, 1), nose: shade(1) },
}
const INNER = v3(-1, 0, 0), OUTER = v3(3, 0, 0), IRIS = v3(4, 0, 0), PUPIL = v3(5, 0, 0), NOSE = v3(6, 0, 0)
count('body', () => skin(mesh, body, {
  lo: [0, -0.004, -0.2], hi: [0.066, 0.34, 0.285], cell: 0.0034, triangles: 1480, soft: 0.0045, cuts: [],
  care: (_, y, z) => z > 0.2 && y > 0.255 ? 2.2 : y < 0.05 ? 0.5 : 0.8, zone: () => ({ material: 'hide', colour: () => shade(1) }),
}))
const headOnly = (): Weights => ({ head: 1 })
count('head', () => mesh.both(() => {
  const base = v3(0.0215, 0.31, 0.2), tip = v3(0.031, 0.354, 0.196), dress = (p: Vector3): Weights => { const t = step(0.004, 0.018, p.distanceTo(base)); return { head: 1 - t, ear_L: t } }
  mesh.ear(base, tip, v3(0.45, 0, 1), 0.035, dress, INNER, OUTER, { rows: 3, broad: 0.08, deep: 0.42 })
  const at = v3(0.0148, 0.2965, 0.2385), way = v3(0.32, 0.08, 1).normalize()
  mesh.eye(at, way, 0.0088, 'head', IRIS, 7)
  const side = v3(0, 1, 0).cross(way).normalize(), up = way.clone().cross(side), slit = [[0, 0.0062], [-0.0019, 0], [0, -0.0062], [0.0019, 0]].map(([a, b]) => mesh.add(at.clone().addScaledVector(way, 0.0092 - Math.abs(b) * 0.28).addScaledVector(side, a).addScaledVector(up, b), headOnly(), PUPIL, way))
  mesh.face('eye', slit[0], slit[1], slit[2]); mesh.face('eye', slit[0], slit[2], slit[3])
}))
count('nose', () => { const p = [[0.0052, 0.2895, 0.2672], [-0.0052, 0.2895, 0.2672], [0, 0.283, 0.2708]].map(([x, y, z]) => mesh.add(v3(x, y, z), headOnly(), NOSE, v3(x * 40, 0.3, 1).normalize())); mesh.face('beak', p[0], p[1], p[2]) })
const TAIL = [v3(0, 0.222, -0.15), v3(0, 0.205, -0.195), v3(0, 0.158, -0.235), v3(0, 0.113, -0.272), v3(0, 0.092, -0.322), v3(0, 0.105, -0.375)]
const joints = [0.1, 0.32, 0.54, 0.76].map(t => curve(TAIL, 50)[Math.round(t * 50)])
count('tail', () => {
  const path = curve(TAIL, 11)
  mesh.tube('hide', path, t => { const r = mix(0.013, 0.0098, t) * (t > 0.97 ? 0.5 : 1); return [r, r] }, 6, p => {
    const t = path.reduce((best, q, i) => q.distanceTo(p) < path[best].distanceTo(p) ? i : best, 0) / 11, w: Weights = {}
    const s = Math.max(0, Math.min(3.999, (t - 0.1) / 0.22 + 0.25)), k = Math.floor(s), f = step(0, 1, s - k)
    w[k ? `tail${k}` : 'hips'] = 1 - f; w[`tail${k + 1}`] = (w[`tail${k + 1}`] ?? 0) + f
    return w
  }, { end: true })
})

const rig = new Rig([
  { name: 'root', at: v3() }, { name: 'body', parent: 'root', at: v3(0, 0.2, -0.02) }, { name: 'hips', parent: 'body', at: v3(0, 0.205, -0.08) }, { name: 'chest', parent: 'body', at: v3(0, 0.205, 0.065) },
  { name: 'neck', parent: 'chest', at: v3(0, 0.225, 0.145) }, { name: 'head', parent: 'neck', at: v3(0, 0.27, 0.195) },
  { name: 'ear_L', parent: 'head', at: v3(0.0215, 0.314, 0.2) }, { name: 'ear_R', parent: 'head', at: v3(-0.0215, 0.314, 0.2) },
  ...joints.map((at, i) => ({ name: `tail${i + 1}`, parent: i ? `tail${i}` : 'hips', at })),
], { joints: [[0.028, 0.218, 0.12], [0.032, 0.148, 0.086], [0.028, 0.045, 0.105], [0.028, 0.019, 0.114]], toe: [0.028, 0, 0.138], parent: 'chest' },
{ joints: [[0.028, 0.202, -0.122], [0.036, 0.135, -0.078], [0.028, 0.068, -0.164], [0.028, 0.019, -0.143]], toe: [0.028, 0, -0.115], parent: 'hips' })

const ears = (p: number): Pose => ({ ear_L: { turn: turn(0, 24 * bump(p, 0.15, 0.2, 0.4), 0) }, ear_R: { turn: turn(0, 34 * bump(p, 0.55, 0.6, 0.75), 0) } })
const UP = v3(0, 1, 0), end = TAIL.at(-1)!
/** Upright on its haunches, tail laid round to the paws; `tip` swings its end in degrees. */
function seated(more: Pose, tip: number): Pose {
  const pose: Pose = { body: { move: v3(0, -0.075, -0.012), turn: turn(-52) }, hips: { turn: turn(12) }, chest: { turn: turn(17) }, neck: { turn: turn(18) }, head: { turn: turn(23) }, ...more }
  const back = { angles: [-30, 62, -34, 20], firm: [1, 1, 2, 0.3] }, front = { angles: [40, 0, 0, 0] }
  rig.planted(pose, { FL: front, FR: front, HL: back, HR: back }, { FL: v3(-0.006, 0, -0.062), FR: v3(0.006, 0, -0.07), HL: v3(0.014, 0, 0.085), HR: v3(-0.014, 0, 0.085) })
  // each piece of the tail sinks to the ground and stays there; only its tip is lifted
  const f = tip / 180 * Math.PI
  ;[v3(0.6, 0, -0.8), v3(1, 0, 0.1), v3(0.4, 0, 1), v3(-0.35 + Math.sin(f), 0, 0.9)].forEach((way, i) => {
    const name = `tail${i + 1}`, bone = (joints[i + 1] ?? end).clone().sub(joints[i]), high = placed(rig.at, pose, name).elements[13], goal = 0.0115 + (i === 3 ? Math.abs(f) * 0.05 : 0)
    const y = Math.max(-0.8, Math.min(0.8, (goal - high) / bone.length()))
    lay(rig.at, pose, name, bone, UP, way.normalize().multiplyScalar(Math.sqrt(1 - y * y)).setY(y), UP)
  })
  return pose
}
const sit: Clip = { name: 'sit', seconds: 4, frames: 24, pose: p => seated({ ...ears(p), neck: { turn: turn(18 + 1 * wave(p, 0, 2)) }, head: { turn: turn(23, 3 * wave(p, 0.2), 2 * wave(p, 0.3)) } }, 26 * wave(p, 0.1, 2) * bump(p, 0.1, 0.5, 0.95)) }
const watch: Clip = {
  name: 'watch', seconds: 4, frames: 32, pose: p => {
    // something crosses from its left to its right: the head goes with it, stops, and comes back slowly
    const a = 48 * (bump(p, 0.62, 0.95, 1.3) - bump(p, 0.12, 0.36, 0.78)), up = 7 * bump(p, 0.1, 0.4, 0.8)
    return seated({ neck: { turn: turn(17 - up * 0.5, a * 0.4) }, head: { turn: turn(22 - up, a * 0.6, -a * 0.12) }, ear_L: { turn: turn(-4, 10 + 10 * bump(p, 0.1, 0.2, 0.5)) }, ear_R: { turn: turn(-4, -10 - 10 * bump(p, 0.6, 0.7, 0.9)) } }, 16 * wave(p, 0.2, 2))
  },
}
const walk = rig.gait('walk', {
  seconds: 0.9, frames: 24, speed: 0.44, duty: [0.62, 0.62], start: { HL: 0, FL: 0.2, HR: 0.5, FR: 0.7 }, lift: [0.024, 0.02], tuck: [60, 45], push: [30, 36], centre: [-0.018, -0.005], narrow: 0.45,
  fold: [[-10, -24, 50, 14], [-14, 26, -30, 18]],
  body: p => ({
    body: { move: v3(0.003 * wave(p, 0.12), -0.021 + 0.0025 * wave(p, 0.1, 2), 0), turn: turn(0.8 * wave(p, 0.3, 2), 0, 2 * wave(p, 0.12)) }, chest: { turn: turn(2, 4 * wave(p, 0.4), 1.5 * wave(p, 0.2)) }, hips: { turn: turn(0, 5 * wave(p, 0.65), -3 * wave(p, 0.2)) },
    neck: { turn: turn(10 + 2 * wave(p, 0.2, 2), -3 * wave(p, 0.4)) }, head: { turn: turn(-9 - 2 * wave(p, 0.25, 2), -1 * wave(p, 0.4)) },
    tail1: { turn: turn(12, 5 * wave(p, 0.2)) }, tail2: { turn: turn(8, 8 * wave(p, 0.32)) }, tail3: { turn: turn(16, 10 * wave(p, 0.45)) }, tail4: { turn: turn(18, 12 * wave(p, 0.58)) },
  }),
})
const leap: Clip = {
  name: 'leap', seconds: 0.8, frames: 24, pose: p => {
    // gathered at 0, thrown out at 0.3, floating long, gathering again
    const s = bump(p, 0.02, 0.36, 0.98), air = Math.sin(Math.PI * step(0.05, 0.95, p)), legs = (a: number[], b: number[]) => a.map((x, i) => mix(x, b[i], s))
    const pose: Pose = {
      body: { move: v3(0, -0.045 + 0.19 * air + 0.045 * bump(p, 0.04, 0.2, 0.45), -0.03 + 0.05 * s), turn: turn(-24 * bump(p, 0, 0.2, 0.55) + 18 * bump(p, 0.5, 0.8, 1)) }, chest: { turn: turn(mix(14, -7, s)) }, hips: { turn: turn(mix(-26, 9, s)) },
      neck: { turn: turn(mix(6, 14, s)) }, head: { turn: turn(mix(-4, -18, s)) }, ear_L: { turn: turn(-14 * s) }, ear_R: { turn: turn(-14 * s) },
      tail1: { turn: turn(mix(30, 34, s)) }, tail2: { turn: turn(mix(24, 22, s)) }, tail3: { turn: turn(8 + 10 * wave(p, 0.4)) }, tail4: { turn: turn(8 + 14 * wave(p, 0.5)) },
    }
    const fore = legs([32, -48, 62, 20], [-62, -14, 4, 30]), hind = legs([-42, 58, -40, 6], [58, -34, 44, 52])
    for (const [side, k] of [['_L', 1], ['_R', -1]] as const) {
      ['shoulder', 'forearm', 'cannon', 'hoof'].forEach((n, i) => { pose[n + side] = { turn: turn(fore[i] + (i ? 0 : 5 * k * s)) } });
      ['thigh', 'gaskin', 'shank', 'foot'].forEach((n, i) => { pose[n + side] = { turn: turn(hind[i] - (i ? 0 : 5 * k * s)) } })
    }
    return pose
  },
}
rig.slip = 0; sit.pose(0)
console.log(`sitting: paws miss their places by at most ${(rig.slip * 1000).toFixed(0)} mm`)
const dressed = Object.entries(coats).map(([name, coat]) => {
  const own = new Mesh()
  own.faces = mesh.faces
  own.vertices = mesh.vertices.map(v => ({ ...v, c: v.c.x < 0 ? coat.ear.clone().multiplyScalar(-v.c.x) : v.c.x === 1 || v.c.x === 3 ? coat.fur(v.p) : v.c.x === 4 ? coat.iris : v.c.x === 5 ? shade(0.01) : coat.nose }))
  return { name, mesh: own }
})
await writeGlb(process.argv[2] ?? 'build/models/cat.glb', { name: 'cat', meshes: dressed, bones: rig.bones, clips: [sit, walk, watch, leap], palette, empties: [] })
console.log('total', mesh.faces.length)
