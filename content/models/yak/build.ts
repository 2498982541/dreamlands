// node content/models/yak/build.ts [out.glb]   The shaggy steed of Inganok, 1.65 m at the hump, made from nothing.
import { Matrix4, Vector3 } from 'three'
import { writeGlb, type Palette } from '../_beasts/glb.ts'
import { curve, Mesh, random, shade, to, v3, type Weights } from '../_beasts/mesh.ts'
import { bump, Rig, turn, wave, type Clip, type Pose } from '../_beasts/rig.ts'
import { Body, drape, mix, skin, step } from '../_beasts/shape.ts'

const palette: Palette = {
  hair: [[0.125, 0.09, 0.066], 0.95], hide: [[0.27, 0.21, 0.17], 0.85], horn: [[0.32, 0.27, 0.2], 0.45], hoof: [[0.05, 0.043, 0.038], 0.5],
  leather: [[0.2, 0.1, 0.05], 0.65], cloth: [[0.42, 0.13, 0.08], 0.9], silver: [[0.8, 0.8, 0.78], 0.3, 1], eye: [[0.02, 0.014, 0.01], 0.1],
}
const mesh = new Mesh(), rnd = random(1650)
const count = (name: string, make: () => void) => { const n = mesh.faces.length; make(); console.log(name.padEnd(9), mesh.faces.length - n) }

// ---- the mass of the body with its hair, neck and head
const body = new Body()
body.loft([
  [0, 1.08, -0.98, 0.16, 0.34, 0.17], [0, 1.08, -0.84, 0.3, 0.48, 0.31], [0, 1.08, -0.5, 0.375, 0.56, 0.385], [0, 1.08, -0.12, 0.37, 0.58, 0.42], [0, 1.08, 0.2, 0.45, 0.55, 0.42],
  [0, 1.08, 0.48, 0.565, 0.54, 0.38], [0, 1.08, 0.74, 0.47, 0.48, 0.32], [0, 1.09, 0.95, 0.27, 0.36, 0.23],
], 0.1, [['hips'], ['body', 2.3, 0.7], ['chest', 4.4, 0.8]])
body.loft([[0, 1.2, 0.8, 0.3, 0.42, 0.24], [0, 1.18, 1.03, 0.235, 0.3, 0.19], [0, 1.18, 1.23, 0.17, 0.2, 0.15]], 0.14, [['chest'], ['neck1', 0.25, 0.4], ['neck2', 1.1, 0.5]])
const torso = new Body(), BIG = 1.2, poll = v3(0, 1.25, 1.21), along = v3(0, -0.68, 0.73).normalize(), brow = v3(0, 0.73, 0.68).normalize()
torso.shapes = [...body.shapes]
const onHead = (x: number, up: number, down: number) => poll.clone().add(v3(x * BIG)).addScaledVector(brow, up * BIG).addScaledVector(along, down * BIG)
const st = (up: number, down: number, u: number, d: number, w: number) => { const p = onHead(0, up, down); return [0, p.y, p.z, u * BIG, d * BIG, w * BIG] as [number, number, number, number, number, number] }
body.loft([st(0, 0, 0.12, 0.13, 0.125), st(0, 0.13, 0.11, 0.14, 0.128), st(0, 0.26, 0.082, 0.11, 0.094), st(0, 0.38, 0.064, 0.085, 0.08), st(0, 0.46, 0.062, 0.075, 0.092), st(-0.002, 0.5, 0.05, 0.062, 0.078)], 0.05, [['head']])
body.frame = new Matrix4().makeBasis(v3(BIG), brow.clone().multiplyScalar(BIG), along.clone().multiplyScalar(BIG)).setPosition(poll)
body.egg([0.098, 0.062, 0.135], [0.036, 0.03, 0.055], 0.04) // brow
body.egg([0.08, -0.06, 0.13], [0.045, 0.085, 0.1], 0.05) // jowl
body.egg([0.119, 0.024, 0.165], [0.018, 0.022, 0.03], 0.02, [], { cut: true })
body.egg([0.058, 0.026, 0.535], [0.03, 0.03, 0.034], 0.03) // rims of the nostrils
body.egg([0.062, 0.026, 0.562], [0.016, 0.02, 0.02], 0.014, [], { cut: true })
body.rod([0.1, -0.04, 0.43], [0.0, -0.034, 0.575], 0.007, 0.009, 0.018, { cut: true }) // mouth
body.frame = new Matrix4()

