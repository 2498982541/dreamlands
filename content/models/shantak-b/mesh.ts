import { Accessor, Document, NodeIO, type GLTF, type TypedArray } from '@gltf-transform/core'
import { Matrix4, Quaternion, Vector3 } from 'three'

export const { sin, cos, PI, exp, sqrt, max, min } = Math
export const V = (x: number, y: number, z: number) => new Vector3(x, y, z)
export const seq = <T>(n: number, fn: (i: number) => T) => Array.from({ length: n }, (_, i) => fn(i))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const sat = (v: number) => max(0, min(1, v))
export function smooth(t: number) {
  t = sat(t)
  return t * t * (3 - 2 * t)
}
export const bell = (x: number) => exp(-x * x)
export function curve(rows: number[][], t: number) {
  const k = min(Math.floor(t), rows.length - 2)
  const a = rows[max(0, k - 1)], b = rows[k], c = rows[k + 1], d = rows[min(k + 2, rows.length - 1)]
  t -= k
  return b.map((v, i) => v + t * .5 * (c[i] - a[i] + t * (2 * a[i] - 5 * v + 4 * c[i] - d[i] + t * (3 * (v - c[i]) + d[i] - a[i]))))
}

const doc = new Document()
const buffer = doc.createBuffer()
const scene = doc.createScene()
doc.getRoot().setDefaultScene(scene)
const mesh = doc.createMesh('Shantak').setWeights([0]).setExtras({ targetNames: ['Mantle'] })
const skin = doc.createSkin()
const animal = doc.createNode('Shantak').setMesh(mesh).setSkin(skin)
scene.addChild(animal)
function attribute(type: GLTF.AccessorType, array: TypedArray) {
  return doc.createAccessor().setType(type).setArray(array).setBuffer(buffer)
}
const vec = (a: number[]) => attribute(Accessor.Type.VEC3, new Float32Array(a))
const bones: Joint[] = []
export type Joint = {
  id: number, p: Vector3, shift: Vector3, parent?: Joint,
  turn?: (t: number, fly: boolean) => Quaternion, move?: (t: number, fly: boolean) => Vector3
}
export function joint(name: string, p: Vector3, parent?: Joint, fold = p): Joint {
  const node = doc.createNode(name).setTranslation(p.clone().sub(parent?.p ?? new Vector3()).toArray())
  if (parent) skin.listJoints()[parent.id].addChild(node)
  else scene.addChild(node)
  const bone = { id: bones.length, p, parent, shift: fold.clone().sub(p) }
  skin.addJoint(node)
  bones.push(bone)
  return bone
}

export function anchor(name: string, p: Vector3, parent: Joint) {
  skin.listJoints()[parent.id].addChild(doc.createNode(name).setTranslation(p.sub(parent.p).toArray()))
}

export type Bind = Joint | [Joint, number][]
export function between(bones: Joint[], t: number): Bind {
  const i = Math.floor(t)
  return i === t ? bones[i] : [[bones[i], 1 + i - t], [bones[i + 1], t - i]]
}
type Point = { p: Vector3, fold: Vector3, w: [Joint, number][], light: number, n: Vector3, nf: Vector3 }
const verts: Point[] = []
export function point(p: Vector3, bind: Bind, light = 1, fold = p) {
  return verts.push({ p, fold, w: Array.isArray(bind) ? bind.filter(([, w]) => w > 0) : [[bind, 1]], light, n: new Vector3(), nf: new Vector3() }) - 1
}
export function guideNormal(i: number, n: Vector3) {
  verts[i].n.copy(n)
  verts[i].nf.copy(n)
  return i
}
export const position = (i: number, fold: boolean) => fold ? verts[i].fold : verts[i].p
export function crease(i: number, tone: number) {
  const { p, w, fold } = verts[i]
  return point(p, w, tone, fold)
}
const palette = {
  scales: [.122, .165, .19, .16, .54],
  hide: [.157, .178, .185, .03, .62],
  membrane: [.125, .131, .145, .02, .69],
  rime: [.66, .78, .86, .06, .42],
  claw: [.31, .29, .246, .06, .35],
  eye: [.103, .063, .026, .15, .19]
}
export type Mat = keyof typeof palette
const faces = new Map<Mat, number[]>()
let count = 0
export function tri(m: Mat, a: number, b: number, c: number) {
  if (!faces.has(m)) faces.set(m, [])
  faces.get(m)!.push(a, b, c)
  count++
}
export function quad(m: Mat, a: number, b: number, c: number, d: number) {
  tri(m, a, b, c)
  tri(m, a, c, d)
}
export function band(m: Mat, a: number[], b: number[]) {
  a.forEach((v, i) => {
    const j = (i + 1) % a.length
    quad(m, v, a[j], b[j], b[i])
  })
}
export function cap(m: Mat, a: number[], end: number) {
  a.forEach((v, i) => tri(m, v, a[(i + 1) % a.length], end))
}
export function part(name: string, make: () => void) {
  const start = count
  make()
  console.log(name, count - start)
}

