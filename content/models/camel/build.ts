// node content/models/camel/build.ts [out.glb]   Dromedary of the caravans, 1.8 m at the withers, made from nothing.
import { Matrix4, Vector3 } from 'three'
import { writeGlb, type Palette } from '../_beasts/glb.ts'
import { curve, Mesh, shade, to, v3, type Weights } from '../_beasts/mesh.ts'
import { bump, Rig, turn, wave, type Clip } from '../_beasts/rig.ts'
import { Body, drape, mix, skin, step, type Station } from '../_beasts/shape.ts'

const palette: Palette = {
  hide: [[0.56, 0.37, 0.2], 0.9], hair: [[0.4, 0.24, 0.12], 0.95], hoof: [[0.16, 0.11, 0.07], 0.6], leather: [[0.52, 0.34, 0.16], 0.8],
  cloth: [[0.85, 0.5, 0.16], 0.9], eye: [[0.02, 0.013, 0.01], 0.1],
}
const mesh = new Mesh(), TAU = 2 * Math.PI
const count = (name: string, make: () => void) => { const n = mesh.faces.length; make(); console.log(name.padEnd(9), mesh.faces.length - n) }

// ---- body
const body = new Body()
body.loft([
  [0, 1.4, -0.66, 0.13, 0.2, 0.1], [0, 1.41, -0.57, 0.23, 0.27, 0.175], [0, 1.42, -0.4, 0.31, 0.28, 0.225], [0, 1.42, -0.12, 0.35, 0.35, 0.26], [0, 1.42, 0.14, 0.36, 0.43, 0.28],
  [0, 1.42, 0.38, 0.36, 0.45, 0.235], [0, 1.4, 0.57, 0.27, 0.35, 0.17], [0, 1.36, 0.69, 0.15, 0.2, 0.12],
], 0.08, [['hips'], ['body', 2.6, 0.7], ['chest', 4.6, 0.7]])
body.egg([0, 1.86, -0.13], [0.15, 0.25, 0.3], 0.14) // hump
body.egg([0, 1.99, -0.15], [0.075, 0.13, 0.15], 0.1)
body.loft([
  [0, 1.4, 0.5, 0.22, 0.24, 0.14], [0, 1.27, 0.77, 0.17, 0.175, 0.105], [0, 1.28, 0.99, 0.14, 0.155, 0.088], [0, 1.43, 1.17, 0.12, 0.14, 0.078], [0, 1.66, 1.255, 0.105, 0.125, 0.069],
  [0, 1.88, 1.275, 0.09, 0.105, 0.063], [0, 2.01, 1.3, 0.075, 0.085, 0.06],
], 0.1, [['chest'], ['neck1', 0.8, 0.6], ['neck2', 2.8, 0.8], ['neck3', 4.2, 0.7], ['head', 5.6, 0.35]])
const poll = v3(0, 2.065, 1.275), along = v3(0, -0.13, 0.99).normalize(), brow = v3(0, 0.99, 0.13).normalize()
const onHead = (x: number, up: number, down: number) => poll.clone().add(v3(x)).addScaledVector(brow, up).addScaledVector(along, down)
const st = (up: number, down: number, u: number, d: number, w: number): Station => { const p = onHead(0, up, down); return [0, p.y, p.z, u, d, w] }
body.loft([st(0, -0.02, 0.05, 0.085, 0.062), st(0, 0.09, 0.066, 0.115, 0.08), st(0, 0.2, 0.06, 0.11, 0.072), st(0, 0.3, 0.05, 0.082, 0.053), st(0, 0.39, 0.052, 0.066, 0.047), st(-0.004, 0.465, 0.05, 0.056, 0.05), st(-0.014, 0.505, 0.034, 0.042, 0.042)], 0.03, [['head']])
body.frame = new Matrix4().makeBasis(v3(1), brow, along).setPosition(poll)
body.egg([0.045, -0.055, 0.12], [0.034, 0.06, 0.085], 0.03)
body.egg([0.06, 0.048, 0.135], [0.03, 0.02, 0.048], 0.025) // the heavy brow
body.egg([0.079, 0.018, 0.155], [0.015, 0.017, 0.025], 0.015, [], { cut: true })
body.egg([0.024, -0.026, 0.512], [0.026, 0.032, 0.03], 0.018) // split upper lip
body.egg([0, -0.066, 0.47], [0.032, 0.02, 0.042], 0.02) // hanging lower lip
body.rod([0.062, -0.034, 0.36], [0, -0.054, 0.57], 0.005, 0.009, 0.014, { cut: true })
body.rod([0.046, 0.018, 0.5], [0.022, 0.0, 0.545], 0.006, 0.007, 0.01, { cut: true })
body.frame = new Matrix4()
body.egg([0.125, 1.42, -0.44], [0.105, 0.25, 0.17], 0.08, [-12])
body.egg([0.145, 1.45, 0.42], [0.065, 0.27, 0.11], 0.07, [-16])
body.egg([0.16, 1.2, 0.38], [0.066, 0.16, 0.115], 0.07)
body.egg([0, 0.99, 0.4], [0.075, 0.05, 0.1], 0.05) // pad of the breast
body.loft([
  [0.16, 1.28, 0.4, 0.12, 0.14, 0.075], [0.152, 1.08, 0.39, 0.1, 0.108, 0.068], [0.142, 0.86, 0.415, 0.07, 0.066, 0.054], [0.136, 0.67, 0.44, 0.05, 0.047, 0.045], [0.133, 0.57, 0.445, 0.066, 0.05, 0.062],
  [0.13, 0.48, 0.44, 0.044, 0.044, 0.044], [0.128, 0.34, 0.435, 0.035, 0.038, 0.034], [0.127, 0.23, 0.437, 0.038, 0.04, 0.037], [0.127, 0.17, 0.445, 0.048, 0.048, 0.048], [0.127, 0.1, 0.475, 0.043, 0.048, 0.048], [0.127, 0.045, 0.5, 0.05, 0.055, 0.06],
], 0.05, [['shoulder_L'], ['forearm_L', 1.1, 0.5], ['cannon_L', 4, 0.6], ['hoof_L', 8, 0.6]])
body.loft([
  [0.14, 1.4, -0.42, 0.18, 0.22, 0.095], [0.15, 1.2, -0.4, 0.155, 0.215, 0.09], [0.15, 1.04, -0.43, 0.115, 0.15, 0.074], [0.141, 0.87, -0.535, 0.064, 0.07, 0.048], [0.134, 0.735, -0.63, 0.054, 0.062, 0.044], [0.13, 0.63, -0.652, 0.046, 0.052, 0.041],
  [0.128, 0.5, -0.648, 0.035, 0.04, 0.034], [0.127, 0.32, -0.625, 0.035, 0.038, 0.034], [0.127, 0.18, -0.608, 0.048, 0.048, 0.047], [0.127, 0.1, -0.578, 0.043, 0.048, 0.048], [0.127, 0.045, -0.553, 0.05, 0.055, 0.06],
], 0.05, [['thigh_L'], ['gaskin_L', 1.6, 0.6], ['shank_L', 4.2, 0.6], ['foot_L', 8, 0.6]])
body.rod([0.14, 0.97, -0.55], [0.133, 0.77, -0.692], 0.016, 0.02, 0.03)
count('body', () => skin(mesh, body, {
  lo: [0, 0.01, -0.85], hi: [0.36, 2.3, 1.95], cell: 0.0125, triangles: 3500, soft: 0.022,
  care: (_, y, z) => z > 1.2 && y > 1.9 ? 1.7 : y < 0.7 ? 1.2 : 0.75, cuts: [],
  zone: () => ({ material: 'hide', colour: (p, n) => shade(0.74 + 0.2 * step(-0.5, 0.8, n.y) - 0.18 * step(1.95, 2.1, p.y) * step(0.4, 0, p.z), 0.02) }),
}))
const pad: [number, number][] = [[-0.45, -0.95], [-0.92, -0.45], [-1, 0.25], [-0.72, 0.85], [-0.28, 1], [0, 0.72], [0.28, 1], [0.72, 0.85], [1, 0.25], [0.92, -0.45], [0.45, -0.95]]
count('feet', () => mesh.both(() => {
  for (const [z, bone] of [[0.525, 'hoof_L'], [-0.528, 'foot_L']] as const) {
    mesh.hoof(v3(0.127, 0, z), pad.map(([a, b]) => [a * 0.086, b * 0.108]), 0.052, 0.86, 0.012, to(bone), shade(0.72), 'hide')
    for (const x of [-0.043, 0.043]) mesh.hoof(v3(0.127 + x, 0.006, z + 0.092), ([[-1, -1], [-0.7, 1], [0.7, 1], [1, -1]] as [number, number][]).map(([a, b]) => [a * 0.018, b * 0.024]), 0.032, 0.6, 0.016, to(bone), shade(0.9))
  }
}))
count('ears', () => mesh.both(() => {
  const base = onHead(0.052, 0.032, -0.005), dress = (p: Vector3): Weights => { const t = step(0.01, 0.04, p.distanceTo(base)); return { head: 1 - t, ear_L: t } }
  mesh.ear(base, base.clone().add(v3(0.06, 0.1, -0.05)), v3(0.7, 0, 0.7), 0.062, dress, shade(0.45), shade(0.8), { rows: 3, broad: 0.6 })
}))
count('eyes', () => mesh.both(() => mesh.eye(onHead(0.063, 0.019, 0.155), v3(1, 0.05, 0.35), 0.022, 'head')))
const DOCK = [v3(0, 1.6, -0.62), v3(0, 1.52, -0.74), v3(0, 1.3, -0.78), v3(0, 1.08, -0.77), v3(0, 0.88, -0.75)]
const tail = (p: Vector3): Weights => { const a = step(1.5, 1.32, p.y), b = step(1.2, 1.04, p.y); return { tail1: 1 - a, tail2: a - b, tail3: b } }
count('tail', () => {
  const path = curve(DOCK, 9)
  mesh.tube('hide', path.slice(0, 6), t => { const r = mix(0.04, 0.02, t ** 0.5); return [r, r] }, 6, tail, { colour: () => shade(0.75) })
  mesh.tube('hair', path.slice(5), t => { const r = 0.02 + 0.022 * Math.sin(Math.PI * t); return [r, r] }, 6, tail, { end: true, colour: () => shade(0.8) })
})

