// From a person to surfaces: cloth is dropped on the body, everything becomes solids, solids become few triangles.
import { Matrix4, Vector3 } from 'three'
import { arm, foot, hand, headFrame, leg, low, skull, torso, type Face } from './anatomy.ts'
import { shirt, type Cloth, type Pattern, type Rod } from './cloth.ts'
import { measure, origin, sides, solve, type Arm, type Build, type Frames, type Side } from './figure.ts'
import type { Part } from './glb.ts'
import { bare, Grid, keep, normals, simplify, type Hidden, type Surface } from './grid.ts'
import { bindStance, mixArm, type Habit } from './rig.ts'
import { clamp, mix, Sculpt, smooth, type Field, type P } from './sdf.ts'
import { skins, type Skin } from './skin.ts'

export const SPREAD: Arm = { at: [0.54, 0.0, 0.03], elbow: [0, -0.2, -1], fingers: [1, 0, 0], palm: [0, -1, 0] }

type Shade = (x: number, y: number, z: number, n: number[]) => number
const grey = (f: Shade): Part['colour'] => (x, y, z, n) => { const k = f(x, y, z, n); return [k, k, k] }

/** Where hair begins, from the brow round to the nape: the lowest height for a place w heads before the ear. */
export const hairline = (w: number, a: number, line: number, sides: number, nape: number) => {
  const points = [[-0.17, nape], [-0.11, 0.5], [-0.02, 0.57], [0.03, 0.42 - sides], [0.09, 0.45 - sides], [0.14, 0.62], [0.2, line - 0.05], [0.3, line + 0.12 * a * a]]
  if (w <= points[0][0]) return nape
  for (let i = 1; i < points.length; i++) if (w < points[i][0]) return mix(points[i - 1][1], points[i][1], smooth(points[i - 1][0], points[i][0], w))
  return points[points.length - 1][1]
}

export class Tailor {
  who: Habit; build: Build; face: Face; bind: Frames; m: ReturnType<typeof measure>; s: number
  head: Sculpt; trunk: Sculpt; solid: Grid; skin: ReturnType<typeof skins>; parts: Part[] = []
  constructor(who: Habit, face: Face) {
    this.who = who; this.build = who.build; this.face = face; this.m = measure(who.build); this.s = this.m.s
    this.bind = solve(who.build, bindStance(who))
    this.head = skull(this.build, face, this.bind)
    this.trunk = torso(this.build, this.bind)
    for (const [side] of sides) { leg(this.build, this.bind, side, this.trunk); foot(this.build, this.bind, side, 0.02, this.trunk) }
    this.trunk.shapes.push(...this.head.shapes)
    this.solid = this.grid(0.011).add(this.trunk.at)
    this.skin = skins(this.build, this.bind)
  }
  grid(cell: number, lo: P = [-0.62, -0.06, -0.5], hi: P = [0.62, 1.86, 0.62]) { const { s } = this; return new Grid(lo.map(x => x * s), hi.map(x => x * s), cell * s) }