const skirts = [['skirt1', 0.5], ['skirt2', -0.1], ['skirt3', -0.68]] as const
/** Hair below the flanks hangs from the skirt bones. */
function dress(p: Vector3, of = body): Weights {
  const w = of.weights(p, 0.05), hang = step(1.02, 0.5, p.y) * step(1.15, 0.95, p.z) * 0.9 * step(0.02, 0.2, Math.hypot(p.x, Math.max(0, -0.8 - p.z)))
  if (!hang) return w
  const out = Object.fromEntries(Object.entries(w).map(([k, x]) => [k, x * (1 - hang)])), side = p.x < 0 ? '_R' : '_L'
  const share = [step(0, 0.35, p.z), 0, step(-0.25, -0.6, p.z)]
  share[1] = 1 - share[0] - share[2]
  skirts.forEach(([name], i) => { if (share[i]) out[name + side] = share[i] * hang })
  return out
}
const coarse = (z: number, y: number) => z > 1.1 && y < 1.4 ? mix(1.2, 2.4, step(1.15, 1.32, z)) : 0.8
const bare = (x: number, y: number, z: number) => { const p = v3(x, y, z).sub(poll); return 0.36 - p.dot(along) + 0.25 * Math.max(0, p.dot(brow)) }
count('body', () => {
  const first = mesh.vertices.length
  skin(mesh, body, { lo: [0, 0.4, -1.2], hi: [0.55, 1.75, 1.85], cell: 0.016, triangles: 1900, care: (_, y, z) => coarse(z, y), cuts: [bare], zone: bits => bits ? { material: 'hide', colour: p => shade(mix(0.4, 1, step(0.38, 0.6, p.clone().sub(poll).dot(along)))) } : { material: 'hair', colour: p => shade(0.55 + 0.3 * step(0.6, 1.5, p.y)) } })
  for (const v of mesh.vertices.slice(first)) v.w = dress(v.p)
})

// ---- legs: their upper ends are lost in the hair
const FORE = [[0.2, 1.12, 0.5], [0.185, 0.78, 0.5], [0.17, 0.43, 0.565], [0.165, 0.145, 0.55]], HIND = [[0.2, 1.1, -0.55], [0.2, 0.8, -0.47], [0.18, 0.5, -0.74], [0.17, 0.145, -0.72]]
const FT = [0.165, 0, 0.665], HT = [0.17, 0, -0.605]
const legs = [
  new Body(), new Body(),
]
legs[0].loft([[0.19, 0.86, 0.5, 0.1, 0.12, 0.09], [0.182, 0.66, 0.53, 0.082, 0.09, 0.075], [0.172, 0.47, 0.56, 0.063, 0.056, 0.06], [0.17, 0.41, 0.56, 0.06, 0.054, 0.06], [0.166, 0.32, 0.55, 0.043, 0.047, 0.044], [0.165, 0.21, 0.55, 0.041, 0.046, 0.042], [0.165, 0.145, 0.552, 0.05, 0.058, 0.054], [0.165, 0.06, 0.585, 0.05, 0.05, 0.055]],
  0.03, [['shoulder_L'], ['forearm_L', 0.4, 0.5], ['cannon_L', 2.6, 0.7], ['hoof_L', 6, 0.5]])
legs[1].loft([[0.2, 0.9, -0.55, 0.16, 0.2, 0.11], [0.19, 0.7, -0.6, 0.11, 0.12, 0.08], [0.182, 0.55, -0.7, 0.062, 0.07, 0.057], [0.18, 0.48, -0.735, 0.057, 0.066, 0.055], [0.175, 0.36, -0.735, 0.045, 0.053, 0.046], [0.17, 0.22, -0.72, 0.041, 0.046, 0.043], [0.17, 0.145, -0.718, 0.05, 0.058, 0.054], [0.17, 0.06, -0.685, 0.05, 0.05, 0.055]],
  0.03, [['thigh_L'], ['gaskin_L', 0.3, 0.5], ['shank_L', 2.8, 0.8], ['foot_L', 6, 0.5]])
