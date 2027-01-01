import { skull, jaw } from './body.ts'
import { V, PI, sin, cos, seq, curve, sat, bell, smooth, between, point, quad, band, cap, type Mat } from './mesh.ts'

// In the close-up's pixel units. U follows the bridge of the nose to the poll.
const profile = [
  [-12, 5, -12, 10], [-6, 21, -24, 19], [12, 34, -43, 29], [35, 40, -52, 32], [55, 42, -51, 29],
  [76, 42, -45, 25], [100, 44, -49, 24], [134, 49, -56, 27], [165, 55, -69, 34], [192, 63, -81, 42],
  [219, 72, -91, 49], [247, 76, -87, 47], [274, 75, -73, 41], [300, 67, -47, 35], [322, 48, -9, 24], [330, 32, 14, 10]
]
function horse(x: number, u: number, v: number) {
  return V(x / 164, (980 + .635 * u + .773 * v) / 164, (810 - .773 * u + .635 * v) / 164)
}

const angles = [0, .13, .26, .39, .52, .66, .8, .94, 1.08, 1.22, 1.36, 1.5, 1.64, 1.78,
  1.88, 1.93, 1.975, 2.015, 2.062, 2.13, 2.23, 2.38, 2.55, 2.71, 2.87, 3, PI]
const last = angles.length - 1
function section(t: number, j: number, side: number) {
  const [u, hi, lo, w] = curve(profile, t)
  const mouth = smooth((u + 10) / 13) * smooth((82 - u) / 17)
  const a = angles[j] + (.23 - .15 * bell((u - 57) / 26)) * mouth * bell((j - 16) / 3)
  let v = hi + (lo - hi) * .5 * (1 - cos(a))
  const width = sin(a)
  let x = w * width
  const feature = (du: number, dv: number, su: number, sv: number) => bell(du / su) * bell(dv / sv)
  // Zygomatic ridge, cheek hollow, masseter, and paired tendons on the bridge.
  x += width * (
    8 * feature(u - 174, v - .24 * (u - 183), 51, 10) - 4 * feature(u - 151, v + 14, 39, 9)
    + 8 * feature(u - 218, v + 39, 47, 31) - 5 * feature(u - 252, v - 29, 20, 15)
    + 6 * feature(u - 220, v - 55, 43, 18) + 3 * feature(u - 102, v - 14, 55, 9)
    + 5.8 * feature(u - 107, v + 33, 49, 9) + 2 * feature(u - 122, v + 23, 50, 6) - 2 * feature(u - 126, v - .26 * (u - 92), 46, 6))
  v += 2.7 * bell((a - .26) / .16) * bell((u - 146) / 80)
  v += 4.6 * bell((u - 217) / 16) * bell((a - .32) / .28)
  x += width * (4 * feature(u - 94, v - .3 * (u - 80), 42, 5) + 3 * feature(u - 250, v - 25, 15, 19))
  const slit = bell((j - 16) / .68)
  x += mouth * (3 * bell((j - 14) / 1.4) + 2.7 * bell((j - 19) / 1.6) - 6 * slit)
  const b = between([skull, jaw], smooth((j - 13) / 6) * sat((248 - u) / 90))
  return point(horse(x * side, u, v), b, (.81 - .73 * slit * mouth) * (1 - .12 * bell((v + 16) / 13)))
}
const stations = [0, .45, .95, 1.45, 1.8, 2.2, 2.55, 2.88, 3.17, 3.46, 3.8, 4.13, 4.4, 4.6, 4.8, 5,
  5.29, 5.68, 6.1, 6.46, 6.81, 7.12, 7.44, 7.75, 8, 8.25, 8.5, 8.78, 9.07, 9.36, 9.67, 10, 10.3,
  10.59, 10.91, 11.22, 11.54, 11.9, 12.25, 12.61, 12.95, 13.25, 13.6, 14, 14.5, 15]
