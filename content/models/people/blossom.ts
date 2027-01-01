// Orchids of the priests of Nath-Horthath: five petals and a lip, each a thin closed leaf.
import { Matrix4, Quaternion, Vector3 } from 'three'
import { headFrame } from './anatomy.ts'
import type { Surface } from './grid.ts'
import type { Tailor } from './tailor.ts'

/** A leaf from its root to its tip, bent backwards. */
function petal(out: Surface, colour: number[], at: Matrix4, long: number, wide: number, bend: number, tint: number[], base: number[], plain = false) {
  const start = out.position.length / 3, normal = new Vector3()
  // broad ones are round and hollow, narrow ones a plain lance
  const points = plain ? [[0, 0, 0], [wide, long * 0.6, bend * 0.35], [0, long, bend], [-wide, long * 0.6, bend * 0.35]]
    : [[0, 0, 0], [wide * 0.95, long * 0.4, bend * 0.25], [wide * 0.8, long * 0.85, bend * 0.8], [0, long, bend], [-wide * 0.8, long * 0.85, bend * 0.8], [-wide * 0.95, long * 0.4, bend * 0.25], [0, long * 0.5, bend * 0.1 + wide * 0.3]]
  for (const [side, z] of [[1, 0], [-1, -0.0018]]) points.forEach(([x, y, d], i) => {
    const p = new Vector3(x, y, d + z).applyMatrix4(at)
    normal.set(x / wide * 0.45, (y / long - 0.5) * 0.4, 1).multiplyScalar(side).transformDirection(at)
    out.position.push(p.x, p.y, p.z); out.normal.push(normal.x, normal.y, normal.z); colour.push(...(i === 0 || i === 6 ? base : tint))
  })
  const n = points.length
  for (const [a, b, c] of plain ? [[0, 1, 2], [0, 2, 3]] : [0, 1, 2, 3, 4, 5].map(i => [i, (i + 1) % 6, 6])) out.index.push(start + a, start + b, start + c, start + n + a, start + n + c, start + n + b)
}
export function flower(out: Surface, colour: number[], at: Matrix4, size: number, tint: number[], deep: number[]) {
  const turn = (deg: number, tip = 0) => at.clone().multiply(new Matrix4().makeRotationZ(deg * Math.PI / 180)).multiply(new Matrix4().makeRotationX(tip))
  for (const [deg, wide] of [[82, 0.42], [-82, 0.42]]) petal(out, colour, turn(deg), size, size * wide, -size * 0.12, tint, tint.map((x, i) => (x + deep[i]) / 2))
  for (const deg of [0, 142, -142]) petal(out, colour, turn(deg), size * 0.95, size * 0.27, -size * 0.2, tint, tint, true)
  petal(out, colour, turn(180, 0.9), size * 0.5, size * 0.17, size * 0.12, deep, [0.9, 0.62, 0.15], true)
}
/** A wreath of flowers about the head, pink and white in turn. */
export function wreath(t: Tailor, count: number) {
  const frame = headFrame(t.build, t.bind), out: Surface = { position: [], normal: [], index: [] }, colour: number[] = [], unit = 1 / t.m.head
  for (let i = 0; i < count; i++) {
    const row = i % 3, a = i / count * 2 * Math.PI + 0.2, up = [0.02, 0.13, 0.06][row], r = [1, 0.9, 1.02][row], p = new Vector3(Math.sin(a) * 0.42 * r, 0.86 + up - 0.05 * Math.cos(a), Math.cos(a) * 0.48 * r - 0.07)
    const face = new Vector3(Math.sin(a), 0.35 + 0.4 * (row === 1 ? 1 : 0), Math.cos(a) + 0.12).normalize(), q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), face).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.sin(i * 7.3) * 0.7))
    const pink = i % 2 === 0, at = frame.clone().multiply(new Matrix4().compose(p, q, new Vector3(unit, unit, unit)))
    flower(out, colour, at, (0.057 + 0.008 * Math.sin(i * 4.1)) * t.s, pink ? [0.86, 0.36, 0.62] : [0.95, 0.9, 0.9], pink ? [0.6, 0.06, 0.3] : [0.85, 0.35, 0.55])
  }
  // colours follow the vertices, not the place
  let next = 0
  t.parts.push({ material: 'blossom', surface: out, skin: t.skin.only('head'), colour: () => { const c = colour.slice(next * 3, next * 3 + 3); next++; return c } })
}