function normals(list: number[], fold: boolean) {
  for (let i = 0; i < list.length; i += 3) {
    const vs = list.slice(i, i + 3).map(k => verts[k])
    const [a, b, c] = vs.map(v => fold ? v.fold : v.p)
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    for (const v of vs) (fold ? v.nf : v.n).add(n)
  }
}
function surfaces() {
  for (const list of faces.values()) {
    normals(list, false)
    normals(list, true)
  }
  for (const [name, list] of faces) {
    const [r, g, b, metal, rough] = palette[name]
    const mat = doc.createMaterial(name).setBaseColorFactor([r, g, b, 1]).setMetallicFactor(metal).setRoughnessFactor(rough)
    const unique = [...new Set(list)]
    const ids = new Map(unique.map((k, i) => [k, i]))
    const vs = unique.map(k => verts[k])
    const indices = new Uint16Array(list.map(i => ids.get(i)!))
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(attribute('SCALAR', indices))
      .setAttribute('POSITION', vec(vs.flatMap(v => v.p.toArray())))
      .setAttribute('NORMAL', vec(vs.flatMap(v => v.n.normalize().toArray())))
      .setAttribute('COLOR_0', attribute('VEC3', new Uint8Array(vs.flatMap(v => {
        const c = Math.round(255 * sat(v.light))
        return [c, c, c]
      }))).setNormalized(true))
    const pack = (fn: (w: [Joint, number]) => number) => vs.flatMap(v => seq(4, i => i < v.w.length ? fn(v.w[i]) : 0))
    prim.setAttribute('JOINTS_0', attribute('VEC4', new Uint8Array(pack(([j]) => j.id))))
    prim.setAttribute('WEIGHTS_0', attribute('VEC4', new Float32Array(pack(w => w[1]))))
    // The corrective shape is the residual after the wrist and rays move into place.
    const delta = vs.flatMap(v => {
      const d = v.fold.clone().sub(v.p)
      for (const [j, w] of v.w) d.addScaledVector(j.shift, -w)
      return d.toArray()
    })
    const sparse = name !== 'rime' && name !== 'membrane'
    const normalDelta = vs.flatMap(v => v.nf.normalize().sub(v.n).toArray())
    prim.addTarget(doc.createPrimitiveTarget()
      .setAttribute('POSITION', vec(delta).setSparse(sparse))
      .setAttribute('NORMAL', vec(normalDelta).setSparse(sparse)))
    mesh.addPrimitive(prim)
  }
}
function animate(fly: boolean) {
  const anim = doc.createAnimation(fly ? 'fly' : 'perched')
  const steps = fly ? 32 : 24
  const ts = seq(steps + 1, i => 2 * PI * (i % steps) / steps)
  const duration = fly ? 2.4 : 4
  const times = attribute('SCALAR', new Float32Array(seq(steps + 1, i => i * duration / steps)))
  const ends = attribute('SCALAR', new Float32Array([0, duration]))
  function track(id: number, path: 'translation' | 'rotation' | 'weights', values: number[][]) {
    const constant = values.every(row => row.every((x, i) => x === values[0][i]))
    const input = constant ? ends : times
    const data = constant ? [values[0], values[0]] : values
    const type = path === 'rotation' ? 'VEC4' : path === 'weights' ? 'SCALAR' : 'VEC3'
    const output = attribute(type, new Float32Array(data.flat()))
    const sampler = doc.createAnimationSampler().setInput(input).setOutput(output)
    anim.addSampler(sampler).addChannel(doc.createAnimationChannel().setSampler(sampler)
      .setTargetNode(id < 0 ? animal : skin.listJoints()[id]).setTargetPath(path))
  }
  track(-1, 'weights', ts.map(() => [fly ? 0 : 1]))
  for (const j of bones) {
    if (j.turn) track(j.id, 'rotation', ts.map(t => j.turn!(t, fly).toArray()))
    if (j.move || j.shift.length() || j.parent?.shift.length()) {
      const home = j.p.clone()
      if (j.parent) home.sub(j.parent.p)
      if (!fly) {
        home.add(j.shift)
        if (j.parent) home.sub(j.parent.shift)
      }
      track(j.id, 'translation', ts.map(t => j.move ? home.clone().add(j.move(t, fly)).toArray() : home.toArray()))
    }
  }
}
export async function save() {
  const inv = bones.flatMap(j => new Matrix4().makeTranslation(j.p.clone().negate()).toArray())
  skin.setInverseBindMatrices(attribute('MAT4', new Float32Array(inv))).setSkeleton(skin.listJoints()[0])
  surfaces()
  animate(true)
  animate(false)
  console.log('Total', count, 'triangles,', bones.length, 'joints')
  await new NodeIO().write(new URL('model.glb', import.meta.url).pathname, doc)
}
