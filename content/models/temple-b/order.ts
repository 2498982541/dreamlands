import { face, turn, courses, rect, seq, tau, radial, unit, sin, cos, type P } from './stone.ts'
import { fan, stem, type Ground } from './ginkgo.ts'

export function shaft() {
  turn(44, [[1.15, 3.2], [1.15, 3.33, 'bronze'], [1.11, 3.43, 'gold'], [1.04, 3.48, 'gold'],
    [1, 3.49, 'bronze'], [.99, 3.63, 'bronze'], [1.06, 3.7, 'gold'], [1.085, 3.78, 'gold'],
    [1.064, 3.86, 'gold'], [.98, 3.93, 'gold'], [.925, 3.93, 'bronze'], [.925, 4.03, 'gold'], [.9, 4.06, 'gold']])
  // Rounded stops and a slight swelling below the middle of the shaft.
  const flutes = 22
  const cuts = [-.5, -.392, -.31, -.18, 0, .18, .31, .392]
  const groove = [0, 0, .023, .056, .072, .056, .023, 0]
  const slope = [0, .09, .8, .56, 0, -.56, -.8, -.09]
  const section = (h: number, r: number, amount: number, cap: number) =>
    seq(flutes * cuts.length, i => {
      const k = i % cuts.length
      const a = (Math.floor(i / cuts.length) + cuts[k]) * tau / flutes
      const w = groove[k] / .072
      const p = radial(a, r - amount * groove[k], h + cap * w)
      const b = a + amount * slope[k]
      const normal = unit(sin(b), .014 - (amount > .5 ? cap * w * 13 : 0), cos(b))
      return { p, normal, t: 1 - .49 * amount * w }
    })
  const rows = [section(4.06, .9, 0, 0), section(4.195, .901, 0, -.08), section(4.22, .901, 1, -.033),
    section(6.6, .894, 1, 0), section(9.35, .858, 1, 0), section(12.26, .798, 1, 0),
    section(12.296, .797, .96, .056), section(12.303, .797, .035, .094), section(12.44, .795, 0, 0)]
  for (const start of [true, false]) {
    const edge = rows[start ? 0 : rows.length - 1], rim = rows[start ? 1 : rows.length - 2]
    const connect = (a: typeof edge) => {
      if (start) a.reverse()
      face('turquoise', a.map(v => v.p), a.map(v => v.t), a.map(v => v.normal))
    }
    for (let i = 0; i < edge.length; i += 4) {
      const j = (i + 4) % edge.length
      connect([edge[i], rim[i], rim[i + 1]])
      connect([edge[i], rim[i + 1], rim[i + 2]])
      connect([edge[i], rim[i + 2], edge[j]])
      connect([edge[j], rim[i + 2], rim[i + 3]])
      connect([edge[j], rim[i + 3], rim[j]])
    }
  }
  for (let j = 2; j < rows.length - 1; j++) {
    const lo = rows[j - 1], hi = rows[j]
    for (let i = 0; i < lo.length; i++) {
      const k = (i + 1) % lo.length
      const v = [lo[i], lo[k], hi[k], hi[i]]
      face('turquoise', v.map(b => b.p), v.map(b => b.t), v.map(b => b.normal))
    }
  }
}
const bell = (v: number) => .785 + .16 * v + .38 * v * v
export function capital() {
  turn(44, [[.795, 12.44], [.855, 12.465, 'bronze'], [.88, 12.515, 'gold'], [.85, 12.58, 'gold'],
    [.795, 12.602, 'bronze'], [.795, 12.702, 'gold'], [.87, 12.73, 'bronze'], [.905, 12.785, 'gold'],
    [.89, 12.85, 'gold'], [.84, 12.9, 'gold'], [.785, 12.9, 'bronze']])
  const patch = (u: number, v: number) => radial(u * tau / 36, bell(v), 12.9 + v)
  for (let i = 0; i < 36; i++) for (let j = 0; j < 4; j++) {
    const b = j / 4, t = (j + 1) / 4
    const quad = (l: number, r: number, h: number, H: number): P[] => [patch(l, h), patch(r, h), patch(r, H), patch(l, H)]
    face('turquoise', quad(i, i + .97, b, t - .006), .86 + .09 * sin(i * 7.8 + 3.7 * j))
    face('turquoise', quad(i + .97, i + 1, b, t), .41)
    face('turquoise', quad(i, i + .97, t - .006, t), .53)
  }
  for (let j = 0; j < 12; j++) {
    const ground: Ground = (x, v, d) => radial(j * tau / 12 + .33 + x / bell(v), bell(v) + d - .009, 12.9 + v)
    const large = j % 2 === 0
    const height = large ? .18 : .12
    stem(ground, [[0, 0], [0, height / 2], [0, height]], large ? .06 : .04)
    fan(ground, 0, height, large ? .95 : .424, large ? .77 : .405, 0, large ? 10 : 6)
  }
  turn(36, [[bell(1), 13.9], [1.37, 13.94, 'gold'], [1.37, 14.02, 'gold']])
  courses([[1.37, 14.02], [1.44, 14.07], [1.44, 14.1]], (r, h) => rect(0, h, 0, r, r))
  face('marble', rect(0, 14.02, 0, 1.37, 1.37).reverse())
}

export function engaged() {
  const section = (r: number, h: number) => seq<P>(33, i => {
    const a = (i - 16) * tau / 64
    const d = r - (i % 2 && h > 4 && h < 12.5 ? .052 : 0)
    return [d * sin(a), h, (.8 + d * cos(a)) * (1 - Math.abs(i - 16) ** 16 / 16 ** 16)]
  })
  courses([[1.1, 3.2], [1.1, 3.41, 'bronze'], [.94, 3.49, 'gold'], [.94, 3.68, 'bronze'], [1.03, 3.8, 'gold'],
    [.92, 3.96, 'gold'], [.84, 4.1, 'bronze'], [.82, 6.81, 'turquoise'], [.75, 9.53, 'turquoise'],
    [.72, 12.44, 'turquoise'], [.84, 12.53, 'gold'], [.75, 12.67, 'bronze'], [.86, 12.88, 'gold'],
    [1, 13.49, 'tile'], [1.23, 13.87, 'tile'], [1.28, 13.95, 'gold'], [1.28, 14.1]], section, false)
  for (const s of [-1, 0, 1]) {
    const ground: Ground = (x, y, d) => {
      const r = .86 + Math.min(.61, y) * .23 + Math.max(0, y - .61) * .60
      const p = radial(s * .73 + x / r, r + d, 12.9 + y)
      p[2] += .8
      return p
    }
    fan(ground, 0, 0, .69, .89, 0, 6)
  }
}
