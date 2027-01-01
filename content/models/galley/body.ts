// The painted hull: skin with its wales, keel, ginkgo fans, rosettes of the oars.
import { frames, leaf, middleTimber, type Course } from './hull.ts'
import { along, both, clamp, lathe, lerp, smooth, steps, type P } from './kit.ts'
import { shieldPlaces } from './deck.ts'
import { aft, bowCrop, deck, fore, hull, sheet, tholes, turquoise, wall } from './measures.ts'

const bandEnd = [sheet(1160, 0)[0], sheet(1188, 0)[0]]

function courses(u: number): Course[] {
  const { band, sheer, keel, length } = hull.station(u), e = clamp((sheer[0] - bandEnd[0]) / (bandEnd[1] - bandEnd[0])), close = 1 - Math.sqrt(1 - e * e)
  const upper = [0.36, 0.34, 0.275, 0.25].map(d => d * band), lower = [0.93, 0.9, 0.81, 0.78].map((d, i) => lerp(d * band, upper[i], close))
  // The flat of the bottom runs out towards both posts.
  const flat = Math.max(0.02, smooth(3.5, 6.5, u) * (1 - smooth(13.5, 16, u)))
  const top = 1 - lower[0] / length, blue = (t: number) => lerp(0.055 * flat + 0.03, top, t)
  const floor = sheer[0] < aft.from - 0.8 ? aft.floor : sheer[0] > fore.from + 0.8 ? fore.floor : deck
  const low = Math.max(0.12, (floor - 0.05 - keel[1]) / (sheer[1] - keel[1]))
  return [
    { h: 0, out: 0, material: 'wood' }, { h: 0.055 * flat, out: 0, material: 'gold' }, { h: 0.055 * flat + 0.005, out: 0.03, material: 'gold' }, { h: 0.055 * flat + 0.025, out: 0.03, material: 'gold' },
    { h: 0.055 * flat + 0.03, out: 0, material: 'paint-blue' }, ...[0.1, 0.24, 0.42, 0.62, 0.82].map((t): Course => ({ h: blue(t), out: 0, material: 'paint-blue' })),
    { d: lower[0], out: 0, material: 'gold' }, { d: lower[1], out: 0.055, material: 'gold' }, { d: lower[2], out: 0.055, material: 'gold' },
    { d: lower[3], out: 0, material: 'paint-ivory', tint: turquoise }, { d: upper[0], out: 0, material: 'gold' }, { d: upper[1], out: 0.045, material: 'gold' }, { d: upper[2], out: 0.045, material: 'gold' },
    { d: upper[3], out: 0, material: 'paint-red' }, { d: 0.07, out: 0.01, material: 'gold' }, { d: 0.06, out: 0.055, material: 'gold' }, { d: 0.005, out: 0.055, material: 'gold' },
    { d: 0, out: 0.035, material: 'paint-red' }, { d: 0, out: -wall - 0.03, material: 'gold' }, { d: 0.01, out: -wall - 0.05, material: 'gold' },
    { d: 0.07, out: -wall - 0.05, material: 'wood-dark', tint: 0.6 }, { d: 0.07, out: -wall, material: 'wood', tint: 0.8 }, { h: lerp(low, 1, 0.45), out: -wall, material: 'wood', tint: 0.9 }, { h: low, out: -wall, material: 'wood' },
  ]
}

/** Gold ring round an oar, its axis outwards. */
const rosette = () => lathe('gold', [[0.4, 0], [0.4, 0.05], [0.35, 0.1], [0.29, 0.1], [0.25, 0.07], [0.21, 0.13], [0.15, 0.13], [0.13, 0.02]], 14, j => [0.7, 1, 1, 0.75, 0.75, 1, 0.6][j], 0, 50)
  .add(lathe('wood-dark', [[0.14, 0.02], [0, 0.021]], 8, () => 0.25))

export function body() {
  const n = hull.last, bend = [13.55, 13.7, 13.85, 14.1, 14.2, 14.3], dense = [...steps(0, n, n * 2).filter(u => u <= 7 || u >= 11 || u % 1 === 0), ...bend].sort((a, b) => a - b)
  const side = hull.shell(courses, dense)

  const small = leaf({ width: 0.76, height: 0.43, relief: 0.055 })
  const fans = [214, 256, 299, 342, 385, 487, 528, 560, 640, 672, 704, 785, 816, 848, 936, 968, 1000, 1094, 1138]
  for (const x of fans) {
    const z = sheet(x, 0)[0], { band, sheer, length } = hull.sheer(z)
    side.add(hull.lay(band > 1.2 ? leaf({ width: 0.92, height: 0.5, relief: 0.055 }) : small, z, sheer[1] - (band > 1.2 ? 0.72 : 0.755) * band * (sheer[1] - hull.station(hull.locate(z, 1).u).keel[1]) / length))
  }
  const [z, y] = bowCrop(478, 738)
  side.add(hull.lay(leaf({ width: 2.7, height: 1.78, relief: 0.1, lobes: 14, facets: 2, rows: [0, 0.35, 0.7, 0.92, 1], stalk: 0.16 }), z, y, 0.06))
  for (const t of tholes) {
    const { at, normal } = hull.skin(t, sheet(0, 331.5)[1])
    side.add(rosette().place(along(at, normal)))
    side.add(lathe('bronze', [[0.27, 0], [0.27, 0.04], [0.17, 0.07], [0.14, 0]], 10).add(lathe('wood-dark', [[0.15, 0], [0, 0.001]], 8, () => 0.25)).place(along([at[0] - wall, at[1], at[2]], [-1, 0, 0])))
  }
  const floor = (z: number) => z < aft.from ? aft.floor : z > fore.from ? fore.floor : deck
  side.add(frames(hull, steps(sheet(262, 0)[0], sheet(1195, 0)[0], 24).filter(z => tholes.every(t => Math.abs(t - z) > 0.35) && shieldPlaces.every(t => Math.abs(t - z) > 0.42)), floor, wall, 'wood-dark'))

  const keel: P[] = [bowCrop(776, 500), bowCrop(787, 535), bowCrop(782, 570), ...[19, 18, 17.5, 17, 16.5, 16, 15.5, 15, 13, 10, 7, 5].map(u => hull.station(u).keel)].reverse() as P[]
  const post: P[] = [sheet(166, 383), sheet(177, 381), sheet(186, 375), ...[3.6, 3, 2.5, 2, 1.5, 1, 0.5].map(u => hull.station(u).keel), sheet(146, 322)].reverse() as P[]
  const whole = both(side).add(middleTimber('gold', [sheet(166, 382), ...keel], 0.13, 0.2, 2))
  return whole.add(middleTimber('gold', post, 0.13, 0.14, 1))
}
