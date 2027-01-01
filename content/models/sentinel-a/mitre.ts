// The mitres are turned on a grid instead of carved from the field: clean ribs for few triangles.
import { HEAD_X } from './field.ts'
import { facet } from './noise.ts'

const RIBS = 34, CENTRE = 44, DEEP = 1.2
/** Outline [height, radius]; `true` marks a level that carries ribs. Two rolls and a band, then the ogive. */
const outline: [number, number, boolean][] = [
  [811, 60, false], [812, 67, false], [815.5, 69.5, false], [821, 69, false], [824.5, 66, false], [825.5, 62.5, false], [840, 61, false],
  [841, 64.5, false], [844, 66.5, false], [849, 65.5, false], [852, 62, false], [853, 57, false],
  [856, 56.5, true], [880, 51, true], [905, 44, true], [930, 36.2, true], [952, 28.4, true], [970, 20.8, true], [984, 13.6, true], [993, 7.8, true], [998, 3.5, true],
]
const GROOVE = 0.17, DEPTH = 2.4

/** Well inside a mitre, where nothing is seen. */
export const inMitre = (x: number, y: number, z: number) => y > 822 && (Math.abs(x) - HEAD_X) ** 2 + ((z - CENTRE) / DEEP) ** 2 < 56 ** 2

export function mitre(side: number) {
  const steps = [0, 0.5 - GROOVE, 0.5, 0.5 + GROOVE].map(f => f - 0.5 + GROOVE)
  const turns = Array.from({ length: RIBS }, (_, i) => steps.map((f, j) => ({ a: (i + f) / RIBS * 2 * Math.PI, groove: j === 2 }))).flat()
  const position: number[] = [], index: number[] = [], n = turns.length
  for (const [y, r, ribbed] of outline) for (const { a, groove } of turns) {
    const s = Math.sin(a), c = Math.cos(a)
    // A little weather: slow unevenness, here and there a chipped edge.
    const worn = 1.1 * facet(a * 3 + 40, y / 17, side) - 2.2 * Math.max(0, facet(a * 9 + 40, y / 11, side * 3) - 0.62) / 0.38
    const radius = r - (ribbed && groove ? Math.min(DEPTH, r * 0.12) : 0) + Math.min(1, r / 40) * worn
    // The front of the rim lifts over the brow. Where the two meet they are cut flat.
    const x = side * HEAD_X + s * radius, rise = (y < 854 ? 1 : Math.max(0, (900 - y) / 46)) * 3 * Math.max(0, c) ** 2
    position.push(side < 0 ? Math.min(x, 0) : Math.max(x, 0), y + rise, CENTRE + c * radius * DEEP)
  }
  for (let j = 0; j + 1 < outline.length; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + (i + 1) % n
    index.push(a, b, a + n, b, b + n, a + n)
  }
  const tip = position.length / 3, top = (outline.length - 1) * n
  position.push(side * HEAD_X, 1000, CENTRE)
  for (let i = 0; i < n; i++) index.push(top + i, top + (i + 1) % n, tip)
  return { position, index }
}
