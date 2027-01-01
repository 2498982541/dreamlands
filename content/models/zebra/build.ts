// node content/models/zebra/build.ts [out.glb]   The mount of the Skai road, 1.45 m at the withers, made from nothing.
import { Matrix4, Vector3 } from 'three'
import { writeGlb, type Palette } from '../_beasts/glb.ts'
import { curve, Mesh, shade, to, v3, type Weights } from '../_beasts/mesh.ts'
import { bump, Rig, turn, wave, type Clip } from '../_beasts/rig.ts'
import { Body, drape, mix, skin, step, type Station } from '../_beasts/shape.ts'

const palette: Palette = {
  hide: [[0.76, 0.7, 0.6], 0.8], hair: [[0.7, 0.64, 0.54], 0.95], hoof: [[0.06, 0.05, 0.045], 0.5], leather: [[0.3, 0.12, 0.05], 0.6],
  cloth: [[0.5, 0.32, 0.12], 0.9], silver: [[0.82, 0.78, 0.68], 0.3, 1], eye: [[0.02, 0.013, 0.01], 0.1],
}
const BLACK = shade(0.045), mesh = new Mesh()
const count = (name: string, make: () => void) => { const n = mesh.faces.length; make(); console.log(name.padEnd(9), mesh.faces.length - n) }

// ---- body
const body = new Body()
body.loft([
  [0, 1.1, -0.755, 0.13, 0.2, 0.1], [0, 1.09, -0.66, 0.225, 0.25, 0.185], [0, 1.08, -0.45, 0.342, 0.27, 0.25], [0, 1.08, -0.2, 0.305, 0.31, 0.27], [0, 1.08, 0.05, 0.29, 0.34, 0.285],
  [0, 1.08, 0.28, 0.325, 0.325, 0.255], [0, 1.08, 0.45, 0.37, 0.28, 0.2], [0, 1.08, 0.61, 0.28, 0.23, 0.165], [0, 1.06, 0.71, 0.14, 0.15, 0.12],
], 0.06, [['hips'], ['body', 2.7, 0.7], ['chest', 4.9, 0.7]])
body.loft([[0, 1.15, 0.5, 0.29, 0.29, 0.15], [0, 1.32, 0.67, 0.21, 0.225, 0.11], [0, 1.5, 0.83, 0.158, 0.165, 0.084], [0, 1.64, 0.95, 0.125, 0.135, 0.072], [0, 1.72, 1.03, 0.085, 0.11, 0.066]], 0.09,
  [['chest'], ['neck1', 0.7, 0.6], ['neck2', 2.1, 0.7], ['head', 3.85, 0.3]])
