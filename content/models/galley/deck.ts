// What one walks on: planks, hatches, benches of the rowers, steps, the helmsman's place.
import { leaf } from './hull.ts'
import { Shape, along, bar, both, box, lathe, move, random, steps, type P, type V } from './kit.ts'
import { gate, helmZ, oarPivot } from './rig.ts'
import { aft, deck, fore, hull, sheet, tholes, wall } from './measures.ts'

export const bench = { high: 0.45, inner: 1.18, ahead: 0.62 }
export const seat = (z: number, side: number): V => [side * (oarPivot(z, 1)[0] - 0.95), deck, z + bench.ahead]
export const hatches: { z: number; half: number; long: number }[] = [{ z: sheet(895, 0)[0] - 0.6, half: 0.62, long: 1.7 }, { z: sheet(515, 0)[0], half: 0.62, long: 1.7 }]
export const awningPosts: [P, P] = [[1.95, sheet(355, 0)[0]], [1.42, sheet(243, 0)[0]]]
export const eaves = aft.floor + 2.55, ridge = eaves + 0.38

/** Closing wall of a raised deck, cut by the skin; faces the middle of the ship. */
function bulkhead(z: number, floor: number, towards: 1 | -1) {
  const shape = new Shape(), row = (y: number, out = 0) => steps(-1, 1, 6).map((u): V => [u * (hull.half(z, y) - wall + 0.01), y, z + towards * out])
  const rows = [row(deck - 0.02), row(floor - 0.12)], over = [row(floor - 0.12, 0.05), row(floor, 0.05), row(floor, -0.05)]
  const turn = (r: V[][]) => towards > 0 ? r : r.map(l => l.toReversed())
  shape.grid('paint-ivory', turn(rows)).grid('wood-dark', turn([rows[1], ...over]))
  return shape
}

/** Where both sides meet at the ends: a panel between them and a small knee deck on top. */
function apron(z: number, floor: number, end: number, towards: 1 | -1) {
  const top = hull.sheer(z).sheer[1] - 0.05, inner = (at: number, y: number) => Math.max(0.05, hull.half(at, y) - wall + 0.02)
  const across = (y: number) => [-1, 0, 1].map((u): V => [u * inner(z, y), y, z]), rows = steps(floor - 0.05, top, 4).map(across)
  const cap = [0, 0.5, 1].map(t => { const a = z + (end - z) * t, y = hull.sheer(a).sheer[1] - 0.05; return [-1, 0, 1].map((u): V => [u * (hull.sheer(a).half - wall + 0.02), y, a]) })
  const lip = [rows[4], rows[4].map(([x, y]): V => [x, y - 0.09, z + towards * 0.05]), cap[0].map(([x, y]): V => [x, y, z + towards * 0.05])]
  const turn = (r: V[][]) => towards > 0 ? r : r.map(l => l.toReversed())
  return new Shape().grid('wood', turn(rows), { tint: () => 0.85 }).grid('gold', turn([lip[1], lip[2], ...cap.slice(0, 1)])).grid('wood', turn([lip[2], ...cap.slice(1)]))
}

/** Steps up to a raised deck. */
function stair(z: number, floor: number, towards: 1 | -1, half: number) {
  const n = Math.round((floor - deck) / 0.2), shape = new Shape()
  for (let i = 1; i < n; i++) {
    const y = deck + (floor - deck) * (n - i) / n, a = z + towards * (i - 1) * 0.3, b = a + towards * 0.3
    shape.add(box('wood', [-half, deck, Math.min(a, b)], [half, y - 0.05, Math.max(a, b)], { open: towards > 0 ? 'bd' : 'fd', tint: 0.75 }), box('wood', [-half - 0.03, y - 0.05, Math.min(a, b) - 0.02], [half + 0.03, y, Math.max(a, b) + 0.02], { open: towards > 0 ? 'b' : 'f' }))
  }
  return shape
}

