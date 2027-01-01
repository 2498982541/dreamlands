// node content/models/dreamer/build.ts [out.glb]
import { Matrix4, Vector3 } from 'three'
import { origin, sides, type Bone, type P } from '../people/figure.ts'
import { four, Writer, type Part } from '../people/glb.ts'
import type { Surface } from '../people/grid.ts'
import type { Skin } from '../people/skin.ts'
import { smooth } from '../people/sdf.ts'
import { Tailor } from '../people/tailor.ts'
import { ARMHOLE, boots, clasp, cloak, cloakMesh, gear, hood, limbs, short, sleeve } from './garb.ts'
import { bones, build, dressed, parents, solved, type Drape, type Limb } from './rig.ts'

const palette = { wool: [0.13, 0.155, 0.21], hem: [0.3, 0.32, 0.36], lining: [0.075, 0.075, 0.1], shadow: [0.004, 0.004, 0.006], leather: [0.12, 0.06, 0.035], metal: [0.7, 0.6, 0.4] }
const [path = 'build/models/dreamer.glb'] = process.argv.slice(2), t = new Tailor({ build, dressed }, { age: 0.5 }), { s } = t

const gown = t.gown({ long: 0.88, wide: 0.32, span: 0.3, sleeve: 0.2, neck: [0.09, 0.08, 0.03] }, { at: 0.47, gap: 0.01 }, 1.35, 2)
const hem = gown.p.reduce((low, y, i) => i % 3 === 1 ? Math.min(low, y) : low, 9), tunic = t.cast([gown], hem).change((d, x, y, z) => y > 1.12 ? Math.max(d + smooth(0.055, 0.01, z) * (0.014 * smooth(1.32, 1.44, y) + 0.016 * smooth(0.14, 0.2, Math.abs(x)) * smooth(1.2, 1.3, y)), Math.abs(x) - ARMHOLE) : d), waist = origin(t.bind.arm_L).y + 0.054 * s - 0.47 * s
t.cloth('lining', tunic, 700, short(t.skin.gown(0.02)), undefined, waist)
limbs(t, tunic, hem); boots(t)
const before = t.parts.length
const packed = gear(t, tunic, waist)
t.solid.add(tunic.at)
for (const [side] of sides) t.solid.add(sleeve(t, side))
for (const { surface } of t.parts.slice(before)) t.solid.sheet(surface.position, surface.index, 0.013)
const wool = cloak(t), over = cloakMesh(wool), under = t.grid(0.008).add(tunic.at).sheet(wool.c.p, wool.c.index, 0.008), body = t.parts.map(p => ({ ...p, skin: p.skin! }))
clasp(t, under.at)
const parts: Part[] = [...body, ...t.parts.slice(body.length), ...over, ...hood(t)]

/** Round limbs as thick as what is worn on them, for the cloak to lie on. */
const points = (keep: (bone: string) => boolean) => body.flatMap(p => Array.from({ length: p.surface.position.length / 3 }, (_, i) => new Vector3(...p.surface.position.slice(i * 3, i * 3 + 3))).flatMap(at => { const [[bone]] = [...four(p.skin(at.x, at.y, at.z))].sort((a, b) => b[1] - a[1]); return keep(bone) ? [at] : [] }))
const wide = (bone: Bone, a: Vector3, b: Vector3, arm = false): Limb => {
  const way = b.clone().sub(a), l = way.length(), p = new Vector3(), most = [0.02, 0.02], own = points(k => k === bone)
  for (const half of [0, 1]) { const all = own.flatMap(at => { const u = p.copy(at).sub(a).dot(way) / l / l; return u > half * 0.5 - 0.1 && u < 0.6 + half * 0.5 ? [p.addScaledVector(way, -Math.max(0, Math.min(1, u))).length()] : [] }).sort((x, y) => x - y); if (all.length) most[half] = all[Math.floor(all.length * 0.95)] }
  return { bone, a, b, r1: most[0], r2: most[1], arm }
}
const worn = points(k => /hips|spine|chest|skirt|thigh/.test(k)).filter(p => p.y > hem - 0.05)
const flank = (o: number): Limb => { const r = 0.09, at = (y: number) => new Vector3(o * (worn.filter(p => p.x * o > 0 && Math.abs(p.z) < 0.07 && Math.abs(p.y - y) < 0.05).reduce((far, p) => Math.max(far, p.x * o), 0.15) - r + 0.015), y, 0.02); return { bone: 'hips', a: at(waist - 0.05), b: at(hem + 0.03), r1: r, r2: r } }
const slab = (bone: Bone, low: number, high: number): Limb[] => [-0.11, 0, 0.11].map(x => {
  // the skirt swings between these three: a little more room
  const r = 0.085, more = bone === 'skirt_back' ? 0.02 : 0, own = worn.filter(p => Math.abs(p.x - x) < 0.055 && p.z < -0.03).sort((a, b) => a.y - b.y), at = (y: number) => Math.min(...own.slice().sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y)).slice(0, 5).map(p => p.z))
  return { bone, a: new Vector3(x, high, at(high) + r), b: new Vector3(x, low, at(low) + r - more), r1: r, r2: r }
})
const j = (bone: Bone) => origin(t.bind[bone]), sole = (p: P) => new Vector3(...p)
const round: Limb[] = sides.flatMap(([side]) => {
  const [hip, knee, ankle, toes] = (['thigh', 'shin', 'foot', 'toes'] as const).map(k => j(`${k}_${side}`)), [a, b, c, d] = (['arm', 'forearm', 'hand', 'fingers'] as const).map(k => j(`${k}_${side}`)), knuckles = toes.clone().setY(0.045)
  return [wide(`thigh_${side}`, hip, knee), wide(`shin_${side}`, knee, ankle), { ...wide(`foot_${side}`, sole([ankle.x, 0.05, ankle.z - 0.045]), knuckles), r1: 0.05, r2: 0.052 }, wide(`arm_${side}`, a, b, true), wide(`forearm_${side}`, b, c, true), wide(`hand_${side}`, c, d, true)]
}).concat(slab('skirt_back', hem + 0.03, j('thigh_L').y - 0.09), slab('hips', j('thigh_L').y, j('spine').y), slab('chest', j('chest').y, j('chest').y + 0.12), packed, flank(1), flank(-1))

/** The middle of the cloth, read from its inner side. */
const inner: { surface: Surface; skin: Skin } = over[2], count = inner.surface.position.length / 3, at = (list: number[], i: number) => new Vector3(...list.slice(i * 3, i * 3 + 3)), some = Array.from({ length: count }, (_, i) => i).filter(i => i % 63 % 2 === 0)
const drape: Drape = { at: some.map(i => at(inner.surface.position, i)), up: some.map(i => at(inner.surface.position, i).setY(0).normalize()), weights: some.map(i => { const p = at(inner.surface.position, i); return four(inner.skin(p.x, p.y, p.z)).map(([b, w]) => [b, w]) }) }
const { bind, clips, facts, strides } = solved(drape, round)
console.log('cloth inside a leg, mm:', facts.join(', '))

const writer = new Writer(), total: Record<string, number> = {}
for (const p of parts) total[p.material] = (total[p.material] ?? 0) + p.surface.index.length / 3
console.log(Object.values(total).reduce((a, b) => a + b, 0), total, bones.length, 'bones')
writer.person({ name: 'dreamer', parts, palette, bind, clips, rig: { bones, parents }, turn: new Matrix4().makeRotationY(Math.PI), extras: { stride: strides } })
await writer.write(path)
