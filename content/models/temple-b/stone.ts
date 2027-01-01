import { Document, NodeIO } from '@gltf-transform/core'
import { shade } from './occlusion.ts'
import { Color, ShapeUtils, Vector2, Vector3 } from 'three'

export type P = [number, number, number]
export type XY = [number, number]
export const { sin, cos, PI, hypot } = Math
export const tau = 2 * PI
export const seq = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i))
export const sides = [-1, 1]
export const radial = (a: number, r: number, y: number): P => [sin(a) * r, y, cos(a) * r]
export const unit = (x: number, y: number, z: number): P => new Vector3(x, y, z).normalize().toArray()

const palette = {
  marble: [0xffefda, 0, .43],
  'marble-shade': [0xdabfa1, 0, .51],
  turquoise: [0x13a4ad, .04, .35],
  tile: [0x07949f, .03, .33],
  gold: [0xffca56, .22, .35],
  bronze: [0xd08a3a, .41, .35],
  floor: [0xffead0, 0, .24],
}
export type Mat = keyof typeof palette
const doc = new Document()
const scene = doc.createScene('Nath-Horthath')
const buffer = doc.createBuffer()
const materials = new Map(Object.entries(palette).map(([name, [rgb, metal, rough]]) => [
  name, doc.createMaterial(name).setBaseColorFactor([...new Color(rgb).toArray() as P, 1])
    .setMetallicFactor(metal).setRoughnessFactor(rough)
]))

class Surface {
  pos: number[] = []
  normal: number[] = []
  tone: number[] = []
  index: number[] = []
  vertices = new Map<string, number>()
  vertex(p: P, n: P, shade: number) {
    const t = Math.round(shade * 255)
    const key = [...p, ...n].map(x => Math.round(x * 1e6)).join() + '/' + t
    let i = this.vertices.get(key)
    if (i === undefined) {
      i = this.pos.length / 3
      this.vertices.set(key, i)
      this.pos.push(...p)
      this.normal.push(...n)
      this.tone.push(t, t, t)
    }
    return i
  }
}

// Outside the cornice on the north, outside the first nosing on the south.
const centreZ = (-25.57 + 25.322) / 2
let batch: Map<Mat, Surface>
export type Placement = [number, number, number, number?, string?]
export function part(name: string, sculpt: () => void, placements: Placement[] = [[0, 0, 0]]) {
  batch = new Map()
  sculpt()
  const mesh = doc.createMesh(name)
  let cost = 0
  for (const [mat, s] of batch) {
    const vec = () => doc.createAccessor().setType('VEC3').setBuffer(buffer)
    const indices = s.pos.length / 3 < 65536 ? Uint16Array : Uint32Array
    mesh.addPrimitive(doc.createPrimitive().setMaterial(materials.get(mat)!)
      .setAttribute('POSITION', vec().setArray(new Float32Array(s.pos)))
      .setAttribute('NORMAL', vec().setArray(new Float32Array(s.normal)))
      .setAttribute('COLOR_0', vec().setArray(new Uint8Array(s.tone)).setNormalized(true))
      .setIndices(doc.createAccessor().setBuffer(buffer).setType('SCALAR').setArray(new indices(s.index))))
    cost += s.index.length / 3
  }
  for (const [x, y, z, a = 0, label] of placements) {
    scene.addChild(doc.createNode(label ?? name).setMesh(mesh)
      .setTranslation([x, y, z - centreZ]).setRotation([0, sin(a / 2), 0, cos(a / 2)]))
  }
  console.log(name, cost, 'x', placements.length, '=', cost * placements.length)
}
export function write() {
  shade(doc)
  return new NodeIO().write(import.meta.dirname + '/model.glb', doc)
}

let reverse = false
export function mirrorZ(build: () => void) {
  reverse = true
  build()
  reverse = false
}