count('legs', () => legs.forEach((leg, i) => skin(mesh, leg, {
  lo: [0, 0.0, i ? -1 : 0.3], hi: [0.36, 1.15, i ? -0.3 : 0.75], cell: 0.013, triangles: 400, care: (_, y) => y > 0.6 ? 0.25 : 1, cuts: [], soft: 0.02,
  zone: () => ({ material: 'hair', colour: p => shade(0.6 + 0.25 * step(0.1, 0.5, p.y)) }),
})))
const claw: [number, number][] = [[-0.9, -0.75], [-0.98, 0.1], [-0.55, 0.85], [-0.08, 1], [-0.06, -0.8]]
count('hooves', () => mesh.both(() => {
  for (const [z, bone, x] of [[0.6, 'hoof_L', 0.165], [-0.67, 'foot_L', 0.17]] as const) for (const side of [1, -1])
    mesh.hoof(v3(x, 0, z), (side > 0 ? claw : claw.map(([a, b]) => [-a, b] as [number, number]).reverse()).map(([a, b]) => [a * 0.07, b * 0.085]), 0.075, 0.82, 0.018, to(bone), shade(0.9))
}))

// ---- hair in large locks, laid like shingles from the hem upwards
const outline = 2.55
/** A place on the coat at a height, u running from the breast round the flank to the rump. */
function onCoat(u: number, y: number) {
  const s = u * outline, a = 0.58, front = 0.72, back = -0.78
  if (s < a) { const f = (1 - s / a) * Math.PI / 2; return torso.cast(v3(0, y, front), v3(Math.cos(f), 0, Math.sin(f)), -0.004) }
  if (s < a + front - back) return torso.cast(v3(0, y, front - (s - a)), v3(1), -0.004)
  const f = Math.min(1, (s - a - front + back) / (outline - a - front + back)) * Math.PI / 2
  return torso.cast(v3(0, y, back), v3(Math.cos(f), 0, -Math.sin(f)), -0.004)
}
function hang(root: Vector3, long: number, wide: number, thick: number, n: number, o: { lean?: number; lift?: number; way?: Vector3; back?: boolean; tone?: number; of?: Body } = {}) {
  const of = o.of ?? torso, path = [root], out: Vector3[] = [of.normal(root, 0.03)], lean = o.lean ?? 0, way = o.way ?? v3(0, -1, 0), tone = (o.tone ?? 1) * (0.82 + 0.3 * rnd())
  for (let i = 1; i <= n; i++) {
    const last = path[i - 1], normal = out[i - 1], d = way.clone().addScaledVector(normal, -way.dot(normal) * 0.96).normalize().add(v3(0, 0, lean * (i / n) ** 1.5)).normalize()
    const p = last.clone().addScaledVector(d, long / n), clear = (o.lift ?? 0.012) * i / n, off = of.d(p.x, p.y, p.z)
    let next = of.normal(p, 0.03)
    if (next.y < -0.25 || off > 0.08) next = normal.clone()
    if (off < clear) p.addScaledVector(next, clear - off)
    path.push(p)
    out.push(next)
  }
  const held = path.map(p => dress(p, of)), index = new Map(path.map((p, i) => [p, held[i]]))
  mesh.lock('hair', path, out, t => wide * (t < 0.5 ? 1 : 1 - 0.72 * ((t - 0.5) / 0.5) ** 1.3), t => thick * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.7)), p => index.get(p)!, t => shade(tone * mix(0.62, 1, t)), o.back)
}
count('coat', () => {
  for (const side of [1, -1]) {
    const first = mesh.faces.length, row = (n: number, y: (u: number) => number, long: (u: number) => number, wide: number, thick: number, seg: number, o: Parameters<typeof hang>[5] = {}) => {
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5 + 0.7 * (rnd() - 0.5)) / n
        hang(onCoat(u, y(u) + 0.12 * (rnd() - 0.5)), long(u) * (0.78 + 0.4 * rnd()), wide * (0.7 + 0.6 * rnd()), thick * (0.8 + 0.5 * rnd()), seg, { lean: 0.5 * (rnd() - 0.6), ...o })
      }
    }
    row(24, () => 0.76, u => 0.44 - 0.08 * step(0.22, 0, u), 0.14, 0.03, 5, { back: true, lift: 0.02 })
    row(18, () => 0.93, () => 0.46, 0.15, 0.03, 4)
    row(16, u => 1.14 + 0.05 * bump(u, 0.05, 0.25, 0.5), () => 0.46, 0.15, 0.03, 4)
    // the hump, the croup, the sides of the neck
    for (const [z, y] of [[0.8, 1.4], [0.7, 1.5], [0.6, 1.53], [0.48, 1.56], [-0.66, 1.4], [-0.75, 1.36], [-0.86, 1.3], [-0.94, 1.22]]) hang(torso.cast(v3(0, y - 0.25, z), v3(0.62, 0.8, 0), -0.004), 0.36, 0.15, 0.03, 4, { lean: -0.35 })
    for (const [z, y] of [[0.96, 1.38], [1.06, 1.37], [0.98, 1.24], [1.06, 1.24], [0.98, 1.08]]) hang(torso.cast(v3(0, y, z), v3(1, 0.1, 0.1), -0.004), 0.3, 0.13, 0.026, 3, { lean: -0.3 })
    if (side < 0) mesh.mirrorOnly(first)
  }
  // crest from the hump to the head, dewlap, forelock
  for (const [z, y, l] of [[0.56, 1.6, 0.24], [0.7, 1.56, 0.26], [0.86, 1.44, 0.24], [1.0, 1.4, 0.24], [1.13, 1.38, 0.2]] as const) for (const x of [0.32, -0.3]) hang(torso.cast(v3(0, y - 0.2, z), v3(x, 1, 0.2), -0.006), l, 0.15, 0.035, 3, { way: v3(x * 0.8, -0.5, -0.8), lift: 0.008 })
  for (const [z, y] of [[0.86, 0.82], [0.95, 0.86], [1.04, 0.9]] as const) for (const x of [0.06, -0.06]) hang(torso.cast(v3(x, y + 0.2, z), v3(x * 2, -1, 0.1), -0.02), 0.3, 0.14, 0.03, 3, { way: v3(0, -1, -0.15), back: true })
  for (const [x, l] of [[0, 0.26], [0.06, 0.22], [-0.055, 0.21], [0.1, 0.16], [-0.1, 0.17]] as const) hang(onHead(x, 0.09, -0.02), l, 0.09, 0.03, 3, { way: along.clone().add(v3(x * 2)), lift: 0.012, of: body })
})