export function face() {
  const grid = stations.map(t => seq(last * 2, k => section(t, k <= last ? k : 2 * last - k, k <= last ? 1 : -1)))
  const openings = [3, 27]
  for (const side of [1, -1]) {
    const index = (i: number, j: number) => grid[i][(j * side + 2 * last) % (2 * last)]
    for (let i = 0; i < stations.length - 1; i++)for (let j = 0; j < last; j++) {
      if (j >= 4 && j < 12 && openings.some(o => i >= o && i < o + 8)) continue
      const k = side === 1 ? j : j + 1
      quad('hide', index(i, k), index(i, k + side), index(i + 1, k + side), index(i + 1, k))
    }
    for (const o of openings) {
      const border = seq(32, k => {
        const m = k % 8
        return [index(o + m, 4), index(o + 8, 4 + m), index(o + 8 - m, 12), index(o, 12 - m)][Math.floor(k / 8)]
      })
      socket(border, side, o === 27)
    }
    ear(side)
  }
  cap('hide', grid[0].slice().reverse(), point(horse(0, -15, -4), between([skull, jaw], .49)))
  cap('hide', grid.at(-1)!, point(horse(0, 333, 25), skull))
}
function socket(border: number[], side: number, eye: boolean) {
  const orient = (ring: number[]) => side === 1 ? ring.reverse() : ring
  let prev = orient(border)
  function course(m: Mat, shape: (s: number, c: number) => number[]) {
    const ring = orient(seq(32, k => {
      const t = PI * (k - 4) / 16
      const [x, u, v, tone] = shape(sin(t), cos(t))
      return point(horse(x * side, u, v), skull, tone)
    }))
    band(m, prev, ring)
    prev = ring
  }
  if (eye) {
    // Weight the upper lid. Pull the inside corner down to the tear duct.
    for (const [rx, ry, x, brow, tone] of [
      [23.7, 21, 47, 6, .83], [21.8, 17.5, 47, 10, .93], [21, 14, 43, 9, .62], [19, 12, 43, 6, .44],
      [17, 10, 46, 5, .91], [15, 8, 46, 3, .72], [14, 7, 43.5, 1, .25]
    ]) course('hide', (s, c) => {
      const upper = Math.max(c, 0)
      return [x - 2 * c + 6.8 * s + brow * upper + 6.7, 218 + rx * s + ry * .48 * c, 32 - 8 * s + ry * c * (1 - .45 * s * s) - 1.9 * s * s, tone]
    })
    for (const [r, x, tone] of [[.94, 42.9, .18], [.81, 45.8, .83], [.63, 47, .96], [.42, 47.8, .29], [.34, 48, .06]])
      course('eye', (s, c) => [x + (6.8 * s - 2 * c) * r + 6.7, 218 + r * (13.9 * s + 3.65 * c), 32 + r * (-8 * s + 6.95 * c * (1 - .45 * s * s) - 1.9 * s * s), tone])
    cap('eye', prev, point(horse(side * 55, 218, 32), skull, .06))
  } else {
    for (const [rx, ry, x, lip, tone] of [
      [21, 17, 26, 4, .86], [19, 15, 31, 6, .99], [18, 12, 32, 8, .94], [16, 10, 31, 9, .83],
      [15, 9, 28, 8, .55], [14, 8, 25, 4, .28], [12, 7, 20, 2, .1], [9, 5, 13, 0, .04]
    ]) course('hide', (s, c) => {
      const fold = Math.max(0, s) * (.8 + .2 * c)
      return [x + lip * fold - .6 * c + 4.5 * s, 30 + rx * s - ry * .31 * c, 14 + ry * c * (1 - .21 * s) + 7 * s + 1.6 * s * s, tone]
    })
    cap('hide', prev, point(horse(10 * side, 30, 14), skull, .03))
  }
}

function ear(side: number) {
  const rows = [
    [0, .105, .135, 0], [.16, .118, .147, .17], [.26, .115, .148, .62],
    [.45, .099, .123, 1], [.67, .07, .09, .97], [.86, .044, .058, .68], [.97, .019, .024, .21]
  ]
  const base = V(side * .172, 7.254, 3.65)
  const axis = V(side * .105, .592, .326 + .053 * side)
  const right = V(.8, 0, -side * .60)
  const back = axis.clone().cross(right).normalize()
  const rings = seq(13, i => {
    const [t, w, d, fold] = curve(rows, i / 2)
    const c = base.clone().addScaledVector(axis, t)
    return seq(20, j => {
      const a = j * PI / 10
      const cup = .86 * fold * bell(((j - 15) / 2.58) ** 2)
      const p = c.clone().addScaledVector(right, w * cos(a)).addScaledVector(back, d * (sin(a) + cup))
      return point(p, skull, .87 - .64 * cup)
    })
  })
  cap('hide', rings[0].slice().reverse(), point(base, skull))
  rings.slice(1).forEach((r, i) => band('hide', rings[i], r))
  cap('hide', rings.at(-1)!, point(base.add(axis), skull))
}
