// Builds the black galley: node content/models/black-galley/build.ts [out.glb]; --show writes a picture copy.
import { Quaternion, Vector3 } from 'three'
import { Model, Shape, mirror, type P, type V } from '../galley/kit.ts'
import { collider } from '../galley/collider.ts'
import { body, gate, portPlaces } from './body.ts'
import { cabin, deckAndHatches, hatches, helm, helmZ } from './deck.ts'
import { aft, deck, hull, look, mast, wall } from './measures.ts'
import { awning, awningAt, lantern, lampAt, mastAndSpars, oar, pennant, rail, rigging, sail, yard } from './rig.ts'
import { steering, steeringPivot } from '../galley/rig.ts'

const args = process.argv.slice(2).filter(a => a !== '--show'), show = process.argv.includes('--show'), out = args[0] ?? 'build/models/black-galley.glb'
const ship = new Model('black-galley', look), number = (i: number) => String(i + 1).padStart(2, '0')
const cloth = (s: Shape) => { if (show) for (const f of s.faces) f.tints = [1, 1, 1]; return s }

ship.node('hull', body()).node('deck', deckAndHatches()).node('rail', rail()).node('mast', mastAndSpars())
const crossing: V = [0, mast.yard, mast.z]
ship.node('yard', yard(), crossing).node('sail', cloth(sail()), crossing).node('rigging', rigging()).node('lanterns', lantern())
ship.node('awning', cloth(awning()), awningAt).node('pennant-1', cloth(pennant()), [0, mast.top - 0.3, mast.z - 0.14])

const left = oar(), right = mirror(left)
portPlaces.forEach(({ z, y }, i) => {
  const { at } = hull.skin(z, y), dip = 0.09 + (y - 0.3) * 0.24
  for (const [name, s, mesh] of [['l', 1, left], ['r', -1, right]] as const)
    ship.node(`oar-${name}-${number(i)}`, mesh, [s * (at[0] - 0.02), y, z], { turn: show ? new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -s * dip) : undefined })
})
const [px, py, pz] = steeringPivot(hull, helmZ, 0.2), sweepLeft = steering(px - 0.4, { wood: 'wood-dark', trim: 'bronze', loom: 'tar', length: 3.6 })
ship.node('steering-l', sweepLeft, [px, py, pz]).node('steering-r', mirror(sweepLeft), [-px, py, pz])

const step = (gate[0] + gate[1]) / 2, inside = (z: number, y: number) => hull.half(z, y + 0.3) - wall - 0.3, top = hull.sheer(step)
ship.empty('helm', helm).empty('stand-bow', [0, deck, 17.2])
const rails: P[] = [[1, 7.4], [-1, 7.4], [1, -7.6], [-1, -7.6]]
rails.forEach(([s, z], i) => ship.empty(`stand-rail-${i + 1}`, [s * inside(z, deck), deck, z], [s, 0]))
ship.empty('gangway', [top.half, top.sheer[1], step], [1, 0]).empty('gangway-r', [-top.half, top.sheer[1], step], [-1, 0]).empty('lamp-1', lampAt)

if (!show) {
  const boxes: [V, V][] = hatches.map(h => [[h.x - h.half, deck - 0.05, h.z - h.half], [h.x + h.half, deck + 0.3, h.z + h.half]])
  for (const i of [1, 2, 3]) boxes.push([[cabin.stair[0], deck - 0.05, aft.from - 0.1], [cabin.stair[1], deck + (aft.floor - deck) * (4 - i) / 4, aft.from + 0.02 + 0.26 * i]])
  ship.node('collider-deck', collider({
    hull, wall, rail: 0.85, gate, boxes, mast: { z: mast.z, radius: 0.3, top: mast.yard }, rowers: [],
    floors: [{ y: deck, from: aft.from - 0.1, to: 18.6 }, { y: aft.floor, from: -19.9, to: aft.from }],
  }), [0, 0, 0], { plain: true })
}
await ship.save(out, !show, show ? 1.1 : 0)