// ---- horns, ears, eyes
const HORN = [[0.04, 1.315, 1.215], [0.2, 1.365, 1.235], [0.355, 1.425, 1.28], [0.445, 1.54, 1.315], [0.445, 1.69, 1.3], [0.385, 1.82, 1.25]].map(p => v3(...p))
count('horns', () => mesh.both(() => mesh.tube('horn', curve(HORN, 9), t => { const r = 0.056 * (1 - t) ** 0.72 + 0.004; return [r, r * 0.92] }, 7, to('head'), { end: true, colour: t => shade(mix(1, 0.35, step(0.55, 0.95, t))) })))
count('ears', () => mesh.both(() => mesh.ear(v3(0.135, 1.27, 1.19), v3(0.31, 1.19, 1.17), v3(0.15, -0.3, 1), 0.11, p => { const t = step(0.13, 0.19, Math.abs(p.x)); return { head: 1 - t, ear_L: t } }, shade(0.5), shade(0.32), { rows: 3 })))
count('eyes', () => mesh.both(() => mesh.eye(onHead(0.099, 0.026, 0.165), v3(1, 0.12, 0.35), 0.031, 'head')))

// ---- tail: a dock with a horse's plume
const DOCK = [v3(0, 1.26, -1.03), v3(0, 1.17, -1.13), v3(0, 1.0, -1.17), v3(0, 0.78, -1.17), v3(0, 0.55, -1.15)]
const tail = (p: Vector3): Weights => { const a = step(1.15, 1.0, p.y), b = step(0.88, 0.72, p.y); return { tail1: 1 - a, tail2: a - b, tail3: b } }
count('tail', () => {
  mesh.tube('hair', curve(DOCK, 6), t => { const r = 0.05 + 0.045 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 1.2; return [r, r * 0.9] }, 6, tail, { end: true, colour: () => shade(0.7) })
  for (const [a, y, l] of [[0, 1.0, 0.56], [1.3, 0.98, 0.52], [-1.3, 0.96, 0.54], [2.6, 0.94, 0.5], [-2.5, 0.95, 0.52]]) {
    const out = v3(Math.sin(a), 0, -Math.cos(a)), path = Array.from({ length: 5 }, (_, i) => v3(0, y - l * i / 4, -1.17 + 0.02 * i / 4).addScaledVector(out, 0.075 - 0.045 * (i / 4) ** 2))
    mesh.lock('hair', path, path.map(() => out), t => 0.13 * (1 - 0.6 * t * t), t => 0.035 * (1 - t * 0.5), tail, t => shade(mix(0.7, 1, t)), true)
  }
})