function hatch({ z, half, long }: typeof hatches[number]) {
  const l = long / 2, shape = new Shape(), h = 0.13
  for (const s of [1, -1]) shape.add(box('wood-dark', [s > 0 ? half - 0.1 : -half, deck, z - l], [s > 0 ? half : 0.1 - half, deck + h, z + l], { open: 'd' }), box('wood-dark', [0.1 - half, deck, s > 0 ? z + l - 0.1 : z - l], [half - 0.1, deck + h, s > 0 ? z + l : z - l + 0.1], { open: 'dlr' }))
  const boards = steps(-half + 0.1, half - 0.1, 5)
  boards.slice(1).forEach((b, i) => shape.face('wood', [[boards[i] + 0.008, deck + 0.1, z + l - 0.1], [b - 0.008, deck + 0.1, z + l - 0.1], [b - 0.008, deck + 0.1, z - l + 0.1], [boards[i] + 0.008, deck + 0.1, z - l + 0.1]], [0.95, 0.8, 1, 0.85, 0.92][i]))
  for (const s of [-0.5, 0.5]) {
    shape.add(box('bronze', [-half + 0.12, deck + 0.1, z + s * l - 0.05], [half - 0.12, deck + 0.118, z + s * l + 0.05], { open: 'd' }))
    shape.add(lathe('bronze', [[0.1, 0], [0.12, 0.02], [0.1, 0.035], [0.075, 0.02]], 8).place(move(0, deck + 0.115, z + s * l)))
  }
  return shape
}

/** Place of one rower, as in the plan: cross pieces on the side, a long board along the way, the thwart he sits on. */
function station(z: number) {
  const x = (d: number) => hull.half(z + d, deck + 0.4) - wall + 0.02, top = deck + bench.high, shape = new Shape()
  const plank = (material: 'wood' | 'wood-dark', x0: number, z0: number, z1: number, y = top, thick = 0.07, tint = 1) => shape.add(box(material, [x0, y - thick, z + z0], [x((z0 + z1) / 2), y, z + z1], { open: 'r', tint }))
  shape.add(box('wood', [bench.inner, top - 0.08, z - 1.35], [bench.inner + 0.27, top, z + 1.5], { tint: 0.95 }))
  plank('wood-dark', bench.inner + 0.05, -1.3, -1.12, top - 0.07, 0.12); plank('wood-dark', bench.inner + 0.05, 1.27, 1.45, top - 0.07, 0.12)
  plank('wood', bench.inner + 0.27, bench.ahead - 0.2, bench.ahead + 0.2, top, 0.07, 0.88)
  for (const d of [-1.21, bench.ahead, 1.36]) shape.add(box('wood-dark', [bench.inner + 0.07, deck, z + d - 0.06], [bench.inner + 0.19, top - 0.08, z + d + 0.06], { open: 'td' }))
  // Foot board.
  const f = [z - 0.42, z - 0.2], a = bench.inner + 0.3, b = x(-0.3)
  shape.face('wood-dark', [[a, deck, f[1]], [a, deck + 0.24, f[0]], [b, deck + 0.24, f[0]], [b, deck, f[1]]].reverse() as unknown as V[]).face('wood-dark', [[b, deck, f[0]], [a, deck, f[0]], [a, deck + 0.24, f[0]], [b, deck + 0.24, f[0]]] as V[], 0.7)
  return shape.face('wood-dark', [[a, deck, f[0]], [a, deck, f[1]], [a, deck + 0.24, f[0]]] as V[], 0.8)
}

/** Between the rowers, except where one steps aboard. */
export const shieldPlaces = tholes.slice(1).flatMap((z, i) => i === 2 ? [] : [-0.42, 0.42].map(d => (z + tholes[i]) / 2 + 0.05 + d))