// ---- pack saddle: striped rug, wooden trees before and behind the hump, baskets, ropes, saffron tassels
const dress = (p: Vector3) => body.weights(p, 0.04)
/** The load keeps to the trunk and does not follow the legs. */
const laden = (p: Vector3): Weights => { const t = step(-0.42, 0, p.z), f = step(0.05, 0.35, p.z); return { hips: 0.6 * (1 - t), body: 1 - 0.6 * (1 - t) - 0.7 * f, chest: 0.7 * f } }
const onBack = (z: number, a: number, off = 0) => body.cast(v3(0, 1.42, z), v3(Math.sin(a), Math.cos(a), 0), off, 1)
const RED = v3(0.3, 0.05, 0.12), DARK = v3(0.09, 0.05, 0.2), OCHRE = v3(0.62, 0.55, 0.45), SAFFRON = v3(1, 0.85, 0.35)
const rug = (front: number, back: number, low: number, rows: number, columns: number, thick: number, colour: (u: number, v: number) => Vector3) => {
  const { points, out } = drape(body, rows, columns, (u, v) => { const a = 1 - 2 * v; return onBack(mix(back, front, u), low * Math.sign(a) * Math.abs(a) ** 1.5, 0.006) }, 0.004)
  mesh.cloth('cloth', points, out, thick, laden, colour, 0.02)
  return points
}
const bands = [DARK, RED, OCHRE, RED, DARK, RED, RED, DARK, RED, OCHRE, RED, DARK]
let hem: Vector3[][] = []
count('rug', () => { hem = rug(0.4, -0.48, 1.62, 12, 12, 0.03, u => bands[Math.floor(u * 12)]) })
count('saddle', () => {
  const beam = (a: Vector3, b: Vector3, r: number, c = shade(0.55)) => mesh.tube('leather', [a, b], () => [r, r], 5, laden, { start: true, end: true, colour: () => c })
  for (const z of [0.28, -0.44]) {
    for (const x of [1, -1]) beam(onBack(z, 0.8 * x, 0.045), v3(-0.075 * x, z > 0 ? 2.07 : 2.03, z + 0.02 * x), 0.024)
    mesh.turned('leather', v3(0, z > 0 ? 1.95 : 1.91, z), v3(0, 1, 0), [[0.032, 0], [0.034, 0.12], [0.04, 0.2], [0.022, 0.225], [0.002, 0.23]], 7, laden, shade(0.65))
  }
  for (const x of [1, -1]) for (const a of [0.78, 1.15]) { const p = [0.36, 0, -0.52].map(z => onBack(z, a * x, 0.05)); mesh.tube('leather', p, () => [0.02, 0.02], 5, laden, { start: true, end: true, colour: () => shade(0.55) }) }
})
count('baskets', () => mesh.both(() => {
  for (const [z, long] of [[0.17, 0.165], [-0.24, 0.185]] as const) {
    const c = onBack(z, 1.5, 0.13), w = laden(c), rows = [[0.8, 0], [0.98, 0.04], [1.03, 0.16], [0.97, 0.28], [1.03, 0.295], [1.03, 0.33], [0.86, 0.33], [0.8, 0.27]] as const
    const ring = rows.map(([k, h]) => Array.from({ length: 10 }, (_, j) => {
      const a = j / 10 * TAU, x = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6, y = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6
      return mesh.add(v3(c.x + x * 0.1 * k + (h - 0.15) * 0.05, c.y - 0.2 + h, c.z + y * long * k), w, shade(h > 0.28 ? 0.8 : 1))
    }))
    mesh.weave('leather', ring, true)
    for (let j = 1; j < 9; j++) { mesh.face('leather', ring[0][0], ring[0][j + 1], ring[0][j]) }
    // a bale fills it
    const top = ring[7].map(i => mesh.add(mesh.vertices[i].p.clone(), w, RED)), peak = mesh.add(v3(c.x, c.y + 0.13, c.z), w, RED)
    for (let j = 0; j < 10; j++) mesh.face('cloth', top[j], top[(j + 1) % 10], peak)
    for (const dz of [-0.1, 0.1]) {
      const rope = [onBack(z + dz, 0.8, 0.075), v3(c.x + 0.085, c.y + 0.16, z + dz), v3(c.x + 0.118, c.y, z + dz), v3(c.x + 0.07, c.y - 0.205, z + dz)]
      mesh.tube('leather', rope, () => [0.011, 0.011], 4, () => w, { colour: () => shade(0.62), side: v3(0, 0, 1) })
    }
  }
}))

