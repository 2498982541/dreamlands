// Builds the turquoise temple of Nath-Horthath: node models/temple/opus/build.ts
import { Matrix4 } from 'three'
import { bayFront, bayPassage, colonnette } from './arcade.ts'
import { capital, shaft } from './column.ts'
import { doorLeaf } from './doors.ts'
import { boss, crownCore, drumFold, drumRings, gore, hallFold, hallRings, pendentive, petal, shellField } from './dome.ts'
import { atticAndDeck, doorFrame, entablature, flight, friezeFan, friezeFoot, friezeMotif, friezePlaces, greatSpray, pediment, podium, porchCeiling, porchRoof, tympanum, walls } from './exterior.ts'
import { entranceWall, pavement, sanctuary, side, vault } from './interior.ts'
import { Building, Shape, degrees, mirrored, move, steps, turn } from './kit.ts'
import { arcade, bays, body, crown, door, drum, floor, hall, look, porch } from './measures.ts'

const temple = new Building(look), axis = bays.centre, half = Math.PI / 2
const together = (...parts: Shape[]) => parts.reduce((all, p) => all.add(p), new Shape())

// Single masses.
temple.mesh('podium', podium()).place('podium')
temple.mesh('stairs', flight()).place('stairs')
temple.mesh('walls', walls()).place('walls')
temple.mesh('entablature', together(entablature(), atticAndDeck())).place('entablature')
temple.mesh('porch-roof', together(pediment(), porchRoof())).place('porch-roof')
temple.mesh('porch-ceiling', porchCeiling()).place('porch-ceiling')
temple.mesh('door-frame', doorFrame()).place('door-frame')

// Doors: pivots on the hinges, opening into the hall.
const leaf = doorLeaf(), hinge = door.half - 0.05
temple.mesh('door-left', leaf).place('door-left', turn(door.open * degrees, -hinge, floor, door.hinge))
temple.mesh('door-right', mirrored(leaf)).place('door-right', turn(-door.open * degrees, hinge, floor, door.hinge))

// Six columns, and two responds against the wall of the porch.
const embedded = body.front - porch.responds, visible = (whole: Shape) => Object.assign(new Shape(), { faces: whole.faces.filter(f => f.points.some(p => p[2] > embedded)) })
temple.mesh('column-shaft', shaft()).mesh('column-capital', capital()).mesh('respond', together(visible(shaft()), visible(capital())))
for (const s of [-1, 1]) temple.place('respond', move(s * porch.columns[2], floor, porch.responds))
const columns = [-1, 1].flatMap(s => porch.columns.map(x => s * x))
columns.forEach((x, i) => {
  const at = move(x, floor, porch.axis)
  temple.place('column-shaft', at, `column-${i + 1}`).place('column-capital', at, i === 3 ? 'capital' : `capital-${i + 1}`)
})

// Ornament of frieze, tympanum and lunettes.
temple.mesh('frieze-motif', friezeMotif()).mesh('frieze-fan', friezeFan()).mesh('great-spray', greatSpray())
friezePlaces().forEach(({ at, angle, full }) => temple.place(full ? 'frieze-motif' : 'frieze-fan', turn(angle, at[0], friezeFoot, at[1])))
temple.place('great-spray', tympanum)

// Arcades: five bays on each side, three blind ones behind.
temple.mesh('bay-front', bayFront()).mesh('bay-passage', bayPassage()).mesh('colonnette', colonnette())
const slim = new Matrix4().makeScale(0.75, 1, 0.75), inFront = (arcade.outer + arcade.inner) / 2, within = (arcade.hall + arcade.inner) / 2
const bay = (place: Matrix4, open: boolean) => {
  temple.place('bay-front', place)
  for (const s of [-1, 1]) {
    temple.place('colonnette', place.clone().multiply(move(s * inFront, floor, -0.27)))
    if (open) temple.place('colonnette', place.clone().multiply(move(s * (within + 0.02), floor, -1.58)).multiply(slim))
  }
  if (open) temple.place('bay-passage', place)
}
for (const k of [-2, -1, 0, 1, 2]) for (const s of [-1, 1]) bay(turn(s * half, s * body.half, 0, axis + k * bays.pitch), true)
temple.mesh('blind-panel', new Shape().plate('marble', [[-arcade.inner, floor], [arcade.inner, floor], ...steps(0, 180, 20).map(d => [arcade.inner * Math.cos(d * degrees), arcade.innerCentre + arcade.inner * Math.sin(d * degrees)] as const)], ([x, y]) => [x, y, arcade.jamb], 0.9))
for (const k of [-1, 0, 1]) { const at = turn(Math.PI, k * bays.pitch, 0, body.back + 0.35); bay(at, false); temple.place('blind-panel', at) }

// Drum, dome and crown.
temple.mesh('drum', drumRings()).place('drum', move(0, 0, axis))
temple.mesh('crown', crownCore()).place('crown', move(0, 0, axis))
temple.mesh('drum-fold', drumFold()).mesh('gore', gore()).mesh('petal', petal()).mesh('hall-fold', hallFold())
for (let i = 0; i < drum.folds; i++) {
  const angle = i / drum.folds * 2 * Math.PI, rib = angle + Math.PI / drum.folds
  temple.place('drum-fold', turn(angle, 0, 0, axis)).place('gore', turn(angle, 0, 0, axis)).place('hall-fold', turn(angle, 0, 0, axis))
  temple.place('frieze-fan', turn(rib, drum.wall * Math.sin(rib), drum.frieze + 0.13, axis + drum.wall * Math.cos(rib)))
}
for (let i = 0; i < crown.petals; i++) temple.place('petal', turn(i / crown.petals * 2 * Math.PI, 0, crown.foot + 0.12, axis))

// The hall.
temple.mesh('pavement', pavement()).place('pavement', move(0, 0, axis))
temple.mesh('hall-side', side()).mesh('hall-vault', vault()).mesh('pendentive', pendentive()).mesh('shell-field', shellField())
for (const angle of [0, Math.PI]) {
  temple.place('hall-side', turn(angle, 0, 0, axis)).place('hall-vault', turn(angle, 0, 0, axis))
  temple.place('great-spray', turn(angle, 0, 0, axis).multiply(turn(-half, hall.wall, hall.string + 0.32)).multiply(new Matrix4().makeScale(1.03, 1.03, 1)))
}
for (let i = 0; i < 4; i++) temple.place('pendentive', turn(i * half, 0, 0, axis))
for (let i = 0; i < 16; i++) temple.place('shell-field', turn(i / 8 * Math.PI, 0, 0, axis))
temple.mesh('hall-rings', together(hallRings(), boss())).place('hall-rings', move(0, 0, axis))
temple.mesh('entrance-wall', entranceWall()).place('entrance-wall', move(0, 0, axis))
temple.place('great-spray', turn(Math.PI, 0, 9.75, axis + hall.end).multiply(new Matrix4().makeScale(0.5, 0.74, 0.8)))
temple.mesh('sanctuary', sanctuary()).place('sanctuary', move(0, 0, axis))

await temple.save(new URL('model.glb', import.meta.url).pathname)
