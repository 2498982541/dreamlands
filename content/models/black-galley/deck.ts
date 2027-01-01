// A flush deck over the rowers whom nobody sees: small barred hatches, a hutch with too low a door, the helm.
import { Shape, bar, both, box, lathe, move, random, steps, sweep, circle, tau, type V } from '../galley/kit.ts'
import { bracket, steeringPivot } from '../galley/rig.ts'
import { aft, deck, hull, wall } from './measures.ts'

export const helmZ = -17.0, helm: V = [0, aft.floor, helmZ + 0.1]
export const hatches = [14.6, 10.2, 5.6, -4.2, -8.6].map((z, i) => ({ z, x: [0.05, -0.1, 0.08, -0.06, 0.1][i], half: 0.42 }))
export const cabin = { stair: [0.7, 1.5] as const }

/** Too small for a man, barred twice; under the bars it is dark. */
function hatch({ x, z, half: h }: typeof hatches[number]) {
  const shape = new Shape(), y = deck, top = y + 0.3, w = 0.11
  for (const s of [1, -1]) {
    shape.add(box('tar', [x + (s > 0 ? h - w : -h), y, z - h], [x + (s > 0 ? h : w - h), top, z + h], { open: 'd', tint: 0.9 }))
    shape.add(box('tar', [x - h + w, y, z + (s > 0 ? h - w : -h)], [x + h - w, top, z + (s > 0 ? h : w - h)], { open: 'dlr' }))
  }
  shape.face('tar', [[x - h + w, y + 0.06, z + h - w], [x + h - w, y + 0.06, z + h - w], [x + h - w, y + 0.06, z - h + w], [x - h + w, y + 0.06, z - h + w]], 0.08)
  for (const a of steps(-h + w, h - w, 5).slice(1, -1)) shape.add(bar('bronze', [[x + a, top - 0.02, z - h + 0.05], [x + a, top + 0.03, z], [x + a, top - 0.02, z + h - 0.05]], 0.022, 4, 0.9))
  for (const a of [-0.13, 0.16]) shape.add(box('bronze', [x - h - 0.05, top + 0.02, z + a - 0.035], [x + h + 0.05, top + 0.05, z + a + 0.035], { tint: 0.7 }))
  return shape.add(box('bronze', [x + h - 0.02, top - 0.15, z - 0.05], [x + h + 0.07, top + 0.06, z + 0.09], { tint: 0.55 }))
}

function coil(at: V, r: number, turns: number, next: () => number) {
  const n = 9, shape = new Shape()
  for (let k = 0; k < turns; k++) {
    const q = r * (1 - 0.1 * k) + 0.04 * next()
    const line = Array.from({ length: n + 1 }, (_, i): V => { const a = i / n * tau + k; return [at[0] + q * Math.cos(a), at[1] + 0.045 + k * 0.075, at[2] + q * Math.sin(a) * 0.9] })
    shape.add(bar('rope', line, 0.045, 5, 0.75 + 0.25 * next(), false))
  }
  return shape
}

