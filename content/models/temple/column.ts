// The fluted column and its ginkgo capital. Origin: the column's axis at floor level.
import { leaf, vine } from './ginkgo.ts'
import { Profile, Shape, degrees, lathe, steps, type P, type Tint, type V } from './kit.ts'
import { entablature, floor } from './measures.ts'

const top = entablature.bottom - floor, abacus = top - 0.3, ring = abacus - 0.11, bell = ring - 1.0, neck = bell - 0.5, base = 0.86
const flutes = 20, foot = 0.885, head = 0.775

/** Entasis: nearly straight in the lower third, then an even taper. */
const radius = (y: number) => foot - (foot - head) * ((y - base) / (neck - base)) ** 1.7

export function shaft() {
  const shape = new Shape()
  shape.crease = 50
  const profile = new Profile(1.09, 0).line('bronze', [1.09, 0.05]).roll('bronze', 0.35, 0.08, 4).line('bronze', [1.03, 0.36], [1.02, 0.41])
    .ovolo('bronze', 0.955, 0.49, 1).cavetto('bronze', 1.0, 0.57, 1).line('bronze', [1.0, 0.61]).roll('bronze', 0.79, 0.055, 4).line('bronze', [0.93, 0.8], [0.92, base], [0.87, base])
  lathe(shape, profile, 30)

  // One flute: four points across, half-round ends; a fillet joins it to the next.
  const across = [-1, -0.45, 0.45, 1], pitch = 360 / flutes * degrees, half = pitch * 0.405, end = 0.115, depth = 0.058
  const low = base + 0.09, high = neck - 0.07
  const levels: [y: number, open: number][] = [[base, 0], [low, 0], [low + end * 0.1, 0.44], [low + end * 0.4, 0.8], [low + end, 1], [5, 1], [high - end, 1], [high - end * 0.4, 0.8], [high - end * 0.1, 0.44], [high, 0], [neck, 0]]
  const rows = levels.map(([y, open]) => Array.from({ length: flutes * 4 }, (_, i): V => {
    const s = across[i % 4] * open, a = Math.floor(i / 4) * pitch + s * half
    const r = radius(y) - depth * Math.sqrt(Math.max(0, open * open - s * s))
    return [r * Math.cos(a), y, -r * Math.sin(a)]
  }))
  // Pale arrises and deep channels, as in the sheet's detail.
  const deep: Tint = [0.12, 0.52, 0.54]
  return shape.grid('turquoise', rows, { closed: true, vertexTint: (j, i) => levels[j][1] && i % 4 % 3 ? deep : 1 })
}

export function capital() {
  const shape = new Shape()
  shape.crease = 50
  lathe(shape, new Profile(head, neck).line('bronze', [0.79, neck]).roll('bronze', neck + 0.19, 0.075, 4).line('bronze', [0.79, neck + 0.22], [0.765, neck + 0.23], [0.765, neck + 0.3], [0.79, neck + 0.31])
    .roll('bronze', bell, 0.085, 4).line('bronze', [0.77, bell]), 28)

  const flare = (y: number) => { const t = Math.max(0, (y - bell) / (ring - bell)); return 0.775 + 0.14 * t + 0.285 * t ** 2.1 }
  // Sixteen tile panels with pale joints between them.
  const joint = 0.012, panels = 16, heights = [bell, bell + 0.35, bell + 0.7, ring]
  const rows = heights.map(y => Array.from({ length: panels * 2 }, (_, i): V => {
    const r = flare(y), a = (Math.floor(i / 2) + 0.5) / panels * 2 * Math.PI + (i % 2 ? 1 : -1) * joint / r
    return [r * Math.cos(a), y, -r * Math.sin(a)]
  }))
  shape.grid((_, i) => i % 2 ? 'tile' : 'marble-shade', rows, { closed: true, tint: (j, i) => i % 2 ? 0.78 + 0.05 * ((i * 5 + j * 3) % 5) : 1 })

  lathe(shape, new Profile(flare(ring) - 0.01, ring - 0.01).line('gold', [1.225, ring - 0.005]).roll('gold', abacus, 0.045, 2), 28)
  // Abacus: bevelled below, a plain slab, and a narrow shadow gap under the beam.
  const [a, b] = [1.26, 1.45], square = (r: number, y: number): V[] => [[r, y, r], [r, y, -r], [-r, y, -r], [-r, y, r]]
  shape.grid('marble', [square(a, abacus), square(b - 0.03, abacus + 0.12), square(b, abacus + 0.12), square(b, top - 0.045), square(b - 0.1, top - 0.045), square(b - 0.1, top)], { closed: true, tint: j => j === 4 ? 0.7 : 1 })
  shape.face('marble', square(a, abacus).reverse(), 0.86)

  // Leaves follow the bell and curl out under the abacus.
  const wrap = (part: Shape, angle: number, start: number, curl: number, height: number) => shape.add(part.map(([u, v, h]) => {
    const y = start + v, slope = (flare(y + 0.02) - flare(y - 0.02)) / 0.04, l = Math.hypot(1, slope)
    const r = flare(Math.min(y, ring + 0.05)) + h / l + curl * Math.max(0, v / height) ** 3, w = angle + u / (r * 0.94)
    return [r * Math.cos(w), y - h * slope / l - curl * 0.5 * Math.max(0, v / height) ** 5, -r * Math.sin(w)]
  }))
  const large = leaf({ width: 1.2, height: 0.8, relief: 0.062, lobes: 10, facets: 3, rows: [0, 0.4, 0.78, 1], stalk: 0.085 })
  const small = leaf({ width: 0.52, height: 0.4, relief: 0.045, lobes: 6, facets: 2, rows: [0, 0.55, 1], stalk: 0.055 })
  const stem = (length: number, w: number): Shape => vine([0, length].map((v): P => [0, v]), w * 1.1, w, 0.05, { round: true })
  for (let i = 0; i < 6; i++) {
    const angle = (i + 0.5) * 60 * degrees
    wrap(stem(0.24, 0.085), angle, bell, 0, 1)
    wrap(large, angle, bell + 0.23, 0.16, 0.8)
    wrap(stem(0.14, 0.06), angle + 30 * degrees, bell, 0, 1)
    wrap(small, angle + 30 * degrees, bell + 0.13, 0.05, 0.4)
  }
  return shape
}