/** Round shield on the inside of the bulwark. */
const shield = (red: boolean) => lathe(j => (['gold', 'gold', red ? 'paint-red' : 'paint-ivory', red ? 'paint-red' : 'paint-ivory', 'gold', 'gold', 'gold'] as const)[j], [[0.36, 0], [0.37, 0.03], [0.325, 0.045], [0.22, 0.085], [0.115, 0.105], [0.115, 0.13], [0.07, 0.17], [0, 0.18]], 14, () => 1, 0, 40)

export function deckAndFurniture() {
  const next = random(11), shape = new Shape(), step = gate[0] + (gate[1] - gate[0]) / 2
  shape.add(hull.planks(deck, [aft.from, fore.from], 0.27, wall - 0.01, next))
  shape.add(hull.planks(aft.floor, [sheet(184, 0)[0], aft.from + 0.02], 0.25, wall - 0.01, next, { longest: 4 }), hull.planks(fore.floor, [fore.from - 0.02, sheet(1258, 0)[0]], 0.25, wall - 0.01, next, { longest: 4 }))
  shape.add(bulkhead(aft.from + 0.02, aft.floor, 1), bulkhead(fore.from - 0.02, fore.floor, -1), stair(aft.from + 0.07, aft.floor, 1, 0.75), stair(fore.from - 0.07, fore.floor, -1, 0.7))
  shape.add(apron(sheet(190, 0)[0], aft.floor, sheet(164, 0)[0], 1), apron(sheet(1252, 0)[0], fore.floor, sheet(1326, 0)[0], -1))
  for (const h of hatches) shape.add(hatch(h))
  const side = new Shape()
  for (const z of tholes) side.add(station(z))
  // Carlings: they part the way in the middle from the places of the rowers.
  side.add(box('wood-dark', [1.0, deck, aft.from + 0.9], [1.09, deck + 0.018, fore.from - 0.5], { open: 'd' }))
  shieldPlaces.forEach((z, i) => {
    const y = deck + 0.66, { at, normal } = hull.skin(z, y)
    side.add(shield(i % 2 === 0).place(along([at[0] - wall - 0.01, y, at[2]], [-normal[0], 0, -normal[2]])))
  })
  // Steps to the gate in the rail.
  const rise = hull.sheer(step).sheer[1] - deck, wide = 0.5, inner = hull.half(step, 1.3) - wall
  for (let i = 1; i <= 3; i++) side.add(box('wood', [inner - i * 0.29, deck, step - wide], [inner - (i - 1) * 0.29, deck + rise * (4 - i) / 4, step + wide], { open: 'dr', tint: [1, 0.9, 0.98][i - 1] }))
  side.add(leaf({ width: 0.44, height: 0.36, relief: 0.03 }).place(move(1.45, deck + 0.1, aft.from + 0.02)))
  // Posts of the awning, and the bar the cloth lies on.
  for (const [x, z] of awningPosts) side.add(lathe('bronze', [[0.09, 0], [0.09, 0.06], [0.045, 0.12], [0.04, 1.2], [0.06, 1.24], [0.04, 1.28], [0.035, eaves - aft.floor], [0.07, eaves - aft.floor + 0.04], [0, eaves - aft.floor + 0.14]], 6, () => 1, 0, 50).place(move(x, aft.floor, z)))
  side.add(bar('bronze', awningPosts.map(([x, z]): V => [x, eaves - 0.03, z]), 0.028, 5))
  shape.add(both(side))
  for (const [x, z] of awningPosts) shape.add(bar('bronze', steps(-1, 1, 8).map((u): V => [u * x, eaves - 0.03 + (ridge - eaves) * (1 - Math.abs(u) ** 1.7), z]), 0.028, 5))
  // The helmsman stands on a low grating.
  const y = aft.floor
  for (const x of steps(-0.55, 0.55, 5)) shape.add(box('wood', [x - 0.07, y, helmZ - 0.6], [x + 0.07, y + 0.09, helmZ + 0.5], { open: 'd', tint: 0.9 }))
  return shape
}
export const helm: V = [0, aft.floor + 0.09, helmZ + 0.05]