// ---- pack saddle: cloth, two crossed trees with their boards, a cushion, a roll on either side
const seatAt = v3(0, 1.62, -0.12)
const onBack = (z: number, a: number, off: number) => body.cast(v3(0, 1.08, z), v3(Math.sin(a), Math.cos(a), 0), off)
count('cloth', () => {
  const { points, out } = drape(body, 6, 11, (u, v) => onBack(mix(-0.6, 0.38, u), mix(1.42, -1.42, v), 0.012), 0.012)
  const band = [0.35, 1, 0.55, 1, 1, 0.55, 1, 0.35]
  mesh.cloth('cloth', points, out, 0.022, dress, (u, v) => { const e = Math.min(v, 1 - v); return e < 0.05 ? v3(0.9, 1.6, 1.2) : shade(band[Math.floor(u * 6)] * (e < 0.16 ? 0.55 : 1)) })
})
count('saddle', () => {
  const on = (p: Vector3): Weights => { const t = step(-0.35, 0.3, p.z); return { chest: 0.5 * t, hips: 0.5 * (1 - t), body: 0.5 } }
  const beam = (a: Vector3, b: Vector3, w: number, h: number, side: Vector3, m = 'leather', c = shade(1)) => mesh.tube(m, [a, b], () => [w, h], 4, on, { side, start: true, end: true, colour: () => c })
  for (const z of [0.2, -0.42]) for (const x of [1, -1]) {
    const foot = onBack(z, 0.72 * x, 0.04)
    beam(foot, v3(-0.1 * x, seatAt.y + (z > 0 ? 0.16 : 0.13), z + (z > 0 ? 0.02 : -0.02) + 0.018 * x), 0.03, 0.03, v3(0, 0, 1), 'leather', shade(0.8))
  }
  for (const x of [1, -1]) { const [a, b] = [0.3, -0.52].map(z => onBack(z, 0.66 * x, 0.045)); beam(a, b, 0.07, 0.025, v3(0.8 * x, -0.6, 0), 'leather') }
  // cushion
  const rows = 5, columns = 5, points: Vector3[][] = [], out: Vector3[][] = []
  for (let i = 0; i < rows; i++) {
    points.push([]); out.push([])
    for (let j = 0; j < columns; j++) { const u = i / (rows - 1) * 2 - 1, v = j / (columns - 1) * 2 - 1, p = v3(-v * 0.2, 1.59 + 0.03 * u * u - 0.06 * v * v, -0.11 + u * 0.26); points[i].push(p); out[i].push(v3(-v * 0.7, 1, u * 0.3).normalize()) }
  }
  mesh.cloth('cloth', points, out, 0.03, on, () => shade(0.75), 0.08)
  // rolls and their straps
  for (const x of [1, -1]) {
    const c = onBack(-0.1, 1.12 * x, 0.12), roll = [-0.5, -0.47, -0.1, 0.27, 0.3].map(z => v3(c.x, c.y, z))
    mesh.tube('cloth', roll, t => { const r = t === 0 || t === 1 ? 0.085 : 0.115; return [r, r] }, 8, dress, { start: true, end: true, colour: t => t === 0 || t === 1 ? v3(0.5, 0.9, 0.9) : v3(0.62, 1.2, 1.2) })
    for (const z of [-0.32, 0.12]) mesh.tube('leather', Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 2 * Math.PI; return v3(c.x + Math.cos(a) * 0.12, c.y + Math.sin(a) * 0.12, z) }), () => [0.022, 0.007], 4, dress, { closed: true, side: v3(0, 0, 1), colour: () => shade(0.7) })
  }
})
count('straps', () => {
  const band = (of: Body, place: (a: number) => Vector3, from: number, end: number, n: number, width: number, closed = false) => {
    const p = Array.from({ length: closed ? n : n + 1 }, (_, i) => place(mix(from, end, i / n)))
    mesh.strap('leather', p, p.map(q => body.normal(q, 0.05)), width, 0.012, q => dress(q, of), { closed, colour: () => shade(0.75) })
  }
  // breast strap and breeching over the hair, collar of the bell, halter
  band(torso, a => { const c = v3(0, 1.17 - 0.17 * Math.cos(a), 0.5); return torso.cast(c, v3(Math.sin(a), 0, Math.cos(a) * 1.2), 0.03) }, -1.6, 1.6, 14, 0.055)
  band(torso, a => body.cast(v3(0, 1.1, -0.6), v3(Math.sin(a), 0, -Math.cos(a) * 1.2), 0.034), 1.6, -1.6, 12, 0.055)
  band(torso, a => { const n = v3(0, 0.35, 1).normalize(), up = v3(0, n.z, -n.y); return torso.cast(v3(0, 1.16, 1.08), v3(Math.sin(a), 0, 0).addScaledVector(up, Math.cos(a)), 0.03) }, 0, -2 * Math.PI, 14, 0.05, true)
  band(body, a => { const c = onHead(0, -0.01, 0.34); return body.cast(c, v3(Math.sin(a), 0, 0).addScaledVector(brow, Math.cos(a)), 0.001, 0.3) }, 0, -2 * Math.PI, 12, 0.028, true)
  mesh.both(() => { const p = [0.34, 0.24, 0.13, 0.03].map((d, i) => body.cast(onHead(0, [-0.02, -0.035, -0.045, -0.01][i], d), v3(1), 0.001, 0.3)); mesh.strap('leather', p, p.map(q => body.normal(q, 0.03)), 0.026, 0.01, dress, { colour: () => shade(0.75) }) })
})
const chin = body.cast(onHead(0, -0.01, 0.34), brow.clone().negate(), 0.012, 0.3), collar = torso.cast(v3(0, 1.16, 1.08), v3(0, -1, 0.35), 0.04)
count('silver', () => {
  const ring = (c: Vector3, r: number, bone: string, m = 'silver') => mesh.tube(m, Array.from({ length: 8 }, (_, i) => v3(c.x, c.y + r * Math.cos(i / 4 * Math.PI), c.z + r * Math.sin(i / 4 * Math.PI))), () => [0.005, 0.005], 4, to(bone), { closed: true, side: v3(1) })
  ring(chin.clone().addScaledVector(brow, -0.022), 0.026, 'head')
  mesh.turned('silver', collar.clone().add(v3(0, -0.125, 0.015)), v3(0, 1, 0), [[0.03, 0.02], [0.058, 0], [0.05, 0.025], [0.042, 0.06], [0.032, 0.085], [0.008, 0.1], [0.008, 0.125]], 9, to('bellswing'))
})

