// node content/models/statues/build.ts [out.glb] [name,name…] [metres apart, for looking at them side by side]
import { Writer, type Part } from '../people/glb.ts'
import { simplify, type Surface } from '../people/grid.ts'
import { Tailor } from '../people/tailor.ts'
import type { Field } from '../people/sdf.ts'
import { helmsman, trumpeter, woman, type Work } from './figures.ts'
import { lion } from './lion.ts'
import { plinth } from './plinth.ts'

const [path = 'build/models/statues.glb', names, apart = '0'] = process.argv.slice(2)
/** Bronze faces, height of the plinth, half width and depth of it, height of the whole as the city expects it. */
const works = {
  'statue-trumpeter': { make: trumpeter, faces: 10800, plinth: 2.45, half: [1.2, 1.2], tall: 7 },
  'statue-helmsman': { make: helmsman, faces: 10800, plinth: 2.45, half: [1.2, 1.2], tall: 7 },
  'statue-woman-with-lamp': { make: woman, faces: 10800, plinth: 2.45, half: [1.2, 1.2], tall: 7 },
  'statue-lion': { make: () => ({ ...lion(), parts: [] as Surface[] }), faces: 15000, plinth: 1.1, half: [1.3, 2.5], tall: 4.5 },
}
const writer = new Writer(), bronze = writer.material('bronze', [0.46, 0.27, 0.11], 0.7, 0.36), marble = writer.material('marble', [0.82, 0.8, 0.76], 0, 0.55)
const chosen = Object.entries(works).filter(([name]) => !names || names.split(',').includes(name))
for (const [i, [name, { make, faces, plinth: high, half: [x, z], tall }]] of chosen.entries()) {
  const start = performance.now(), work: Work & { care?: Field } = make(), stone = plinth(x, z, high, { front: high > 2, side: true })
  const body = Tailor.dress(simplify(work.solid.surface(), faces, work.care), 0.4), hollow = Tailor.hollow(work.solid.at, 0.04, 0.5), up = high - 0.005
  const scale = (tall - up) / Math.max(...[body, ...work.parts].flatMap(s => s.position.filter((_, k) => k % 3 === 1)))
  const place = (s: Surface): Surface => ({ ...s, position: s.position.map((v, k) => v * scale + (k % 3 === 1 ? up : 0)) })
  const shade = (_x: number, _y: number, _z: number) => [1, 1, 1], back = (v: number, k: number) => (v - (k === 1 ? up : 0)) / scale
  const parts: Part[] = [
    { material: 'bronze', surface: place(body), colour: (a, b, c, n) => { const k = hollow(back(a, 0), back(b, 1), back(c, 2), n); return [k, k, k] } },
    ...work.parts.map(p => ({ material: 'bronze', surface: place(Tailor.dress(p, 0.6)), colour: shade })),
    { material: 'marble', surface: stone.marble, colour: shade }, { material: 'bronze', surface: stone.bronze, colour: shade },
  ]
  const count = parts.reduce((s, p) => s + p.surface.index.length / 3, 0)
  console.log(name.padEnd(24), count, 'scale', scale.toFixed(2), Math.round(performance.now() - start) + ' ms')
  writer.scene.addChild(writer.doc.createNode(name).setTranslation([(i - (chosen.length - 1) / 2) * Number(apart), 0, 0]).setMesh(writer.mesh(name, parts, m => m === 'bronze' ? bronze : marble, false)))
}
await writer.write(path)