const strap = (place: (a: number) => Vector3, from: number, end: number, n: number, width: number, thick = 0.01, closed = false, c = shade(0.6)) => {
  const p = Array.from({ length: closed ? n : n + 1 }, (_, i) => place(mix(from, end, i / n)))
  mesh.strap('leather', p, p.map(q => body.normal(q, 0.03)), width, thick, dress, { closed, colour: () => c })
  return p
}
const under = (up: number, down: number) => body.cast(onHead(0, up, down), brow.clone().negate(), 0.006, 0.25)
count('straps', () => {
  strap(a => onBack(0.2, a), 1.55, TAU - 1.55, 10, 0.055)
  strap(a => onBack(-0.36, a), 1.55, TAU - 1.55, 10, 0.05)
  const breast = strap(a => body.cast(v3(0, 1.3, 0.36), v3(Math.sin(a), 0, Math.cos(a) * 1.2), 0, 0.9), -1.55, 1.55, 14, 0.06)
  breast.forEach((p, i) => { if (i > 1 && i < 13 && i % 2 === 0) mesh.tassel('cloth', p.clone().addScaledVector(body.normal(p, 0.03), 0.025), 0.15, dress, SAFFRON) })
  // halter of rope
  const about = (down: number, up: number, tilt = 0) => (a: number) => body.cast(onHead(0, up, down), v3(Math.sin(a)).addScaledVector(brow, Math.cos(a)).addScaledVector(along, tilt * Math.cos(a)), 0, 0.25)
  strap(about(0.33, -0.01), 0, -TAU, 10, 0.02, 0.009, true)
  strap(about(0.03, -0.02, 0.2), 0, -TAU, 10, 0.02, 0.009, true)
  mesh.both(() => { const p = strap(t => body.cast(onHead(0, -0.03, mix(0.33, 0.03, t)), v3(1), 0, 0.25), 0, 1, 4, 0.02, 0.009); mesh.tassel('cloth', p[3].clone().add(v3(0.014, -0.005)), 0.11, dress, SAFFRON) })
})
count('tassels', () => {
  for (const j of [0, 12]) for (const i of [0, 2, 4, 6, 8, 10, 12]) { const p = hem[i][j]; mesh.tassel('cloth', p.clone().addScaledVector(body.normal(p, 0.05), 0.02), 0.13, laden, SAFFRON) }
})
const chin = under(-0.01, 0.33)

