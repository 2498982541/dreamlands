import { face, courses, seq, sides, PI, sin, cos, type P } from './stone.ts'
import { plane, fan, stem } from './ginkgo.ts'

export function masonry(x: number, y: number, z: number, w: number, h: number, n: number, m: number, flip: boolean) {
  const dx = w / n, dy = h / m
  const margin = .016
  const point = (u: number, v: number, d: number): P => [x + (flip ? w - u : u), y + v, z + (flip ? -d : d)]
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const course = (r: number, d: number): P[] => [
      point(i * dx + r, j * dy + r, d), point((i + 1) * dx - r, j * dy + r, d),
        point((i + 1) * dx - r, (j + 1) * dy - r, d), point(i * dx + r, (j + 1) * dy - r, d)]
    courses([[0, 0], [margin, .014, 'marble', .61]], course)
    const t = .955 + .03 * sin(i * 6.7 + j * 2.3) + .015 * cos(j * 3 - i * 1.4)
    face('marble', course(margin, .014), [t * .93, t * .98, t, t * .98])
  }
}

export function blindArch(centre: boolean) {
  const radius = centre ? 3.68 : 2.35
  const spring = centre ? 9.08 : 9.39
  const arch = (d: number, z: number): P[] => {
    const r = radius + d
    return [[-r, 3.2, z], ...seq<P>(25, i => [-r * cos(i * PI / 24), spring + r * sin(i * PI / 24), z]), [r, 3.2, z]]
  }
  courses([[0, -.02], [0, .12, 'marble-shade'], [.06, .18], [.11, .18, 'gold'], [.11, .13, 'bronze'],
    [.36, .13, 'tile'], [.36, .23, 'gold'], [.44, .23, 'gold'], [.5, .17], [.57, .17], [.72, -.02]], arch, false)
  for (const s of sides) {
    const x = s * (radius + .33)
    courses([[.47, 3.2], [.47, 3.55], [.4, 3.67], [.31, 3.73, 'gold'], [.28, 3.79],
      [.28, spring - .42], [.31, spring - .36, 'gold'], [.31, spring - .25, 'bronze'], [.41, spring - .14, 'gold'],
      [.42, spring]], (r, y) => [[x - r, y, .11], [x - r, y, r + .22], [x + r, y, r + .22], [x + r, y, .11]], false)
    face('marble', [[x - .42, spring, .64], [x + .42, spring, .64], [x + .42, spring, .11], [x - .42, spring, .11]])
  }
  if (!centre) return
  const arc = (r: number, z: number) => seq<P>(48, i => [r * cos(i * PI / 24), 9.12 + r * sin(i * PI / 24), z])
  courses([[2.84, -.02], [2.84, .13], [2.69, .2], [2.57, .2, 'gold'], [2.5, .09, 'bronze']], arc)
  const disk = arc(2.5, .09)
  for (let i = 0; i < 48; i++)face('turquoise', [disk[i], disk[(i + 1) % 48], [0, 9.12, .09]], .85)
  const ground = plane(.09)
  fan(ground, 0, 7.07, 2.83, 4, 0, 12)
  for (const s of sides) {
    stem(ground, [[.23, 7.32], [.64, 7.55], [1.29, 7.88], [1.58, 8.24], [1.73, 8.76]].map(([x, y]) => [s * x, y]), .115)
    fan(ground, 1.72 * s, 8.71, .79, .95, .12 * s, 8)
  }
}

export function anta() {
  courses([[.69, 3.2], [.69, 3.52], [.61, 3.64], [.61, 3.75], [.55, 3.82],
    [.55, 13.68], [.64, 13.81], [.64, 13.91], [.69, 13.95], [.69, 14.1]],
    (w, y) => [[-w, y, -.024], [-w, y, w * .52], [w, y, w * .52], [w, y, -.024]], false)
}