const poll = v3(0, 1.765, 1.045), along = v3(0, -0.77, 0.64).normalize(), brow = v3(0, 0.64, 0.77).normalize()
const onHead = (x: number, up: number, down: number) => poll.clone().add(v3(x)).addScaledVector(brow, up).addScaledVector(along, down)
const st = (up: number, down: number, u: number, d: number, w: number): Station => { const p = onHead(0, up, down); return [0, p.y, p.z, u, d, w] }
body.loft([st(0, 0, 0.055, 0.1, 0.07), st(0, 0.11, 0.062, 0.14, 0.086), st(0, 0.23, 0.056, 0.135, 0.076), st(0, 0.35, 0.05, 0.092, 0.054), st(0, 0.45, 0.046, 0.068, 0.047), st(0, 0.52, 0.045, 0.054, 0.052), st(-0.004, 0.55, 0.036, 0.042, 0.044)], 0.03, [['head']])
body.frame = new Matrix4().makeBasis(v3(1), brow, along).setPosition(poll)
body.egg([0.05, -0.068, 0.15], [0.036, 0.075, 0.095], 0.03) // jowl
body.egg([0.068, 0.04, 0.155], [0.027, 0.02, 0.042], 0.025) // brow
body.egg([0.083, 0.012, 0.175], [0.014, 0.016, 0.022], 0.015, [], { cut: true })
body.rod([0.07, -0.028, 0.23], [0.05, -0.016, 0.36], 0.012, 0.008, 0.02) // facial crest
body.egg([0.036, 0.01, 0.53], [0.02, 0.026, 0.028], 0.02)
body.egg([0.047, 0.012, 0.552], [0.012, 0.019, 0.014], 0.012, [], { cut: true })
body.rod([0.06, -0.03, 0.46], [0, -0.022, 0.6], 0.004, 0.007, 0.014, { cut: true }) // mouth
body.egg([0, -0.05, 0.515], [0.028, 0.022, 0.035], 0.02)
body.frame = new Matrix4()
body.egg([0.135, 1.09, -0.5], [0.125, 0.27, 0.19], 0.08, [-14]) // haunch
body.egg([0.095, 1.02, -0.68], [0.08, 0.2, 0.1], 0.1, [6])
body.egg([0.137, 1.15, 0.5], [0.062, 0.25, 0.1], 0.06, [-22]) // shoulder blade
body.egg([0.15, 0.98, 0.42], [0.066, 0.13, 0.12], 0.06) // triceps
body.egg([0.07, 0.98, 0.68], [0.075, 0.12, 0.075], 0.06) // breast
body.loft([
  [0.15, 0.98, 0.455, 0.13, 0.15, 0.075], [0.147, 0.84, 0.455, 0.097, 0.108, 0.067], [0.138, 0.67, 0.465, 0.068, 0.065, 0.053], [0.131, 0.52, 0.475, 0.045, 0.041, 0.041], [0.13, 0.44, 0.478, 0.046, 0.037, 0.042],
  [0.128, 0.375, 0.47, 0.033, 0.036, 0.032], [0.127, 0.27, 0.466, 0.029, 0.034, 0.027], [0.127, 0.205, 0.466, 0.031, 0.036, 0.028], [0.127, 0.165, 0.468, 0.034, 0.042, 0.032], [0.127, 0.1, 0.495, 0.027, 0.028, 0.027], [0.127, 0.055, 0.515, 0.034, 0.034, 0.036],
], 0.05, [['shoulder_L'], ['forearm_L', 1, 0.6], ['cannon_L', 4, 0.6], ['hoof_L', 8, 0.6]])
body.loft([
  [0.145, 1.08, -0.47, 0.18, 0.2, 0.095], [0.158, 0.9, -0.44, 0.165, 0.24, 0.095], [0.151, 0.77, -0.485, 0.118, 0.158, 0.072], [0.14, 0.65, -0.58, 0.07, 0.085, 0.049], [0.133, 0.555, -0.658, 0.048, 0.055, 0.04], [0.13, 0.475, -0.675, 0.042, 0.046, 0.037],
  [0.128, 0.38, -0.665, 0.033, 0.038, 0.03], [0.127, 0.26, -0.648, 0.031, 0.036, 0.028], [0.127, 0.17, -0.636, 0.036, 0.043, 0.033], [0.127, 0.1, -0.61, 0.027, 0.029, 0.027], [0.127, 0.055, -0.59, 0.034, 0.034, 0.036],
], 0.06, [['thigh_L'], ['gaskin_L', 1.5, 0.6], ['shank_L', 4.2, 0.6], ['foot_L', 8, 0.6]])
body.rod([0.138, 0.74, -0.61], [0.132, 0.585, -0.708], 0.014, 0.017, 0.03) // Achilles tendon and point of the hock
const CREST: Station[] = [[0, 1.42, 0.33, 0.03, 0.03, 0.016], [0, 1.485, 0.45, 0.07, 0.11, 0.02], [0, 1.625, 0.62, 0.085, 0.15, 0.021], [0, 1.755, 0.79, 0.085, 0.14, 0.02], [0, 1.835, 0.93, 0.08, 0.11, 0.019], [0, 1.83, 1.04, 0.055, 0.05, 0.016], [0, 1.79, 1.085, 0.03, 0.03, 0.014]]
body.loft(CREST, 0.012, undefined, 'mane')

