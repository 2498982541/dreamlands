// node models/sentinel/opus/build.ts [grid step in metres] [out.glb]
import { Document, NodeIO } from '@gltf-transform/core'
import { MeshoptSimplifier } from 'meshoptimizer'
import { contour, plates } from './contour.ts'
import { HEAD_X, at, evaluate, type Part } from './field.ts'
import { ops } from './figure.ts'
import { inMitre, mitre } from './mitre.ts'
import { bed, place, solid, type Place } from './rock.ts'

const step = Number(process.argv[2] ?? 2.2), out = process.argv[3] ?? new URL('model.glb', import.meta.url).pathname
const CREASE = Math.cos(16 * Math.PI / 180)
/** Triangles for the body, for both heads, for each hand. The mitres add 11,000. */
const SHARE: Record<Part, number> = { body: 172_000, heads: 46_000, 'hand-right': 15_000, 'hand-left': 14_000 }

const clock = performance.now(), say = (what: string) => console.log(((performance.now() - clock) / 1000).toFixed(1) + ' s', what)

let { position, index } = await contour(step)
say(`carved: ${index.length / 3} triangles`)

// Drop loose crumbs, and the skulls inside the mitres.
{
  const root = Uint32Array.from({ length: position.length / 3 }, (_, i) => i)
  const find = (i: number) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i }
  for (let t = 0; t < index.length; t += 3) { root[find(index[t])] = find(index[t + 1]); root[find(index[t + 1])] = find(index[t + 2]) }
  const size = new Map<number, number>()
  for (const v of index) size.set(find(v), (size.get(find(v)) ?? 0) + 1)
  const hidden = (v: number) => inMitre(position[v * 3], position[v * 3 + 1], position[v * 3 + 2])
  index = index.filter((_, i) => {
    const t = i - i % 3
    return size.get(find(index[t]))! > 1500 && !(hidden(index[t]) && hidden(index[t + 1]) && hidden(index[t + 2]))
  })
}

// Which part, by the limb that rules there.
const cells = new Map<string, Place>()
const local = (x: number, y: number, z: number) => {
  const c = [x, y, z].map(v => Math.floor(v / 32)), key = c.join()
  if (!cells.has(key)) cells.set(key, place(ops, plates, c[0] * 32 + 16, c[1] * 32 + 16, c[2] * 32 + 16, 46))
  return cells.get(key)!
}
const partOf = (v: number, p: Float32Array): Part => {
  const [x, y, z] = [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]]
  evaluate(local(x, y, z).ops, x, y, z)
  return at.part
}

// Simplify part by part with the others held still, then once over all of it, which also clears the seams.
await MeshoptSimplifier.ready
{
  const part = Array.from({ length: position.length / 3 }, (_, v) => partOf(v, position))
  const lessen = (from: Uint32Array, count: number, lock: Uint8Array | null) =>
    MeshoptSimplifier.simplifyWithAttributes(from, position, 3, position, 3, [0, 0, 0], lock, Math.min(count * 3, from.length), 5, ['ErrorAbsolute', 'RegularizeLight'])
  for (const name of Object.keys(SHARE) as Part[]) {
    const touches = (i: number) => { const t = i - i % 3; return part[index[t]] === name || part[index[t + 1]] === name || part[index[t + 2]] === name }
    const own = index.filter((_, i) => touches(i)), rest = index.filter((_, i) => !touches(i))
    const [less, error] = lessen(own, Math.round(SHARE[name] * 1.05), Uint8Array.from(part, p => p === name ? 0 : 1))
    say(`${name}: ${own.length / 3} -> ${less.length / 3}, error ${error.toFixed(2)} m`)
    index = new Uint32Array(rest.length + less.length)
    index.set(rest); index.set(less, rest.length)
  }
  index = new Uint32Array(lessen(index, Object.values(SHARE).reduce((a, b) => a + b), null)[0])
}

