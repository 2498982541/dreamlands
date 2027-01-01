import { Vector3 } from 'three'
import { root, turn } from './body.ts'
import { V, point, joint, band, cap, seq, curve, cos, sin, PI, between, bell, sat, type Joint } from './mesh.ts'

// Height, fore-aft centre, width, depth, tilt of the section, articulation.
const legSections = [
  [3.72, .8, .36, .46, .08, 0], [3.37, .94, .5, .61, .14, .17],
  [3.06, 1, .6, .71, .25, .57], [2.8, .84, .61, .64, .42, .91],
  [2.55, .55, .54, .56, .61, 1], [2.26, .21, .42, .48, .63, 1.15],
  [2.02, -.04, .36, .39, .46, 1.31], [1.81, -.11, .38, .389, .12, 1.54],
  [1.6, -.103, .33, .32, .04, 1.82], [1.31, -.05, .281, .25, .05, 2],
  [1.03, -.005, .252, .236, .04, 2], [.73, .024, .265, .241, .06, 2],
  [.52, .055, .306, .298, .08, 2], [.34, .082, .39, .397, .11, 2],
  [.22, .088, .417, .425, .06, 2], [.106, .086, .385, .383, .02, 2], [.017, .068, .24, .28, 0, 2]
]
export function leg(s: number) {
  const suffix = s > 0 ? 'L' : 'R', step = .42 * s
  const thigh = joint('thigh' + suffix, V(.74 * s, 3.47, .69), root)
  const shin = joint('shin' + suffix, V(.95 * s, 2.81, .96), thigh)
  const foot = joint('hock' + suffix, V(.95 * s, 1.78, -.12 + step), shin)
  thigh.turn = (t, f) => turn(f ? .52 + .062 * cos(t) + s * .13 : 0, 0, f ? -s * .195 : 0)
  shin.turn = (_, f) => turn(f ? .59 : 0)
  foot.turn = (t, f) => turn(f ? -.39 + .08 * sin(t) : 0)
  function ring(t: number, phase = 0, lip = 0) {
    return seq(27, j => {
      const a = j * PI * 2 / 27
      const scallop = cos(a * 9 + phase * PI)
      const [y, z, r, d, tilt, w] = curve(legSections, t + (lip ? .139 * scallop : 0))
      const b = between([thigh, shin, foot], 2 * sat(w * .5))
      const c = V(s * (.968 - .32 * sat((y - 2.34) / 1.39)), y, z + step * sat((3.11 - y) / 1.54))
      const plate = lip * (.018 + .008 * scallop)
      const D = (d + plate) * sin(a)
      const tendon = .05 * bell((y - 1.45) / .54) * cos(4 * a + .7)
      const muscle = 1 + .04 * sin(3 * a + .72 * y) + .031 * cos(5 * a - 1.8 * y) + tendon
      c.add(V((r + plate) * cos(a) * muscle, -sin(tilt) * D, cos(tilt) * D))
      return point(c, b, lip < 0 ? .47 : .83 + .064 * scallop)
    })
  }
  const course = [1.02, 1.75, 2.44, 3.04, 3.57, 4.06, 4.54, 5.05, 5.62, 6.26, 6.99,
    7.65, 8.22, 8.72, 9.21, 9.73, 10.26, 10.86, 11.53]
  const rings = [ring(0), ...course.flatMap((t, k) => [ring(t, k, 1), ring(t + .073, k, -.24)]),
  ring(12.14), ring(13), ring(14), ring(15), ring(16)]
  cap('hide', rings[0].slice().reverse(), point(V(.64 * s, 3.78, .84), thigh))
  rings.slice(1).forEach((r, i) => band('hide', rings[i], r))
  const ankle = V(.96 * s, .21, .074 + step)
  cap('hide', rings.at(-1)!, point(V(ankle.x, 0, ankle.z), foot))
  for (const [i, a] of [-.768, .043, 1, PI + .16].entries()) {
    const toe = joint('toe' + i + suffix, ankle, foot)
    toe.turn = (t, f) => turn(f ? (i === 3 ? -.45 : .39) + .05 * cos(t) : 0)
    digit(ankle, s * a, [.81, 1.14, .94, .56][i], foot, toe)
  }
}

function digit(p: Vector3, a: number, len: number, foot: Joint, toe: Joint) {
  const forward = V(sin(a), 0, cos(a)), right = V(cos(a), 0, -sin(a))
  const anchor = (dist: number, h: number) => V(p.x, h, p.z).addScaledVector(forward, dist)
  let prev: number[] = []
  function section(dist: number, h: number, width: number, r: number, angle: number, light: number, nail = false) {
    const up = V(0, cos(angle), 0).addScaledVector(forward, sin(angle))
    const c = anchor(dist, h)
    const ring = seq(12, j => {
      const t = j * PI / 6
      const high = sin(t)
      const x = c.clone().addScaledVector(right, cos(t) * width * (nail ? 1 - .18 * high : 1))
      x.addScaledVector(up, high * r)
      if (!nail) x.y = Math.max(.003, x.y)
      return point(x, between([foot, toe], sat((dist - .1) / .27)), light)
    })
    if (prev.length) band(nail ? 'claw' : 'hide', prev, ring)
    else cap('hide', ring.slice().reverse(), point(c, foot))
    prev = ring
  }
  section(.087, .248, .165, .2, 0, .62)
  for (let i = 0; i < 5; i++) {
    const t = .24 + i * .13, height = .21 + .056 * cos(PI * t * 1.8), r = .192 + .018 * cos(PI * t * 4)
    section(len * t, height + .018, r, r, 0, .94)
    section(len * (t + .047), height + .018, r - .012, r - .014, 0, .62)
  }
  section(len * .915, .222, .188, .197, -.21, .9)
  section(len, .264, .157, .156, -.19, .88)
  section(len + .041, .282, .16, .143, -.17, .93)
  section(len + .054, .279, .121, .112, -.12, .33)
  // The dorsal curve rolls over a much tighter concave cutting edge.
  for (const [z, h, r, theta] of [
    [.066, .285, .117, -.12], [.123, .287, .115, .07], [.209, .269, .104, .31],
    [.276, .231, .086, .65], [.337, .166, .062, 1], [.373, .091, .038, 1.29], [.389, .038, .016, 1.52]
  ]) section(len + z, h, r * .83, r, theta, .98, true)
  cap('claw', prev, point(anchor(len + .389, .006), toe, .74))
}