export function face(mat: Mat, points: P[], tone: number | number[] = 1, normals?: P[]) {
  if (reverse) points = points.map(([x, y, z]): P => [x, y, -z]).reverse()
  if (!batch.has(mat)) batch.set(mat, new Surface())
  const s = batch.get(mat)!
  const [a, b, c] = points
  const ab = new Vector3().subVectors(new Vector3(...b), new Vector3(...a))
  const normal = ab.cross(new Vector3().subVectors(new Vector3(...c), new Vector3(...a))).normalize().toArray()
  const v = points.map((p, i) => s.vertex(p, normals ? normals[i] : normal, typeof tone === 'number' ? tone : tone[i]))
  s.index.push(v[0], v[1], v[2])
  if (v.length === 4) s.index.push(v[0], v[2], v[3])
}

export function join(m: Mat, lo: P[], hi: P[], t = 1, loop = true) {
  for (let i = 0; i < lo.length - (loop ? 0 : 1); i++) {
    const j = (i + 1) % lo.length
    face(m, [lo[i], lo[j], hi[j], hi[i]], t)
  }
}

export const rect = (x: number, y: number, z: number, w: number, d: number): P[] =>
  [[x - w, y, z + d], [x + w, y, z + d], [x + w, y, z - d], [x - w, y, z - d]]
export function fill(m: Mat, path: XY[], map: (x: number, y: number) => P, flip = false, t = 1) {
  const path2 = path.map(([x, y]) => new Vector2(x, y))
  const points = path.map(([x, y]) => map(x, y))
  for (const [i, j, k] of ShapeUtils.triangulateShape(path2, [])) {
    face(m, [points[i], points[flip ? k : j], points[flip ? j : k]], t)
  }
}

// Material and shade belong to the strip ending at this point.
export type Profile = [u: number, v: number, material?: Mat, shade?: number][]
export function turn(n: number, profile: Profile, z = 0, x = 0) {
  const point = (a: number, r: number, y: number): P => [x + sin(a) * r, y, z + cos(a) * r]
  for (let k = 1; k < profile.length; k++) {
    const [r, y] = profile[k - 1], [R, Y, m = 'marble', t = 1] = profile[k]
    const main = unit(Y - y, r - R, 0)
    const blend = (start: number) => {
      const [a, b] = profile[start], [c, d] = profile[start + 1]
      const next = unit(d - b, a - c, 0)
      if (next[0] * main[0] + next[1] * main[1] < .55) return main
      return unit(next[0] + main[0], next[1] + main[1], 0)
    }
    const top = k + 1 < profile.length ? blend(k) : main
    const base = k > 1 ? blend(k - 2) : main
    const axisNormal = (v: P, u: number): P => [v[0] * sin(u), v[1], v[0] * cos(u)]
    for (let i = 0; i < n; i++) {
      const a = i * tau / n, b = (i + 1) * tau / n
      const p = [point(a, r, y), point(b, r, y), point(b, R, Y), point(a, R, Y)]
      const normals = [axisNormal(base, a), axisNormal(base, b), axisNormal(top, b), axisNormal(top, a)]
      if (!r) { p.splice(1, 1); normals.splice(1, 1) }
      if (!R) { p.pop(); normals.pop() }
      face(m, p, t, normals)
    }
  }
}

export function courses(profile: Profile, contour: (r: number, y: number) => P[], loop = true) {
  const first = contour(profile[0][0], profile[0][1])
  // Split long mouldings on common stations to avoid sliver triangles.
  const counts = first.map(([x, y, z], i) => {
    const [X, Y, Z] = first[(i + 1) % first.length]
    return Math.ceil(hypot(X - x, Y - y, Z - z) / 3)
  })
  const row = (r: number, h: number) => {
    const corners = contour(r, h)
    return corners.flatMap(([x, y, z], i) => {
      const [X, Y, Z] = corners[(i + 1) % corners.length]
      const n = !loop && i === corners.length - 1 ? 1 : counts[i]
      return seq<P>(n, j => [x + (X - x) * j / n, y + (Y - y) * j / n, z + (Z - z) * j / n])
    })
  }
  let last = row(profile[0][0], profile[0][1])
  for (const [r, y, mat = 'marble', t = 1] of profile.slice(1)) {
    const next = row(r, y)
    join(mat, last, next, t, loop)
    last = next
  }
}