  /** The arms on their way from spread out to where the person carries them. */
  private lowered = (t: number): Frames => {
    const u = smooth(0.05, 0.5, t), base = bindStance(this.who)
    if (this.last?.u !== u) this.last = { u, f: u >= 1 ? this.bind : solve(this.build, { ...base, arm_L: mixArm(SPREAD, base.arm_L, u), arm_R: mixArm(SPREAD, base.arm_R, u) }) }
    return this.last.f
  }
  private last?: { u: number; f: Frames }
  /** A place on the outer side of an arm, so far from the shoulder joint. */
  private seam(side: Side, far: number, t: number) {
    const f = this.lowered(t), [a, b, c] = (['arm', 'forearm', 'hand'] as const).map(k => origin(f[`${k}_${side}`])), high = a.distanceTo(b), [p, q, d] = far < high ? [a, b, far] : [b, c, far - high]
    const along = q.clone().sub(p).normalize(), out = new Vector3(side === 'L' ? 0.5 : -0.5, 1, 0)
    return p.clone().addScaledVector(along, d).addScaledVector(out.addScaledVector(along, -out.dot(along)).normalize(), 0.062 * this.s)
  }
  rods = (t: number): Rod[] => {
    const f = this.lowered(t), { s } = this, g = this.build.girth ?? 1
    return sides.flatMap(([side]) => {
      const [a, b, c, d] = (['arm', 'forearm', 'hand', 'fingers'] as const).map(k => origin(f[`${k}_${side}`]))
      return [{ a, b, r1: 0.062 * s * g, r2: 0.045 * s * g }, { a: b, b: c, r1: 0.042 * s * g, r2: 0.027 * s }, { a: c, b: d.clone().add(d.clone().sub(c).multiplyScalar(0.8)), r1: 0.03 * s, r2: 0.032 * s }]
    })
  }

  /** A shirt or gown, hung on the spread arms and let fall. */
  gown(pattern: Omit<Pattern, 'spacing'> & { spacing?: number; grip?: number }, belt?: { at: number; gap?: number; full?: number }, flare = 1, seconds = 2.2): Cloth {
    const { s } = this, top = origin(this.bind.arm_L).y + 0.06 * s, span = pattern.span * s, k = (x: number) => x * s
    const pat: Pattern = { ...pattern, long: k(pattern.long), wide: k(pattern.wide), span, sleeve: k(pattern.sleeve), neck: pattern.neck.map(k) as unknown as P, spacing: k(pattern.spacing ?? 0.023) }
    const cloth = shirt(pat, (u, v, front) => {
      const x = Math.abs(u) / s, slope = -0.02 - 0.03 * smooth(0.12, 0, x), body = smooth(0.1, 0.3, v / s), w = Math.max(pat.wide, 1e-6), a = clamp(u / w, -1, 1) * Math.PI / 2
      const open = 0.15 * s * smooth(0, 0.14, v / s) * mix(1, 0.7, smooth(0.2, 0.5, x))
      const wave = 1 + 0.13 * Math.sin(a * 13 + (front ? 0 : 1.7)) * smooth(0.4, 0.9, v / s)
      const flat = u * mix(1, Math.abs(u) > w ? 1 : Math.sin(Math.abs(a)) * w * 0.72 / (Math.abs(u) + 1e-6), body), z = mix(open, Math.max(0.02 * s, Math.cos(a) * w * 0.6), body)
      return [flat * wave, top - slope * s - v * 0.97 + 0.01 * s, (front ? z : -z) * wave - 0.012 * s]
    })
    const waist = belt ? top - k(belt.at) : 0
    if (belt) {
      const row = Math.round((k(belt.at) + 0.028 * s) / pat.spacing)
      cloth.flat.forEach(([, v], i) => { if (Math.abs(v / pat.spacing - row) < 1.1) cloth.belt.push({ i, y: waist - (v - row * pat.spacing), gap: (belt.gap ?? 0.012) * s }) })
    }
    if (flare !== 1) cloth.ease((_u, v) => [mix(1, flare, smooth(pat.long * 0.35, pat.long, v)), 1])
    // the seams lie on the shoulders
    cloth.flat.forEach(([u, v], i) => {
      const x = Math.abs(u) / s
      if (v > 0 || x < pattern.neck[0] + 0.01) return
      const joint = Math.abs(origin(this.bind.arm_L).x) / s
      if (x > joint && x < joint + 0.03) return
      if (x > joint) { const side = u > 0 ? 'L' : 'R', far = Math.max(0, x - joint) * s; cloth.holds.push({ i, at: t => this.seam(side, far, t), strength: 0.12 }); return }
      let y = top + 0.12 * s
      while (this.solid.at(u, y, -0.012 * s) > 0.012 * s && y > top - 0.045 * s) y -= 0.002 * s
      cloth.holds.push({ i, at: [u, y, -0.012 * s], strength: 0.4 })
    })
    cloth.gap = 0.01 * s
    return cloth.run(seconds, this.solid.at, this.rods, {}, pattern.grip ?? 0.5)
  }