// ---- skeleton and clips
const rig = new Rig([
  { name: 'root', at: v3() }, { name: 'body', parent: 'root', at: v3(0, 1.1, -0.1) }, { name: 'hips', parent: 'body', at: v3(0, 1.15, -0.4) }, { name: 'chest', parent: 'body', at: v3(0, 1.15, 0.3) },
  { name: 'neck1', parent: 'chest', at: v3(0, 1.25, 0.8) }, { name: 'neck2', parent: 'neck1', at: v3(0, 1.23, 1.03) }, { name: 'head', parent: 'neck2', at: v3(0, 1.28, 1.19) },
  { name: 'ear_L', parent: 'head', at: v3(0.14, 1.265, 1.19) }, { name: 'ear_R', parent: 'head', at: v3(-0.14, 1.265, 1.19) },
  { name: 'tail1', parent: 'hips', at: DOCK[0] }, { name: 'tail2', parent: 'tail1', at: v3(0, 1.08, -1.16) }, { name: 'tail3', parent: 'tail2', at: v3(0, 0.8, -1.17) },
  { name: 'bellswing', parent: 'neck1', at: collar },
  ...skirts.flatMap(([name, z], i) => [1, -1].map(s => ({ name: name + (s > 0 ? '_L' : '_R'), parent: ['chest', 'body', 'hips'][i], at: v3(0.3 * s, 1.02, z) }))),
], { joints: FORE, toe: FT, parent: 'chest' }, { joints: HIND, toe: HT, parent: 'hips' })

