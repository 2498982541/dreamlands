import assert from 'node:assert/strict'
import { distance, w, h } from '../../world/grid.ts'

const rectangle = [[-20412, -48], [-20316, -48], [-20316, 48], [-20412, 48]]
const d = distance([rectangle.flatMap(([x, z]) => [x / 16 + 1000, z / 16 + 719])])
const west = h / 2 * w
console.log('West/east signed metres', d[west], d[west + w - 1])
assert.equal(d[west], -68)
assert.ok(d[west + w - 1] < -40000, 'Chamfer distance wrapped to another row')