// ---- stripes: one phase runs from the neck over the barrel into the broad fan of the rump and down the thigh; legs and head have their own
const TAU = 2 * Math.PI, flank = { y: 0.8, z: -0.14 }, withers = { y: 1.62, z: 0.32 }
function stripes(x: number, y: number, z: number) {
  const wobble = 0.1 * Math.sin(9 * y + 4 * z) + 0.07 * Math.sin(17 * z - 6 * y + 5 * x)
  let f: number
  if (z < flank.z) {
    const a = Math.atan2(flank.z - z, Math.max(0, y - flank.y)) / (Math.PI / 2)
    f = y > flank.y ? a * 5.5 : 5.5 + (flank.y - y) / mix(0.085, 0.052, step(0.75, 0.3, y))
  } else {
    f = (flank.z - z) / 0.095
    if (z > withers.z) {
      const a = Math.atan2(z - withers.z, withers.y - y) / (Math.PI / 4), s = Math.max(0, z - withers.z + y - withers.y) / Math.SQRT2
      f = (flank.z - withers.z) / 0.095 - Math.min(a, 1) * 4.5 - s / 0.074
    }
  }
  let s = Math.cos(TAU * (f + wobble)) + 0.08
  const leg = step(0.96, 0.85, y) * step(0.2, 0.3, z) * step(0.03, 0.09, x)
  if (leg) s = mix(s, Math.cos(TAU * (0.5 + (0.9 - y) / mix(0.08, 0.052, step(0.8, 0.35, y)) + wobble * 0.6)), leg)
  // the belly and the inside of the legs stay white
  const barrel = step(0.3, 0.2, z) * step(-0.42, -0.25, z)
  s -= 2.4 * step(0.9, 0.79, y) * barrel + 2 * step(0.1, 0.075, x) * step(0.85, 0.75, y)
  s = mix(s, Math.cos(TAU * (y / 0.082 + wobble)) - 0.1, step(0.6, 0.68, z) * step(1.12, 1.0, y))
  s -= 2 * step(0.17, 0.05, Math.hypot(y - flank.y, z - flank.z))
  const px = x, up = (y - poll.y) * brow.y + (z - poll.z) * brow.z, down = (y - poll.y) * along.y + (z - poll.z) * along.z
  const head = step(-0.02, 0.05, down) * step(0.75, 0.9, z) * step(-0.3, -0.2, up)
  if (head) {
    const cheek = Math.cos(TAU * (down - 0.5 * up * (1 - down)) / 0.052), front = Math.cos(TAU * px / mix(0.036, 0.022, step(0.1, 0.42, down)))
    s = mix(s, mix(cheek, front, step(0.015, 0.05, up - 0.12 * Math.max(0, down - 0.2))) - 0.05, head)
    s = Math.max(s, 40 * (down - 0.435 + 0.25 * Math.abs(up)))
  }
  return y < 0.115 ? 1 : s
}
const skinOnly = body.only(), mane = body.only('mane')
count('body', () => skin(mesh, body, {
  lo: [0, 0.02, -0.9], hi: [0.32, 1.98, 1.5], cell: 0.0105, triangles: 4700, soft: 0.022,
  care: (_, y, z) => z > 0.98 && y > 1.25 ? 1.6 : y < 0.6 ? 1.1 : 0.7,
  cuts: [(x, y, z) => -stripes(x, y, z), (x, y, z) => mane(x, y, z) - skinOnly(x, y, z) + 0.004],
  zone: bits => ({ material: bits & 2 ? 'hair' : 'hide', colour: (p, n) => bits & 1 ? BLACK : shade(0.86 + 0.14 * step(-0.6, 0.6, n.y), 0.02 + 0.03 * step(0.9, 0.6, p.y)) }),
}))

// ---- hooves, ears, eyes, tail
const shoe: [number, number][] = [[-0.5, -0.9], [-0.96, -0.35], [-0.9, 0.35], [-0.45, 0.95], [0.45, 0.95], [0.9, 0.35], [0.96, -0.35], [0.5, -0.9]]
count('hooves', () => mesh.both(() => {
  for (const [z, bone] of [[0.533, 'hoof_L'], [-0.572, 'foot_L']] as const) mesh.hoof(v3(0.127, 0, z), shoe.map(([a, b]) => [a * 0.054, b * 0.06]), 0.066, 0.76, 0.02, to(bone), shade(1))
}))
count('ears', () => mesh.both(() => {
  const base = onHead(0.05, 0.035, 0.0), dress = (p: Vector3): Weights => { const t = step(0.01, 0.05, p.distanceTo(base)); return { head: 1 - t, ear_L: t } }
  mesh.ear(base, base.clone().add(v3(0.055, 0.185, -0.005)), v3(0.5, 0, 1), 0.088, dress, shade(0.35), shade(0.9), { rows: 4, broad: 0.5 })
}))
count('eyes', () => mesh.both(() => mesh.eye(onHead(0.069, 0.012, 0.175), v3(1, 0.15, 0.4), 0.0245, 'head')))
const DOCK = [v3(0, 1.285, -0.7), v3(0, 1.25, -0.83), v3(0, 1.08, -0.885), v3(0, 0.88, -0.895), v3(0, 0.68, -0.885), v3(0, 0.46, -0.87)]
const tail = (p: Vector3): Weights => { const a = step(1.2, 1.04, p.y), b = step(0.94, 0.78, p.y); return { tail1: 1 - a, tail2: a - b, tail3: b } }
count('tail', () => {
  const path = curve(DOCK, 13)
  mesh.tube('hide', path.slice(0, 9), t => { const r = mix(0.036, 0.019, t ** 0.6); return [r, r] }, 6, tail, { colour: t => Math.round(t * 8) % 2 ? BLACK : shade(0.9) })
  mesh.tube('hair', path.slice(7), t => { const r = 0.012 + 0.04 * Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.95)) ** 0.8; return [r, r] }, 7, tail, { end: true, colour: () => BLACK })
})

