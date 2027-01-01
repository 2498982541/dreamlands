// Plain closed solids for walking: decks, steps, bulwarks up to the rail, benches, mast.
import { type Hull } from './hull.ts'
import { Shape, add, box, steps, sweep, tau, type P, type V } from './kit.ts'

export interface Walk {
  hull: Hull; wall: number; rail: number
  /** Decks as height and reach in z. */
  floors: { y: number; from: number; to: number }[]
  /** Openings of the rail, where the bulwark ends at the sheer. */
  gate: readonly [number, number]
  boxes: [V, V][]; mast: { z: number; radius: number; top: number }; rowers: { from: number; to: number; inner: number; y: number }[]
}

export function collider({ hull, wall, rail, floors, gate, boxes, mast, rowers }: Walk) {
  const shape = new Shape()
  const prism = (line: P[], low: number, high: number) => {
    const at = (y: number) => ([x, z]: P): V => [x, y, z]
    shape.plate('wood', line, at(high), 1, true).plate('wood', line, at(low), 1)
    shape.grid('wood', [line.map(at(low)), line.map(at(high))].map(r => r.toReversed()), { closed: true })
  }
  for (const { y, from, to } of floors) {
    const zs = steps(from, to, Math.max(3, Math.round((to - from) / 2.5))), edge = zs.map((z): P => [Math.max(0.05, hull.half(z, y) - wall + 0.05), z])
    prism([...edge, ...edge.toReversed().map(([x, z]): P => [-x, z])], y - 0.3, y)
  }
  for (const [a, b] of boxes) shape.add(box('wood', a, b))
  prism(steps(0, 7, 7).map((i): P => [mast.radius * Math.cos(i / 8 * tau), mast.z + mast.radius * Math.sin(i / 8 * tau)]), floors[0].y - 0.1, mast.top)
  for (const { from, to, inner, y } of rowers) for (const s of [1, -1]) {
    const outer = hull.half((from + to) / 2, y) - wall + 0.05
    shape.add(box('wood', [s > 0 ? inner : -outer, floors[0].y - 0.05, from], [s > 0 ? outer : -inner, y, to]))
  }
  const first = floors.reduce((a, f) => Math.min(a, f.from), 0), last = floors.reduce((a, f) => Math.max(a, f.to), 0)
  const low = Math.min(...floors.map(f => f.y)) - 0.2
  for (const [from, to, up] of [[first - 0.3, gate[0], rail], [...gate, 0], [gate[1], last + 0.3, rail]] as const) for (const s of [1, -1]) {
    const path = steps(from, to, Math.max(1, Math.round((to - from) / 1.8))), heads = path.map(z => hull.sheer(z))
    shape.add(sweep('wood', heads.map((h): V => add([s * h.half, h.sheer[1], h.sheer[0]], [s * h.normal[0], 0, h.normal[2]], -wall / 2)), i => {
      const { sheer } = heads[i], half = wall / 2 + 0.05, bottom = low - sheer[1]
      return [[half, up], [-half, up], [-half, bottom], [half, bottom]]
    }, () => [1, 0, 0]))
  }
  // Both ends, where the bulwarks do not quite meet.
  for (const [z, s] of [[first, -1], [last, 1]] as const) { const h = hull.sheer(z); shape.add(box('wood', [-h.half, low, Math.min(z, z + s * 0.3)], [h.half, h.sheer[1] + rail, Math.max(z, z + s * 0.3)])) }
  return shape
}