/** The skirt swings a little behind the body. */
function sway(pose: Pose, phase: number, side: number, fore: number, times = 1) {
  skirts.forEach(([name], i) => { for (const [s, k] of [['_L', 1], ['_R', -1]] as const) pose[name + s] = { turn: turn(fore * wave(phase, 0.15 + i * 0.08, times), 0, side * wave(phase, 0.1 + i * 0.1) + k * 1.5 * Math.abs(side) * 0.3) } })
  return pose
}
const FIRST = { angles: [0, 0, 0, 0] }
const stand: Clip = {
  name: 'stand', seconds: 4, frames: 24, pose: p => rig.planted(sway({
    body: { move: v3(0.012 * wave(p), -0.012 + 0.004 * wave(p, 0, 2), 0), turn: turn(0, 0, 0.5 * wave(p)) }, chest: { turn: turn(0.5 * wave(p, 0, 2)) },
    neck1: { turn: turn(3 + 1.5 * wave(p, 0.1), 3 * wave(p, 0.2)) }, neck2: { turn: turn(3 + 1.5 * wave(p, 0.15), 3 * wave(p, 0.25)) }, head: { turn: turn(-2 + 2 * wave(p, 0.2), 3 * wave(p, 0.3), 2 * wave(p, 0.3)) },
    ear_L: { turn: turn(0, 0, -14 * bump(p, 0.2, 0.24, 0.3) - 10 * bump(p, 0.32, 0.35, 0.41)) }, ear_R: { turn: turn(0, 0, 16 * bump(p, 0.62, 0.66, 0.74)) },
    tail1: { turn: turn(0, 0, 5 * wave(p, 0.1)) }, tail2: { turn: turn(0, 0, 8 * wave(p, 0.2)) }, tail3: { turn: turn(0, 0, 12 * wave(p, 0.32)) }, bellswing: { turn: turn(3 * wave(p, 0.2, 2)) },
  }, p, 1, 0.8), { FL: FIRST, FR: { angles: [2, 0, 0, 0] } }),
}
const walk = rig.gait('walk', {
  seconds: 1.4, frames: 28, speed: 1.2, duty: [0.6, 0.6], start: { HL: 0, FL: 0.24, HR: 0.5, FR: 0.74 }, lift: [0.1, 0.09], tuck: [50, 40], push: [24, 28], centre: [-0.11, -0.06],
  fold: [[-14, -22, 62, 12], [-14, 24, -30, 16]],
  body: p => sway({
    body: { move: v3(0.022 * wave(p, 0.12), -0.068 + 0.014 * wave(p, 0.1, 2), 0), turn: turn(0.8 * wave(p, 0.3, 2), 0, 1.6 * wave(p, 0.12)) },
    chest: { turn: turn(0, 2 * wave(p, 0.4), 0.6 * wave(p, 0.2)) }, hips: { turn: turn(0, 2.4 * wave(p, 0.65), -1.2 * wave(p, 0.2)) },
    neck1: { turn: turn(4 + 2.5 * wave(p, 0.2, 2), -1.5 * wave(p, 0.4)) }, neck2: { turn: turn(3 + 2 * wave(p, 0.28, 2)) }, head: { turn: turn(-4 - 2 * wave(p, 0.3, 2), 1 * wave(p, 0.4), 1.5 * wave(p, 0.2)) },
    ear_L: { turn: turn(0, 0, 5 * wave(p, 0.3, 2)) }, ear_R: { turn: turn(0, 0, -5 * wave(p, 0.3, 2)) },
    tail1: { turn: turn(4, 0, 4 * wave(p, 0.2)) }, tail2: { turn: turn(2, 0, 7 * wave(p, 0.32)) }, tail3: { turn: turn(-2, 0, 9 * wave(p, 0.45)) }, bellswing: { turn: turn(16 * wave(p, 0.05, 2), 0, 10 * wave(p, 0.3)) },
  }, p, 4, 3, 2),
})
const balk: Clip = {
  name: 'balk', seconds: 2, frames: 24, pose: p => {
    // back it leans, throws the head up and shakes it, and gives nothing
    const pull = 0.75 + 0.25 * wave(p, 0.25), shake = wave(p, 0, 2) * (0.5 + 0.5 * wave(p, 0.1))
    return rig.planted(sway({
      body: { move: v3(0.01 * shake, -0.1 - 0.02 * pull, -0.17 - 0.045 * pull), turn: turn(-6 - 2 * pull, 0, 1 * shake) }, chest: { turn: turn(-3 * pull) }, hips: { turn: turn(5 * pull) },
      neck1: { turn: turn(-19 - 6 * pull, 4 * shake) }, neck2: { turn: turn(-17 - 6 * pull, 5 * shake) }, head: { turn: turn(-6 - 8 * pull, 6 * shake, 7 * wave(p, 0.08, 2)) },
      ear_L: { turn: turn(0, 40, 10 + 6 * shake) }, ear_R: { turn: turn(0, -40, -10 + 6 * shake) },
      tail1: { turn: turn(14, 0, 6 * shake) }, tail2: { turn: turn(8, 0, 12 * wave(p, 0.2)) }, tail3: { turn: turn(-6, 0, 16 * wave(p, 0.35)) }, bellswing: { turn: turn(32 + 22 * wave(p, 0.1, 2), 0, 18 * wave(p, 0.2, 2)) },
    }, p, 3, 4, 2), { FL: { angles: [-14, 0, 0, 0] }, FR: { angles: [-14, 0, 0, 0] }, HL: { angles: [-8, 12, -8, 0] }, HR: { angles: [-8, 12, -8, 0] } }, { FL: v3(0.03, 0, 0.1), FR: v3(-0.03, 0, 0.04), HL: v3(0.03, 0, 0.1), HR: v3(-0.03, 0, 0.02) })
  },
}
const bolt = rig.gait('bolt', {
  seconds: 0.7, frames: 21, speed: 7, duty: [0.24, 0.24], start: { HL: 0, HR: 0.1, FL: 0.42, FR: 0.54 }, lift: [0.2, 0.2], tuck: [80, 60], push: [30, 34], centre: [-0.08, 0.02], follow: 0.4,
  fold: [[-20, -45, 85, 25], [-30, 45, -40, 25]],
  body: p => sway({
    body: { move: v3(0, -0.045 + 0.05 * wave(p, 0.58), 0), turn: turn(5 * wave(p, 0.12), 0, 1.5 * wave(p, 0.3)) }, chest: { turn: turn(5 * wave(p, 0.42)) }, hips: { turn: turn(-8 * wave(p, 0.42)) },
    neck1: { turn: turn(-4 - 7 * wave(p, 0.2)) }, neck2: { turn: turn(-6 - 6 * wave(p, 0.25)) }, head: { turn: turn(-6 + 5 * wave(p, 0.25), 0, 3 * wave(p, 0.1)) },
    ear_L: { turn: turn(0, 45, 12 * wave(p, 0.2)) }, ear_R: { turn: turn(0, -45, 12 * wave(p, 0.2)) },
    tail1: { turn: turn(55 + 8 * wave(p, 0.2)) }, tail2: { turn: turn(14 + 14 * wave(p, 0.35), 0, 6 * wave(p, 0.2)) }, tail3: { turn: turn(-6 + 18 * wave(p, 0.5), 0, 8 * wave(p, 0.3)) }, bellswing: { turn: turn(38 * wave(p, 0.1), 0, 20 * wave(p, 0.3)) },
  }, p, 5, 9),
})

await writeGlb(process.argv[2] ?? 'build/models/yak.glb', {
  name: 'yak', meshes: [{ name: 'yak_mesh', mesh }], bones: rig.bones, clips: [stand, walk, balk, bolt], palette,
  empties: [{ name: 'seat', parent: 'body', at: seatAt }, { name: 'lead', parent: 'head', at: chin.clone().addScaledVector(brow, -0.044) }, { name: 'bell', parent: 'bellswing', at: collar.clone().add(v3(0, -0.1, 0.015)) }],
})
console.log('total', mesh.faces.length)
