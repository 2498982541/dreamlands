// Left leaf of the great door. Origin on the hinge at floor level; closed it reaches to +x and faces +z.
import { curve, lay, leaf, vine } from './ginkgo.ts'
import { Profile, Shape, box, coffer, degrees, lathe, trim, type P, type V } from './kit.ts'
import { door } from './measures.ts'

export function doorLeaf() {
  const shape = new Shape(), w = door.leaf, h = door.height - 0.03, t = 0.09, foot = 0.02, edge = 0.27
  box(shape, 'gold', [0, foot, -t], [w, h, t], { open: 'fb', tint: 0.8 })
  // Frame with a stepped moulding round a sunk field.
  const loop = (k: number, z: number): V[] => [[k, foot + k, z], [w - k, foot + k, z], [w - k, h - k, z], [k, h - k, z]]
  shape.grid('gold', [loop(0, t), loop(edge - 0.08, t), loop(edge - 0.06, t + 0.03), loop(edge - 0.02, t + 0.03), loop(edge + 0.03, t - 0.045)], { closed: true })
  shape.face('gold', loop(edge + 0.03, t - 0.045), 0.62)

  // A bough rises beside the meeting stile and spreads its leaves towards the hinge.
  const relief = new Shape(), round = { round: true }, put = (blade: Shape, x: number, y: number, angle: number) => lay(relief, blade, [x, y], angle * degrees)
  const bough = (points: P[], a: number, b: number) => relief.add(vine(curve(points, 4), a, b, 0.07, round))
  const blade = (size: number, lobes: number, facets: number, rows: number[]) => leaf({ width: size * 1.02, height: size, relief: 0.085, lobes, facets, rows, stalk: size * 0.09 })
  bough([[2.74, 0.4], [2.82, 1.3], [2.72, 2.3], [2.42, 3.25]], 0.2, 0.2)
  put(blade(2.35, 12, 3, [0, 0.3, 0.6, 0.85, 0.96, 1]), 2.42, 3.2, -27)
  bough([[2.8, 1.5], [2.62, 2.2], [2.25, 2.55], [1.85, 2.5]], 0.1, 0.13)
  put(blade(1.45, 10, 2, [0, 0.35, 0.7, 0.93, 1]), 1.88, 2.5, -88)
  bough([[2.74, 0.42], [2.6, 0.85], [2.3, 1.12], [1.95, 1.08]], 0.1, 0.13)
  put(blade(1.35, 10, 2, [0, 0.35, 0.7, 0.93, 1]), 1.98, 1.08, -84)
  bough([[2.74, 0.5], [2.55, 0.6], [2.4, 1.1], [2.38, 1.5]], 0.07, 0.08)
  put(blade(0.72, 6, 2, [0, 0.55, 1]), 2.38, 1.45, -6)
  shape.add(relief.map(([x, y, z]) => [x, y, z + t - 0.045]))

  // Back: three sunk panels between plain rails.
  for (const [a, b] of [[foot, 1.95], [1.95, 4.0], [4.0, h]]) coffer(shape, [[w, a, -t], [0, a, -t], [0, b, -t], [w, b, -t]], 0.24, 0.05, ['gold', 'gold'], 0.92)
  // Bar handle.
  const bar = new Shape()
  lathe(bar, new Profile(0, 1.75).line('bronze', [0.05, 1.78], [0.05, 1.84], [0.032, 1.88], [0.032, 3.02], [0.05, 3.06], [0.05, 3.12], [0, 3.15]), 10)
  shape.add(bar.map(([x, y, z]) => [x + w - 0.14, y, z + t + 0.12]))
  for (const y of [1.9, 2.96]) box(shape, 'bronze', [w - 0.165, y, t], [w - 0.115, y + 0.05, t + 0.1], { open: 'bf' })
  return shape
}