// ---- skeleton and clips
const rig = new Rig([
  { name: 'root', at: v3() }, { name: 'body', parent: 'root', at: v3(0, 1.42, -0.05) }, { name: 'hips', parent: 'body', at: v3(0, 1.48, -0.3) }, { name: 'chest', parent: 'body', at: v3(0, 1.45, 0.2) },
  { name: 'neck1', parent: 'chest', at: v3(0, 1.34, 0.62) }, { name: 'neck2', parent: 'neck1', at: v3(0, 1.38, 1.14) }, { name: 'neck3', parent: 'neck2', at: v3(0, 1.72, 1.265) }, { name: 'head', parent: 'neck3', at: v3(0, 2.0, 1.28) },
  { name: 'ear_L', parent: 'head', at: onHead(0.052, 0.032, -0.005) }, { name: 'ear_R', parent: 'head', at: onHead(-0.052, 0.032, -0.005) },
  { name: 'tail1', parent: 'hips', at: DOCK[0] }, { name: 'tail2', parent: 'tail1', at: v3(0, 1.42, -0.77) }, { name: 'tail3', parent: 'tail2', at: v3(0, 1.12, -0.77) },
], { joints: [[0.155, 1.46, 0.45], [0.152, 1.08, 0.36], [0.132, 0.57, 0.435], [0.127, 0.17, 0.442]], toe: [0.127, 0, 0.62], parent: 'chest' },
{ joints: [[0.13, 1.48, -0.42], [0.15, 1.12, -0.31], [0.132, 0.74, -0.645], [0.127, 0.18, -0.607]], toe: [0.127, 0, -0.43], parent: 'hips' })
const idle = (p: number, more = 1) => ({
  neck1: { turn: turn(1.2 * wave(p, 0.1) * more, 3 * wave(p, 0.12)) }, neck2: { turn: turn(1.2 * wave(p, 0.15) * more, 4 * wave(p, 0.17)) }, neck3: { turn: turn(-1 * wave(p, 0.2), 4 * wave(p, 0.22)) },
  head: { turn: turn(-2 + 1.5 * wave(p, 0.25), 4 * wave(p, 0.27), 2 * wave(p, 0.1, 2)) },
  ear_L: { turn: turn(0, -30 * bump(p, 0.3, 0.36, 0.5)) }, ear_R: { turn: turn(0, 30 * bump(p, 0.7, 0.75, 0.9)) },
})
const stand: Clip = {
  name: 'stand', seconds: 4, frames: 24, pose: p => rig.planted({
    ...idle(p), body: { move: v3(0.012 * wave(p), -0.014 + 0.004 * wave(p, 0, 2), 0), turn: turn(0, 0, 0.4 * wave(p)) },
    tail1: { turn: turn(3, 0, 5 * wave(p, 0.1, 2)) }, tail2: { turn: turn(0, 0, 9 * wave(p, 0.25, 2)) }, tail3: { turn: turn(0, 0, 12 * wave(p, 0.4, 2)) },
  }, {}, { FL: v3(0, 0, 0.04), FR: v3(0, 0, -0.04), HL: v3(0, 0, -0.05), HR: v3(0, 0, 0.06) }),
}
// a camel ambles: both legs of a side move almost together, and the load rolls
const walk = rig.gait('walk', {
  seconds: 1.6, frames: 28, speed: 1.3, duty: [0.6, 0.6], start: { HL: 0, FL: 0.14, HR: 0.5, FR: 0.64 }, lift: [0.11, 0.1], tuck: [50, 36], push: [20, 24], centre: [-0.1, -0.04], narrow: 0.75,
  fold: [[-14, -22, 60, 12], [-16, 24, -28, 14]],
  body: p => ({
    body: { move: v3(0.035 * wave(p, 0.05), -0.07 + 0.016 * wave(p, 0.05, 2), 0), turn: turn(1 * wave(p, 0.3, 2), 0, 2.6 * wave(p, 0.05)) },
    chest: { turn: turn(0, 2 * wave(p, 0.35)) }, hips: { turn: turn(0, 2.4 * wave(p, 0.6), -1.5 * wave(p, 0.1)) },
    neck1: { turn: turn(3 + 4 * wave(p, 0.15, 2), -1.5 * wave(p, 0.35)) }, neck2: { turn: turn(1 + 3 * wave(p, 0.22, 2)) }, neck3: { turn: turn(-1 - 2 * wave(p, 0.22, 2)) }, head: { turn: turn(-3 - 4 * wave(p, 0.2, 2), 0, -2 * wave(p, 0.05)) },
    tail1: { turn: turn(4, 0, 4 * wave(p, 0.2)) }, tail2: { turn: turn(0, 0, 7 * wave(p, 0.32)) }, tail3: { turn: turn(0, 0, 9 * wave(p, 0.45)) },
  }),
})
const fold = { shoulder: turn(20), forearm: turn(-106), cannon: turn(173), hoof: turn(30), thigh: turn(-44), gaskin: turn(68), shank: turn(-113), foot: turn(46) }
const kneel: Clip = {
  name: 'kneel', seconds: 4, frames: 24, pose: p => ({
    ...idle(p, 1.6), body: { move: v3(0, -0.98, 0), turn: turn(-1) }, chest: { turn: turn(-0.5 * wave(p, 0, 2)) },
    ...Object.fromEntries(Object.entries(fold).flatMap(([name, q]) => [[name + '_L', { turn: q }], [name + '_R', { turn: q }]])),
    tail1: { turn: turn(6) }, tail2: { turn: turn(34, 0, 5 * wave(p, 0.2)) }, tail3: { turn: turn(40, 0, 10 * wave(p, 0.35)) },
  }),
}
await writeGlb(process.argv[2] ?? 'build/models/camel.glb', {
  name: 'camel', meshes: [{ name: 'camel_mesh', mesh }], bones: rig.bones, clips: [stand, walk, kneel], palette,
  empties: [{ name: 'seat', parent: 'body', at: v3(0, 2.14, -0.12) }, { name: 'lead', parent: 'head', at: chin }],
})
console.log('total', mesh.faces.length)