// ---- saddle cloth, saddle, straps and bells
const dress = (p: Vector3) => body.weights(p, 0.03)
const onBack = (z: number, a: number, off = 0) => body.cast(v3(0, 1.1, z), v3(Math.sin(a), Math.cos(a), 0), off, 0.7)
count('cloth', () => {
  const { points, out } = drape(body, 6, 12, (u, v) => { const a = 1 - 2 * v, e = Math.abs(a), far = e > 0.85 ? 1 : e / 0.85 * 0.93; return onBack(mix(-0.41, 0.25, [0, 0.07, 0.3, 0.5, 0.7, 0.93, 1][Math.round(u * 6)]) - 0.05 * e ** 3, 1.62 * Math.sign(a) * far) }, 0.004)
  // indigo field, saffron border
  mesh.cloth('cloth', points, out, 0.014, dress, (u, v) => u < 0.17 || u > 0.83 || v < 0.09 || v > 0.91 ? v3(1, 1, 1) : v3(0.09, 0.2, 0.95))
})
const saddle = new Body(), sat = 1.375
saddle.loft([[0, sat + 0.055, -0.31, 0.05, 0.05, 0.115], [0, sat + 0.02, -0.24, 0.03, 0.05, 0.16], [0, sat + 0.012, -0.08, 0.02, 0.05, 0.14], [0, sat + 0.035, 0.08, 0.025, 0.05, 0.1], [0, sat + 0.085, 0.16, 0.045, 0.06, 0.06]], 0.03, [['body'], ['chest', 2.5, 1.5]])
saddle.egg([0.17, 1.27, -0.05], [0.03, 0.16, 0.13], 0.05, [0, 0, 32])
count('saddle', () => skin(mesh, saddle, { lo: [0, 0.9, -0.45], hi: [0.34, 1.6, 0.3], cell: 0.011, triangles: 280, care: () => 1, cuts: [], zone: () => ({ material: 'leather', colour: (_, n) => shade(0.75 + 0.25 * step(-0.2, 0.9, n.y)) }) }))
count('flaps', () => mesh.both(() => {
  const { points, out } = drape(body, 2, 3, (u, v) => onBack(mix(-0.13, 0.13, u) + 0.05 * (1 - v), mix(1.38, 0.62, v)), 0.012)
  mesh.cloth('leather', points, out, 0.022, dress, () => shade(0.9))
  // stirrup on its strap
  const top = onBack(0.02, 1.36, 0.04), ring = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU; return v3(top.x + 0.01, 0.905 + Math.cos(a) * (Math.cos(a) < 0 ? 0.045 : 0.075), 0.02 + Math.sin(a) * 0.058) })
  mesh.tube('leather', [top, v3(top.x + 0.012, 0.97, 0.02)], () => [0.014, 0.004], 4, dress, { side: v3(0, 0, 1), colour: () => shade(0.7) })
  mesh.tube('silver', ring, () => [0.014, 0.005], 4, dress, { closed: true, side: v3(1) })
}))
const bells: { at: Vector3; out: Vector3; w: Weights }[] = []
count('straps', () => {
  const band = (place: (a: number) => Vector3, from: number, end: number, n: number, width: number, o: { closed?: boolean; m?: string; thick?: number } = {}) => {
    const p = Array.from({ length: o.closed ? n : n + 1 }, (_, i) => place(mix(from, end, i / n)))
    mesh.strap(o.m ?? 'leather', p, p.map(q => body.normal(q, 0.03)), width, o.thick ?? 0.008, dress, { closed: o.closed, colour: () => shade(0.85) })
    return p
  }
  band(a => onBack(0.06 + 0.1 * step(0.9, 2.2, Math.abs(a)), a), 1.55, 2 * Math.PI - 1.55, 10, 0.06) // girth
  const breast = band(a => body.cast(v3(0, 1.12 - 0.02 * Math.cos(a) + 0.08 * step(1.2, 1.7, Math.abs(a)), 0.42 - 0.12 * step(1.2, 1.7, Math.abs(a))), v3(Math.sin(a), 0, Math.cos(a) * 1.3), 0, 0.8), -1.7, 1.7, 16, 0.045)
  breast.forEach((p, i) => { if (i > 1 && i < 15 && i % 2 === 0) bells.push({ at: p, out: body.normal(p, 0.03), w: dress(p) }) })
  // bridle: noseband, browband, cheeks
  const about = (down: number, up: number, tilt = 0) => (a: number) => { const w = v3(Math.sin(a)).addScaledVector(brow, Math.cos(a)).addScaledVector(along, tilt * Math.cos(a)); return body.cast(onHead(0, up, down), w, 0, 0.25) }
  band(about(0.36, -0.02), 0, -TAU, 10, 0.02, { closed: true, thick: 0.006 })
  band(about(0.09, -0.02, -0.1), 1.35, -1.35, 8, 0.02, { thick: 0.006 })
  band(about(0.03, -0.03, 0.5), 1.9, TAU - 1.9, 6, 0.02, { thick: 0.006 })
  mesh.both(() => { band(t => body.cast(onHead(0, mix(-0.03, -0.028, t), mix(0.36, 0.06, t)), v3(1), 0, 0.25), 0, 1, 5, 0.018, { thick: 0.006 }) })
  // collar with bells
  const collar = band(a => { const n = v3(0, 0.72, 0.7).normalize(), up = v3(0, n.z, -n.y); return body.cast(v3(0, 1.47, 0.8), v3(Math.sin(a)).addScaledVector(up, Math.cos(a)), 0, 0.4) }, 0.45, TAU - 0.45, 14, 0.036)
  collar.forEach((p, i) => { if ([5, 7, 9].includes(i)) bells.push({ at: p, out: body.normal(p, 0.03), w: dress(p) }) })
})
count('bells', () => {
  for (const b of bells) mesh.turned('silver', b.at.clone().addScaledVector(b.out, 0.012).add(v3(0, -0.058, 0)), v3(0, 1, 0), [[0.006, 0.004], [0.022, 0], [0.02, 0.022], [0.004, 0.04]], 6, () => b.w)
})
const bit = body.cast(onHead(0, -0.03, 0.36), v3(1), 0, 0.25), chin = body.cast(onHead(0, -0.02, 0.36), brow.clone().negate(), 0.006, 0.25)
count('reins', () => {
  mesh.both(() => {
    const hand = v3(0.02, sat + 0.115, 0.16), side = body.cast(v3(0, 1.5, 0.78), v3(1, 0.1, -0.1), 0.02, 0.4), low = v3(0.16, 1.44, 0.45)
    const path = curve([bit, v3(0.115, 1.45, 1.0), side, low, hand], 9)
    mesh.tube('leather', path, () => [0.008, 0.004], 4, (p): Weights => { const t = path.indexOf(path.reduce((a, b) => a.distanceTo(p) < b.distanceTo(p) ? a : b)) / 9; return t < 0.35 ? { head: 1 - t / 0.35, neck2: t / 0.35 } : t < 0.65 ? { neck2: 1 - (t - 0.35) / 0.3, neck1: (t - 0.35) / 0.3 } : { neck1: 1 - (t - 0.65) / 0.35, chest: (t - 0.65) / 0.35 } }, { side: v3(0, 1, 0), colour: () => shade(0.7) })
    mesh.tube('silver', Array.from({ length: 6 }, (_, i) => bit.clone().add(v3(0.006, 0.017 * Math.cos(i / 3 * Math.PI), 0.017 * Math.sin(i / 3 * Math.PI)))), () => [0.004, 0.004], 4, to('head'), { closed: true, side: v3(1) })
  })
})