interface Shell { position: number[]; index: number[]; normal: number[]; colour: number[]; from: number[] }
/** Splits vertices along edges sharper than CREASE and gives every smooth patch its own normal. */
function crease(p: ArrayLike<number>, idx: ArrayLike<number>): Shell {
  const faces = idx.length / 3, normal = new Float64Array(faces * 3), weight = new Float64Array(idx.length)
  const at3 = (v: number) => [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]]
  for (let f = 0; f < faces; f++) {
    const c = [0, 1, 2].map(k => at3(idx[f * 3 + k]))
    const e = [0, 1, 2].map(k => c[(k + 1) % 3].map((v, a) => v - c[k][a])), l = e.map(v => Math.hypot(...v) || 1e-9)
    const n = [e[0][1] * e[1][2] - e[0][2] * e[1][1], e[0][2] * e[1][0] - e[0][0] * e[1][2], e[0][0] * e[1][1] - e[0][1] * e[1][0]], s = Math.hypot(...n) || 1e-9
    for (let a = 0; a < 3; a++) normal[f * 3 + a] = n[a] / s
    for (let k = 0; k < 3; k++) weight[f * 3 + k] = Math.acos(Math.max(-1, Math.min(1, -(e[k][0] * e[(k + 2) % 3][0] + e[k][1] * e[(k + 2) % 3][1] + e[k][2] * e[(k + 2) % 3][2]) / l[k] / l[(k + 2) % 3]))) * Math.sqrt(s)
  }
  const corners = new Map<number, number[]>()
  for (let c = 0; c < idx.length; c++) { const list = corners.get(idx[c]); if (list) list.push(c); else corners.set(idx[c], [c]) }
  const shell: Shell = { position: [], index: new Array(idx.length), normal: [], colour: [], from: [] }
  for (const [v, list] of corners) {
    // The largest faces found the patches; every other face joins the first patch it nearly lies in.
    const patches: { sum: number[]; corners: number[] }[] = []
    for (const c of list.sort((a, b) => weight[b] - weight[a])) {
      const f = (c - c % 3), n = [normal[f], normal[f + 1], normal[f + 2]]
      let patch = patches.find(({ sum }) => (sum[0] * n[0] + sum[1] * n[1] + sum[2] * n[2]) > CREASE * Math.hypot(...sum))
      if (!patch) patches.push(patch = { sum: [0, 0, 0], corners: [] })
      for (let a = 0; a < 3; a++) patch.sum[a] += n[a] * weight[c]
      patch.corners.push(c)
    }
    for (const { sum, corners } of patches) {
      const l = Math.hypot(...sum) || 1
      for (const c of corners) shell.index[c] = shell.from.length
      shell.from.push(v); shell.position.push(...at3(v)); shell.normal.push(sum[0] / l, sum[1] / l, sum[2] / l)
    }
  }
  return shell
}

/** Near-black onyx: beds of slightly different grey, dark where the rock closes in, pale where weather lies on the treads and edges. */
function tint(shell: Shell) {
  for (let i = 0; i < shell.position.length; i += 3) {
    const [x, y, z] = shell.position.slice(i, i + 3), [a, b, c] = shell.normal.slice(i, i + 3), s = bed(x, y, z)
    let open = 0
    for (const r of [5, 14, 34]) open += Math.max(0, Math.min(1, solid(local(x + a * r, y + b * r, z + c * r), x + a * r, y + b * r, z + c * r) / r)) / 3
    const vein = Math.sin(s / 7.3 + 1.7 * Math.sin(s / 23)), weather = Math.max(0, Math.min(1, (b - 0.1) / 0.6)) * open
    const v = 0.1 + 0.42 * open ** 1.6 + 0.4 * weather + 0.04 * vein
    shell.colour.push(v * 0.97, v * 0.985, v)
  }
}

const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('sentinel')
const onyx = doc.createMaterial('onyx').setBaseColorFactor([0.15, 0.15, 0.163, 1]).setMetallicFactor(0).setRoughnessFactor(0.55)
function emit(name: string, shell: Shell) {
  const data = (type: 'VEC3' | 'SCALAR', array: Float32Array<ArrayBuffer> | Uint32Array<ArrayBuffer>) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer)
  const primitive = doc.createPrimitive().setMaterial(onyx).setIndices(data('SCALAR', new Uint32Array(shell.index)))
    .setAttribute('POSITION', data('VEC3', new Float32Array(shell.position))).setAttribute('NORMAL', data('VEC3', new Float32Array(shell.normal)))
    .setAttribute('COLOR_0', data('VEC3', new Float32Array(shell.colour)))
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive)))
}

const whole = crease(position, index)
tint(whole)
const crowns = [-1, 1].map(side => { const m = mitre(side); const s = crease(m.position, m.index); tint(s); return s })
for (const name of Object.keys(SHARE) as Part[]) {
  const shell: Shell = { position: [], index: [], normal: [], colour: [], from: [] }, to = new Map<number, number>()
  const take = (from: Shell, v: number) => {
    shell.index.push(to.get(v) ?? shell.position.length / 3)
    if (to.has(v)) return
    to.set(v, shell.position.length / 3)
    for (const key of ['position', 'normal', 'colour'] as const) shell[key].push(...from[key].slice(v * 3, v * 3 + 3))
  }
  for (let t = 0; t < whole.index.length; t += 3) if (partOf(whole.from[whole.index[t]], position) === name) for (let k = 0; k < 3; k++) take(whole, whole.index[t + k])
  if (name === 'heads') for (const crown of crowns) { to.clear(); for (const v of crown.index) take(crown, v) }
  emit(name, shell)
  say(`${name}: ${shell.index.length / 3} triangles, ${shell.position.length / 3} vertices`)
}
await new NodeIO().write(out, doc)
say(`${out}, mitres at ±${HEAD_X} m`)