export function deckAndHatches() {
  const next = random(41), shape = new Shape(), plank = { material: 'wood' as const, seam: 0.03, longest: 4.5 }
  shape.add(hull.planks(deck, [aft.from, 18.75], 0.31, wall - 0.01, next, plank), hull.planks(aft.floor, [-20.1, aft.from + 0.05], 0.29, wall - 0.01, next, plank))
  for (const h of hatches) shape.add(hatch(h))
  // Front of the hutch under the helm: boards, a door one would have to crawl through, two slits.
  const z = aft.from + 0.05, top = aft.floor, wide = (y: number) => hull.half(z, y) - wall + 0.02, bottom = deck - 0.02
  shape.grid('tar', [bottom, (bottom + top) / 2, top - 0.1].map(y => steps(-1, 1, 14).map((u): V => [u * wide(y), y, z])), { tint: (_, i) => 0.55 + 0.4 * ((i * 7) % 5) / 5 })
  shape.add(box('wood-dark', [-wide(top), top - 0.12, z - 0.12], [wide(top), top, z + 0.07], { open: 'blr', tint: 0.8 }))
  shape.add(box('tar', [-0.86, deck, z], [-0.14, deck + 0.64, z + 0.05], { open: 'bd', tint: 0.75 }), box('wood-dark', [-0.78, deck + 0.02, z + 0.02], [-0.22, deck + 0.57, z + 0.075], { open: 'bd', tint: 0.75 }))
  for (const y of [0.17, 0.42]) shape.add(box('bronze', [-0.95, deck + y, z + 0.06], [-0.05, deck + y + 0.07, z + 0.12], { open: 'b', tint: 0.8 }))
  // Steep steps beside the door.
  const [a, b] = cabin.stair
  for (const i of [1, 2, 3]) { const y = deck + (top - deck) * (4 - i) / 4; shape.add(box('wood-dark', [a, y - 0.06, z + 0.26 * (i - 1)], [b, y, z + 0.26 * i + 0.03], { open: 'b' })) }
  for (const x of [a - 0.04, b + 0.04]) shape.add(bar('tar', [[x, deck, z + 0.84], [x, top, z + 0.02]], 0.05, 4))
  // Ends of both decks.
  for (const [from, floor, end, s] of [[18.7, deck, 21.0, -1], [-20.05, aft.floor, -21.3, 1]] as const) {
    const lid = (at: number) => hull.sheer(at).sheer[1] - 0.03, row = (y: number) => [-1, 0, 1].map((u): V => [u * Math.max(0.05, hull.half(from, y) - wall + 0.03), y, from]), turn = (r: V[][]) => s > 0 ? r : r.map(l => l.toReversed())
    const cap = [from, (from + end) / 2, end].map(at => [-1, 0, 1].map((u): V => [u * Math.max(0.03, hull.sheer(at).half - wall + 0.02), lid(at), at]))
    shape.grid('wood-dark', turn(steps(floor - 0.05, lid(from), 3).map(row)), { tint: () => 0.7 }).grid('tar', turn(cap))
  }
  shape.add(coil([1.5, deck, 12.6], 0.36, 4, next), coil([-1.62, deck, -11.9], 0.4, 5, next), coil([1.25, deck, -11.2], 0.3, 2, next))
  // A jar as they sell it from, lashed, and something long under a hide.
  const jar = lathe('wood-dark', [[0.12, 0], [0.24, 0.2], [0.29, 0.45], [0.22, 0.68], [0.11, 0.76], [0.14, 0.84], [0, 0.85]], 9, () => 0.8, 0, 50)
  for (const [x, at] of [[-1.72, 12.3], [-1.35, 12.75], [-1.75, 13.0]]) shape.add(jar.place(move(x, deck, at)))
  const long: V[] = [[-1.45, deck, 3.4], [-1.5, deck, 3.75], [-1.48, deck, 4.4], [-1.42, deck, 5.1], [-1.4, deck, 5.55], [-1.38, deck, 5.75]], girth = [0.05, 0.26, 0.36, 0.3, 0.24, 0.05]
  shape.add(sweep('tar', long, i => circle(8, girth[i] * 1.15, girth[i] * 1.05).map(([p, q]): [number, number] => [p, Math.max(0, q * 1.3)]), () => [1, 0, 0], { crease: 60, tint: j => 0.7 + 0.1 * (j % 3) }))
  for (const [i, k] of [[1, 1.0], [3, 1.03]]) shape.add(sweep('rope', steps(0, Math.PI, 7).map((t): V => { const p = long[i], r = girth[i] * k * 1.2; return [p[0] + r * Math.cos(t), p[1] + r * 1.2 * Math.sin(t), p[2]] }), () => circle(4, 0.03), () => [0, 0, 1], { crease: 60, caps: false }))
  return shape.add(both(bracket(steeringPivot(hull, helmZ, 0.2), 'bronze')))
}
