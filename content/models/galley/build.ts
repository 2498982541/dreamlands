// Builds the galley of Celephais: node content/models/galley/build.ts [out.glb]
// With --show it writes a picture copy: out of the water, oars dipped, no wind marks and no collider.
import { Quaternion, Vector3 } from 'three'
import { body } from './body.ts'
import { awning, sail, streamer } from './cloth.ts'
import { collider } from './collider.ts'
import { awningPosts, bench, deckAndFurniture, eaves, hatches, helm, ridge, seat } from './deck.ts'
import { Model, Shape, mirror, type V } from './kit.ts'
import { aft, deck, fore, hull, look, mast, sheet, tholes, wall } from './measures.ts'
import { gate, helmZ, lamps, lanterns, mastAndFinial, oar, oarPivot, rail, rigging, steering, steeringPivot, yard } from './rig.ts'
import { staffFoot, stern } from './stern.ts'
import { swan } from './swan.ts'

const args = process.argv.slice(2).filter(a => a !== '--show'), show = process.argv.includes('--show'), out = args[0] ?? 'build/models/galley.glb'
const ship = new Model('galley', look), number = (i: number) => String(i + 1).padStart(2, '0')
const cloth = (s: Shape) => { if (show) for (const f of s.faces) f.tints = [1, 1, 1]; return s }

ship.node('hull', body().add(swan(), stern())).node('deck', deckAndFurniture()).node('rail', rail()).node('mast', mastAndFinial())
const crossing: V = [0, mast.yard, mast.z]
ship.node('yard', yard(), crossing).node('sail', cloth(sail()), crossing, { double: true }).node('rigging', rigging()).node('lanterns', lanterns())
const middle = (awningPosts[0][1] + awningPosts[1][1]) / 2, corners = awningPosts.map(([x, z]) => [x + 0.12, z - middle + Math.sign(z - middle) * 0.12] as const)
ship.node('awning', cloth(awning([corners[0], corners[1]], 0, ridge - eaves)), [0, eaves + 0.02, middle])
ship.node('pennant-1', cloth(streamer(5.2, 0.62)), [0, staffFoot[1] + 0.98, staffFoot[0] - 0.09]).node('pennant-2', cloth(streamer(3.2, 0.36)), [0, mast.top - 0.42, mast.z - 0.2])

const left = oar(), right = mirror(left), dip = (s: number) => show ? new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -s * 0.3) : undefined
tholes.forEach((z, i) => {
  for (const [name, s, mesh] of [['l', 1, left], ['r', -1, right]] as const) {
    ship.node(`oar-${name}-${number(i)}`, mesh, oarPivot(z, s), { turn: dip(s) })
    ship.empty(`seat-${name}-${number(i)}`, seat(z, s), [0, -1])
  }
})
const [px, py, pz] = steeringPivot(hull, helmZ), sweepLeft = steering(px - 0.42)
ship.node('steering-l', sweepLeft, [px, py, pz]).node('steering-r', mirror(sweepLeft), [-px, py, pz])

const inside = (z: number, y: number) => hull.half(z, y + 1) - wall - 0.32, step = (gate[0] + gate[1]) / 2, gaps = tholes.slice(1).map((z, i) => (z + tholes[i]) / 2)
ship.empty('helm', helm)
const rails: [number, number, number][] = [[1, gaps[0], deck], [-1, gaps[0], deck], [1, gaps[3], deck], [-1, gaps[3], deck]]
rails.forEach(([s, z, y], i) => ship.empty(`stand-rail-${i + 1}`, [s * inside(z, y), y, z], [s, 0]))
ship.empty('stand-bow', [0, fore.floor, sheet(1205, 0)[0]])
const top = hull.sheer(step)
ship.empty('gangway', [top.half, top.sheer[1], step], [1, 0]).empty('gangway-r', [-top.half, top.sheer[1], step], [-1, 0])
lamps.forEach((p, i) => ship.empty(`lamp-${i + 1}`, p))

if (!show) {
  const rise = top.sheer[1] - deck, inner = hull.half(step, 1.3) - wall, boxes: [V, V][] = []
  for (const h of hatches) boxes.push([[-h.half, deck - 0.05, h.z - h.long / 2], [h.half, deck + 0.13, h.z + h.long / 2]])
  for (const i of [1, 2]) {
    boxes.push([[-0.78, deck - 0.05, aft.from - 0.1], [0.78, deck + (aft.floor - deck) * (3 - i) / 3, aft.from + 0.07 + 0.3 * i]])
    for (const s of [1, -1]) boxes.push([[s > 0 ? inner - i * 0.29 : -inner - 0.05, deck - 0.05, step - 0.5], [s > 0 ? inner + 0.05 : i * 0.29 - inner, deck + rise * (4 - i) / 4, step + 0.5]])
  }
  for (const s of [1, -1]) boxes.push([[s > 0 ? inner - 0.87 : -inner - 0.05, deck - 0.05, step - 0.5], [s > 0 ? inner + 0.05 : 0.87 - inner, deck + rise / 4, step + 0.5]])
  boxes.push([[-0.73, deck - 0.05, fore.from - 0.37], [0.73, deck + (fore.floor - deck) / 2, fore.from + 0.1]])
  const solid = collider({
    hull, wall, rail: 0.45, gate, boxes, mast: { z: mast.z, radius: 0.42, top: mast.yard },
    floors: [{ y: deck, from: aft.from - 0.1, to: fore.from + 0.1 }, { y: aft.floor, from: sheet(186, 0)[0], to: aft.from + 0.02 }, { y: fore.floor, from: fore.from - 0.02, to: sheet(1256, 0)[0] }],
    rowers: tholes.map(z => ({ from: z - 1.35, to: z + 1.5, inner: bench.inner, y: deck + bench.high })),
  })
  ship.node('collider-deck', solid, [0, 0, 0], { plain: true })
}
await ship.save(out, !show, show ? 0.8 : 0)