// ---- skeleton and clips
const rig = new Rig([
  { name: 'root', at: v3() }, { name: 'body', parent: 'root', at: v3(0, 1.12, -0.05) }, { name: 'hips', parent: 'body', at: v3(0, 1.2, -0.3) }, { name: 'chest', parent: 'body', at: v3(0, 1.18, 0.25) },
  { name: 'neck1', parent: 'chest', at: v3(0, 1.22, 0.56) }, { name: 'neck2', parent: 'neck1', at: v3(0, 1.5, 0.83) }, { name: 'head', parent: 'neck2', at: v3(0, 1.71, 1.0) },
  { name: 'ear_L', parent: 'head', at: onHead(0.05, 0.035, 0) }, { name: 'ear_R', parent: 'head', at: onHead(-0.05, 0.035, 0) },
  { name: 'tail1', parent: 'hips', at: DOCK[0] }, { name: 'tail2', parent: 'tail1', at: v3(0, 1.12, -0.88) }, { name: 'tail3', parent: 'tail2', at: v3(0, 0.88, -0.895) },
], { joints: [[0.14, 1.17, 0.49], [0.145, 0.84, 0.43], [0.13, 0.44, 0.472], [0.127, 0.165, 0.468]], toe: [0.127, 0, 0.592], parent: 'chest' },
{ joints: [[0.13, 1.12, -0.47], [0.158, 0.84, -0.37], [0.132, 0.56, -0.67], [0.127, 0.17, -0.636]], toe: [0.127, 0, -0.514], parent: 'hips' })