  /** Cloth and the body under it as one solid, hollow for a hand's breadth above the hem. */
  cast(cloths: Cloth[], hem: number, more: Field[] = [], sleeves: 'long' | 'short' = 'short', cell = 0.008, thick = 0.013) {
    const { s } = this, g = this.grid(cell), arms = new Sculpt(), core = torso(this.build, this.bind), low = origin(this.bind.neck).y - 0.05 * s, top = low + 0.2 * s
    for (const [side] of sides) arm(this.build, this.bind, side, arms, sleeves === 'long' ? 1 : 0.6)
    // naked arms and throat are not part of the cloth: limbs count only where cloth is near
    const size = 0.05 * s, near = new Grid(g.lo, g.lo.map((l, k) => l + g.n[k] * g.cell), size)
    for (const c of cloths) for (let i = 0; i < c.p.length; i += 3) {
      const [a, b, d] = [0, 1, 2].map(k => Math.floor((c.p[i + k] - near.lo[k]) / size))
      for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) near.value[near.id(a + x, b + y, d + z)] = 0
    }
    const close = (x: number, y: number, z: number) => near.value[near.id(Math.floor((x - near.lo[0]) / size), Math.floor((y - near.lo[1]) / size), Math.floor((z - near.lo[2]) / size))] === 0
    g.add((x, y, z) => { const d = Math.max(core.at(x, y, z) + 0.01 * s, hem + 0.06 * s - y); return y < low ? d : y > top || !close(x, y, z) ? Math.max(d, 0.004) : d })
    if (cloths.length) g.add((x, y, z) => { const d = arms.at(x, y, z) + 0.01 * s; return close(x, y, z) ? d : Math.max(d, 0.004) })
    for (const f of more) g.add(f, 0.01 * s)
    for (const c of cloths) g.sheet(c.p, c.index, thick * s, 0.012 * s)
    return g.fill(() => hem + 0.035 * s, 0.019 * s).blur(1).change(d => d + 0.005 * s, 0.1)
  }
  /** Shade in hollows, from how much room there is in front of the surface. */
  static hollow(at: Field, reach: number, deep = 0.55) { return (x: number, y: number, z: number, n: number[]) => mix(deep, 1, clamp(at(x + n[0] * reach, y + n[1] * reach, z + n[2] * reach) / reach)) }

  /** Keeps the drawing of the fine surface in the normals of the coarse one. */
  static dress(mesh: Surface, fine = 0.5): Surface {
    const own = normals(mesh.position, mesh.index), normal = own.map((x, i) => x + fine * mesh.normal[i])
    for (let i = 0; i < normal.length; i += 3) { const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1; for (let k = 0; k < 3; k++) normal[i + k] /= l }
    return { ...mesh, normal }
  }
  /** One half is made, the other is its mirror image, so that a face of few triangles is not crooked. */
  static twin(at: Field, box: [P, P], cell: number, triangles: number, care: Field, hidden: Hidden = () => false): Surface {
    const full = bare(new Grid([-box[1][0], box[0][1], box[0][2]], [...box[1]], cell).add(at).surface(), hidden)
    // everything beside the middle is folded onto it
    const position = full.position.slice(), index: number[] = []
    const left = Array.from({ length: position.length / 3 }, (_, i) => position[i * 3] < cell * 0.5)
    left.forEach((yes, i) => { if (yes) position[i * 3] = 0 })
    for (let t = 0; t < full.index.length; t += 3) { const v = full.index.slice(t, t + 3); if (!v.every(i => left[i])) index.push(...v) }
    // a border that ends in the middle must end there after simplifying too
    const rim = new Map<string, number[]>(), lock = new Uint8Array(left.length)
    for (let t = 0; t < index.length; t++) { const a = index[t], b = index[t % 3 === 2 ? t - 2 : t + 1], key = Math.min(a, b) + ',' + Math.max(a, b); if (rim.has(key)) rim.delete(key); else rim.set(key, [a, b]) }
    for (const [a, b] of rim.values()) if (left[a] !== left[b]) lock[left[a] ? a : b] = 1
    const half = simplify({ position, index, normal: full.normal }, triangles / 2, care, 0.4, lock), n = half.position.length / 3
    const other: number[] = [], out: Surface = { position: half.position.slice(), index: half.index.slice(), normal: half.normal.slice() }
    for (let i = 0; i < n; i++) {
      const [x, y, z] = half.position.slice(i * 3, i * 3 + 3), [a, b, c] = half.normal.slice(i * 3, i * 3 + 3)
      if (x === 0) { other.push(i); out.normal[i * 3] = 0 } else { other.push(out.position.length / 3); out.position.push(-x, y, z); out.normal.push(-a, b, c) }
    }
    for (let t = 0; t < half.index.length; t += 3) out.index.push(other[half.index[t]], other[half.index[t + 2]], other[half.index[t + 1]])
    return out
  }

  add(material: string, surface: Surface, skin: Skin, colour?: Part['colour'], fine = 0.5) { this.parts.push({ material, surface: Tailor.dress(surface, fine), skin, colour }); return surface.index.length / 3 }

  /** A place is covered if the cloth lies on it or over it. */
  covered = (g: Grid, over = 0.022): Hidden => (x, y, z, n) => g.at(x, y, z) < -0.004 || g.at(x + n[0] * over, y + n[1] * over, z + n[2] * over) < 0 || g.at(x + n[0] * 0.01, y + n[1] * 0.01, z + n[2] * 0.01) < 0

  /** Head, throat and as much of the chest as the cloth leaves free. */
  bust(cloth: Grid, triangles: number, hair?: Field) {
    const { s, m } = this, f = new Sculpt(), h = m.head, chin = origin(this.bind.head), hide: Hidden = (x, y, z, n) => cloth.at(x + n[0] * 0.005, y + n[1] * 0.005, z + n[2] * 0.005) < 0, base = chin.y - 0.3 * s
    torso(this.build, this.bind, f); f.shapes.push(...skull(this.build, this.face, this.bind).shapes)
    const inHead = this.headAt, box: [P, P] = [[0, base, chin.z - 0.24 * s], [0.3 * s, this.build.height + 0.03, chin.z + 0.24 * s]]
    const surface = Tailor.twin(f.at, box, 0.0036 * s, triangles, (x, y, z) => {
      const [u, v, w] = inHead(x, y, z)
      return v < 0.02 ? 0.6 : w > 0.15 && Math.abs(u) < 0.26 && v > 0.1 && v < 0.65 ? 2.6 : 1
    }, (x, y, z, n) => y < base + 0.01 || hide(x, y, z, n) || hide(-x, y, z, [-n[0], n[1], n[2]]) || (!!hair && hair(x, y, z) < -0.045 * h && hair(-x, y, z) < -0.045 * h))
    const hollow = Tailor.hollow(f.at, 0.02 * s, 0.8)
    return this.add('skin', surface, this.skin.body(0.02), (x, y, z, n) => {
      const [u, v, w] = inHead(x, y, z), a = Math.abs(u), k = hollow(x, y, z, n), cheek = w > 0.1 ? smooth(0.12, 0.03, Math.hypot(a - 0.17, v - 0.36)) : 0
      return [k, k * mix(1, 0.9, cheek), k * mix(1, 0.88, cheek)]
    }, 0.8)
  }
  /** Coordinates in heads: chin 0, crown 1. */
  headAt = (x: number, y: number, z: number): P => { const e = this.inverse; return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]] }
  private get inverse() { return this.back ??= headFrame(this.build, this.bind).invert().elements }
  private back?: number[]

  /** Eyes and brows as small cushions let into the skin. */
  gaze(brow = 1) {
    const frame = headFrame(this.build, this.bind), at = this.head.at, h = this.m.head, warp = low(this.face), wide = 1 + 0.9 * Math.max(0, 0.3 - (this.face.age ?? 0.4))
    const cushion = (rim: number[][], middle: number[][], sink: number, rise: number): Surface => {
      const lay = ([x, y, z]: number[], d: number) => {
        const p = new Vector3(x, warp(y), z).applyMatrix4(frame)
        for (let i = 0; i < 6; i++) p.z -= at(p.x, p.y, p.z) * 0.9
        return [p.x, p.y, p.z + d * h]
      }
      const position = [...rim.map(p => lay(p, -sink)), ...middle.map(p => lay(p, rise))], n = rim.length, k = middle.length, index: number[] = []
      // the rim runs round the row in the middle
      const nearest = rim.map(p => middle.reduce((b, q, i) => Math.abs(q[0] - p[0]) < Math.abs(middle[b][0] - p[0]) ? i : b, 0))
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = n + nearest[i], b = n + nearest[j]
        index.push(i, j, a); if (a !== b) index.push(j, b, a)
      }
      void k
      const flat = position.flat()
      return { position: flat, index, normal: normals(flat, index) }
    }
    const mouth: Surface[] = []
    const both = (material: string, rim: number[][], middle: number[][], sink: number, rise: number, colour: readonly number[]) => {
      for (const o of [1, -1]) {
        const flip = (p: number[]) => [p[0] * o, p[1], p[2]], side = cushion((o === 1 ? rim : rim.toReversed()).map(flip), middle.map(flip), sink, rise)
        this.add(material, side, this.skin.only('head'), () => colour, 0)
      }
    }
    if (!this.face.shut) both('skin', [[0.08, 0.487], [0.108, 0.474], [0.15, 0.47], [0.2, 0.486], [0.165, 0.512], [0.12, 0.515]].map(([x, y]) => [0.14 + (x - 0.14) * wide, 0.493 + (y - 0.493) * wide * wide, 0.5]), [[0.115, 0.494, 0.5], [0.16, 0.492, 0.5]], 0.004, 0.012, [0.1, 0.075, 0.07])
    // lips: the upper with its bow, the lower fuller
    const lip = this.face.lips ?? 1, tint = [0.8, 0.5, 0.46]
    both2(cushion([[-0.1, 0.19], [-0.05, 0.184], [0, 0.182], [0.05, 0.184], [0.1, 0.19], [0.04, 0.19 + 0.032 * lip], [0, 0.19 + 0.024 * lip], [-0.04, 0.19 + 0.032 * lip]].map(p => [...p, 0.5]), [[-0.035, 0.2, 0.5], [0.035, 0.2, 0.5]], 0.006, 0.014))
    both2(cushion([[-0.095, 0.188], [-0.045, 0.188 - 0.04 * lip], [0.045, 0.188 - 0.04 * lip], [0.095, 0.188], [0.03, 0.181], [-0.03, 0.181]].map(p => [...p, 0.5]), [[-0.035, 0.168, 0.5], [0.035, 0.168, 0.5]], 0.006, 0.016))
    function both2(s: Surface) { mouth.push(s) }
    for (const s of mouth) this.add('skin', s, this.skin.only('head'), () => tint, 0)
    if (brow) both('hair', [[0.05, 0.578], [0.14, 0.598], [0.25, 0.568], [0.15, 0.628], [0.06, 0.612]].map(p => [...p, 0.5]), [[0.09, 0.602, 0.5], [0.17, 0.606, 0.5]], 0.008, 0.014 * brow, [0.9, 0.9, 0.9])
  }

  /** Cloth as few triangles, darker in its folds. */
  cloth(material: string, g: Grid, triangles: number, skin: Skin, hidden?: Hidden, waist?: number) {
    const hollow = Tailor.hollow(g.at, 0.05 * this.s, 0.5), full = g.surface()
    return this.add(material, simplify(hidden ? bare(full, hidden) : full, triangles, waist === undefined ? undefined : (_x, y) => Math.abs(y - waist) < 0.05 * this.s ? 3 : 1), skin, grey(hollow))
  }
  /** A hanging cloth as a thin shell; both sides have the same faces, so they cannot cross. */
  shell(material: string, c: Cloth, triangles: number, skin: Skin, thick: number, shade: Field) {
    const flat = [...c.p], fine: Surface = { position: flat, index: c.index, normal: normals(flat, c.index) }, one = simplify(fine, triangles / 2 - 20), n = one.position.length / 3, normal = normals(one.position, one.index)
    const position = [...one.position, ...one.position.map((x, i) => x - normal[i] * thick * this.s)], index = [...one.index], rim = new Map<string, number[]>()
    for (let t = 0; t < one.index.length; t += 3) {
      const [a, b, d] = one.index.slice(t, t + 3)
      index.push(a + n, d + n, b + n)
      for (const [p, q] of [[a, b], [b, d], [d, a]]) if (!rim.delete(q + ',' + p)) rim.set(p + ',' + q, [p, q])
    }
    for (const [p, q] of rim.values()) index.push(q, p, p + n, q, p + n, q + n)
    const hollow = Tailor.hollow(shade, 0.05 * this.s, 0.55)
    return this.add(material, { position, index, normal: [...normal, ...normal.map(x => -x)] }, skin, grey((x, y, z, n) => hollow(x, y, z, n)), 1)
  }
  /** Any solid of its own; the box is given in metres. */
  solidPart(material: string, at: Field, box: [P, P], cell: number, triangles: number, skin: Skin, hidden?: Hidden, tone?: Shade, care?: Field) {
    const g = new Grid([...box[0]], [...box[1]], cell).add(at), full = g.surface()
    return this.add(material, simplify(hidden ? bare(full, hidden) : full, triangles, care), skin, grey(tone ?? Tailor.hollow(at, cell * 5, 0.6)))
  }
  /** A bolt of cloth lying along x in the frame of a bone. */
  bolt(material: string, frame: Matrix4, long: number, high: number, deep: number, skin: Skin, tint: readonly number[], turn = 0) {
    const n = 10, position: number[] = [], index: number[] = [], p = new Vector3(), { s } = this
    for (const x of [-1, 1]) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI + turn, c = Math.cos(a), q = Math.sin(a); p.set(x * long * s * (1 - 0.04 * q), Math.sign(q) * Math.abs(q) ** 0.75 * high * s, Math.sign(c) * Math.abs(c) ** 0.6 * deep * s).applyMatrix4(frame); position.push(p.x, p.y, p.z) }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; index.push(i, i + n, j + n, i, j + n, j) }
    const side: Surface = { position, index, normal: normals(position, index) }
    this.add(material, side, skin, () => tint, 0)
    for (const o of [0, n]) { const cap: number[] = []; for (let i = 1; i < n - 1; i++) cap.push(...o ? [o, o + i + 1, o + i] : [0, i, i + 1]); const end = keep({ position, index, normal: position.map(() => 0) }, cap); end.normal = normals(end.position, end.index); this.add(material, end, skin, () => tint.map(c => c * 0.6), 0) }
  }
  /** A ring lying on a solid: belt, necklace, fillet. The profile runs over its outer side, [out, up] in metres of a person 1.75 m high. */
  ring(material: string, on: Field, frame: Matrix4, count: number, profile: number[][], skin: Skin, rise: (a: number) => number = () => 0, even = 2, tone: Shade = () => 1, limit = 0.45) {
    const { s } = this, p = new Vector3(), way = (a: number, r: number, y: number) => p.set(Math.sin(a) * r, y, Math.cos(a) * r).applyMatrix4(frame)
    let radius = Array.from({ length: count }, (_, i) => {
      const a = i / count * 2 * Math.PI
      let most = 0
      for (const [, up] of profile) { let r = 0.02 * s; for (; r < limit * s; r += 0.002 * s) { way(a, r, rise(a) * s + up * s); if (on(p.x, p.y, p.z) > 0) break } most = Math.max(most, r) }
      return most
    })
    for (let k = 0; k < even; k++) radius = radius.map((r, i) => Math.max(r, (radius[(i + 1) % count] + 2 * r + radius[(i + count - 1) % count]) / 4))
    const position: number[] = [], index: number[] = [], m = profile.length
    for (let i = 0; i < count; i++) for (const [out, up] of profile) { const a = i / count * 2 * Math.PI; way(a, radius[i] + out * s, (rise(a) + up) * s); position.push(p.x, p.y, p.z) }
    for (let i = 0; i < count; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = (i + 1) % count * m + k; index.push(a, a + 1, b + 1, a, b + 1, b) }
    return this.add(material, { position, index, normal: normals(position, index) }, skin, grey(tone), 0)
  }
  /** Two small ears. */
  ears() {
    const q = new Sculpt(headFrame(this.build, this.bind)), c = origin(this.bind.head), { s } = this
    q.egg(0, [0.325, 0.455, -0.055], [0.026, 0.1, 0.062], [14, 28, -6]).egg(0.02, [0.312, 0.36, -0.025], [0.02, 0.035, 0.026]).egg(-0.015, [0.352, 0.465, -0.045], [0.016, 0.055, 0.03], [14, 28, -6])
    const surface = Tailor.twin(q.at, [[0, c.y - 0.08 * s, c.z - 0.12 * s], [0.13 * s, c.y + 0.15 * s, c.z + 0.08 * s]], 0.0032 * s, 48, () => 1)
    return this.add('skin', surface, this.skin.only('head'), grey((_x, _y, _z, n) => 0.75 + 0.2 * Math.abs(n[0])))
  }
  /** Hand and forearm; with a sleeve of `sleeve` metres from the middle of the body, all of the arm that it leaves bare. */
  hand(side: Side, hidden: Hidden, triangles: number, sleeve = 0) {
    const { s } = this, curl = this.who.hold?.[side]?.curl ?? 0.35, f = hand(this.build, this.bind, side, 0.01, curl * 1.1)
    arm(this.build, this.bind, side, f)
    const w = origin(this.bind[`hand_${side}`]), r = 0.21 * s, lo = w.clone().subScalar(r), hi = w.clone().addScalar(r), box = new Vector3()
    if (sleeve) for (const p of [origin(this.bind[`arm_${side}`]), origin(this.bind[`forearm_${side}`])]) { lo.min(box.copy(p).subScalar(0.1 * s)); hi.max(box.copy(p).addScalar(0.1 * s)) }
    const top = origin(this.bind[`arm_${side}`]), way = origin(this.bind[`forearm_${side}`]).sub(top).normalize(), end = sleeve * s - Math.abs(top.x) - 0.05 * s
    const g = new Grid(lo.toArray(), hi.toArray(), 0.0042 * s).add(f.at), mesh = bare(g.surface(), (x, y, z, n) => (sleeve ? box.set(x, y, z).sub(top).dot(way) < end : false) || hidden(x, y, z, n))
    return this.add('skin', simplify(mesh, triangles, (x, y, z) => box.set(x, y, z).distanceTo(w) < 0.1 * s ? 1.6 : 1, 0.35), this.skin.limb(side), grey(Tailor.hollow(f.at, 0.014 * s)))
  }
}