const stand: Clip = {
  name: 'stand', seconds: 4, frames: 24, pose: p => rig.planted({
    body: { move: v3(0.01 * wave(p), -0.014 + 0.003 * wave(p, 0, 2), 0), turn: turn(0, 0, 0.4 * wave(p)) }, hips: { turn: turn(0, 0, -1.6) },
    neck1: { turn: turn(3 + 1.2 * wave(p, 0.1), 3 * wave(p, 0.15)) }, neck2: { turn: turn(2 + 1.2 * wave(p, 0.15), 3 * wave(p, 0.2)) }, head: { turn: turn(1 + 1.5 * wave(p, 0.2), 3 * wave(p, 0.25), 1.5 * wave(p, 0.3)) },
    ear_L: { turn: turn(0, -35 * bump(p, 0.1, 0.16, 0.34), -8 * bump(p, 0.1, 0.16, 0.34)) }, ear_R: { turn: turn(0, 50 * bump(p, 0.5, 0.56, 0.8), 10 * bump(p, 0.5, 0.56, 0.8)) },
    tail1: { turn: turn(3, 0, 7 * wave(p, 0.1, 2) * bump(p, 0.2, 0.5, 0.9)) }, tail2: { turn: turn(0, 0, 16 * wave(p, 0.25, 2) * bump(p, 0.2, 0.55, 0.95)) }, tail3: { turn: turn(0, 0, 24 * wave(p, 0.42, 2) * bump(p, 0.25, 0.6, 1)) },
  }, {}, { FL: v3(0, 0, 0.05), FR: v3(0, 0, -0.03), HL: v3(0, 0, -0.06), HR: v3(0, 0, 0.09) }),
}
const walk = rig.gait('walk', {
  seconds: 1.1, frames: 24, speed: 1.5, duty: [0.6, 0.6], start: { HL: 0, FL: 0.22, HR: 0.5, FR: 0.72 }, lift: [0.09, 0.08], tuck: [55, 40], push: [24, 28], centre: [-0.08, -0.02], narrow: 0.85,
  fold: [[-14, -26, 68, 14], [-16, 28, -34, 16]],
  body: p => ({
    body: { move: v3(0.014 * wave(p, 0.12), -0.05 + 0.012 * wave(p, 0.1, 2), 0), turn: turn(0.8 * wave(p, 0.3, 2), 0, 1.4 * wave(p, 0.12)) },
    chest: { turn: turn(0, 2 * wave(p, 0.4)) }, hips: { turn: turn(0, 3 * wave(p, 0.65), -1.5 * wave(p, 0.2)) },
    neck1: { turn: turn(5 + 2.5 * wave(p, 0.2, 2), -1.5 * wave(p, 0.4)) }, neck2: { turn: turn(3 + 2 * wave(p, 0.28, 2)) }, head: { turn: turn(-2 - 2 * wave(p, 0.32, 2), 0.8 * wave(p, 0.4)) },
    ear_L: { turn: turn(0, 0, 3 * wave(p, 0.3, 2)) }, ear_R: { turn: turn(0, 0, -3 * wave(p, 0.3, 2)) },
    tail1: { turn: turn(4, 0, 4 * wave(p, 0.2)) }, tail2: { turn: turn(0, 0, 7 * wave(p, 0.32)) }, tail3: { turn: turn(-2, 0, 9 * wave(p, 0.45)) },
  }),
})
const trot = rig.gait('trot', {
  seconds: 0.75, frames: 20, speed: 4, duty: [0.36, 0.36], start: { FL: 0, HR: 0, FR: 0.5, HL: 0.5 }, lift: [0.17, 0.14], tuck: [75, 50], push: [30, 34], centre: [-0.12, -0.02], narrow: 0.75,
  fold: [[-22, -40, 86, 24], [-22, 40, -48, 26]],
  body: p => ({
    body: { move: v3(0, -0.062 + 0.03 * wave(p, -0.39, 2), 0), turn: turn(-1 + 0.8 * wave(p, 0.1, 2), 0, 0.8 * wave(p, 0.1)) }, chest: { turn: turn(0, 1.5 * wave(p, 0.05)) }, hips: { turn: turn(0, -2 * wave(p, 0.05), 1 * wave(p, 0.1)) },
    neck1: { turn: turn(-3 + 1.5 * wave(p, 0.1, 2)) }, neck2: { turn: turn(1 + 1.5 * wave(p, 0.2, 2)) }, head: { turn: turn(3 - 2 * wave(p, 0.2, 2)) },
    ear_L: { turn: turn(4 * wave(p, 0.3, 2)) }, ear_R: { turn: turn(4 * wave(p, 0.3, 2)) },
    tail1: { turn: turn(16 + 3 * wave(p, 0.2, 2), 0, 3 * wave(p, 0.2)) }, tail2: { turn: turn(2 + 5 * wave(p, 0.4, 2), 0, 6 * wave(p, 0.35)) }, tail3: { turn: turn(-8 + 8 * wave(p, 0.6, 2), 0, 8 * wave(p, 0.5)) },
  }),
})
const gallop = rig.gait('gallop', {
  seconds: 0.55, frames: 20, speed: 14, duty: [0.18, 0.18], start: { HR: 0, HL: 0.09, FR: 0.33, FL: 0.45 }, lift: [0.3, 0.28], tuck: [95, 70], push: [36, 40], centre: [-0.1, 0.08], narrow: 0.7, follow: 0.18,
  fold: [[-30, -62, 105, 35], [-40, 60, -62, 35]],
  body: p => ({
    body: { move: v3(0, -0.07 + 0.055 * wave(p, 0.54), 0), turn: turn(4.5 * wave(p, 0.24)) }, chest: { turn: turn(4 * wave(p, 0.55)) }, hips: { turn: turn(-11 * wave(p, 0.57)) },
    neck1: { turn: turn(17 - 7 * wave(p, 0.3)) }, neck2: { turn: turn(6 - 5 * wave(p, 0.34)) }, head: { turn: turn(-15 + 5 * wave(p, 0.32)) },
    ear_L: { turn: turn(-38, 0, 6 * wave(p, 0.2)) }, ear_R: { turn: turn(-38, 0, 6 * wave(p, 0.2)) },
    tail1: { turn: turn(42 + 6 * wave(p, 0.2)) }, tail2: { turn: turn(12 + 9 * wave(p, 0.35)) }, tail3: { turn: turn(-6 + 14 * wave(p, 0.5), 0, 5 * wave(p, 0.2)) },
  }),
})

await writeGlb(process.argv[2] ?? 'build/models/zebra.glb', {
  name: 'zebra', meshes: [{ name: 'zebra_mesh', mesh }], bones: rig.bones, clips: [stand, walk, trot, gallop], palette,
  empties: [{ name: 'seat', parent: 'body', at: v3(0, sat + 0.035, -0.08) }, { name: 'lead', parent: 'head', at: chin }],
})
console.log('total', mesh.faces.length)
