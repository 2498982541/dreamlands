import { random } from '../../../src/core/random.ts'
import { Euler, Quaternion } from 'three'
import { V, anchor, joint, between, curve, seq, min, max, smooth, tri, quad, guideNormal, crease, sin, cos, PI, sat, point, cap } from './mesh.ts'

export const turn = (x: number, y = 0, z = 0) => new Quaternion().setFromEuler(new Euler(x, y, z, 'ZXY'))
export const root = joint('pelvis', V(0, 3.5, 0))
export const body = joint('breast', V(0, 3.6, .1), root)
root.move = (t, fly) => V(0, fly ? .39 * sin(t - .38) : 0, 0)
body.turn = (t, fly) => turn(fly ? .047 * cos(t - .2) : -.013 * sin(t))
anchor('seat', V(0, 5.12, .94), body)
const neck = [body]
for (const [i, [z, y]] of [[1.96, 4.62], [2.23, 5.38], [2.39, 6.12], [2.71, 6.65], [3.18, 6.94]].entries()) {
  const j = joint('neck' + (i + 1), V(0, y, z), neck[i])
  j.turn = (t, fly) => turn(fly ? .037 + .011 * cos(t - .52 * i) : .008 * sin(t - .37 * i))
  neck.push(j)
}
export const skull = joint('head', V(0, 6.9, 3.61), neck[5])
skull.turn = (t, fly) => turn(fly ? -.44 - .08 * cos(t - 1.4) : .019 * sin(t - 2), fly ? 0 : .026 * sin(t))
neck.push(skull)
export const jaw = joint('jaw', V(0, 6.61, 3.49), skull)
jaw.turn = (t, fly) => turn((fly ? .004 : .002) * (1 + sin(t)))
export const tail = [body]
for (const [i, [z, y]] of [[-1.15, 3.5], [-2.3, 3.06], [-3.48, 2.29], [-4.34, 1.79]].entries()) {
  const j = joint('tail' + (i + 1), V(0, y, z), tail[i])
  j.turn = (t, fly) => turn(fly ? .079 + .042 * cos(t - .54 * i) : .009 * sin(t - .4 * i), .026 * sin(t - .45 * i))
  tail.push(j)
}

// From poll to tail, pairs describe the dorsal and ventral outlines in Z,Y.
const trunk = [
  [3.65, 7.43, 3.6, 6.53, .35],
  [3.18, 7.44, 3.28, 6.46, .47],
  [2.67, 7.24, 3.08, 6.33, .53],
  [2.22, 6.85, 2.99, 6.08, .57],
  [1.91, 6.31, 3.03, 5.74, .63],
  [1.72, 5.79, 3.21, 5.32, .76],
  [1.49, 5.34, 3.41, 4.84, .98],
  [1.19, 5.13, 3.42, 4.13, 1.26],
  [.78, 5.12, 3.15, 3.35, 1.4],
  [.24, 5.18, 2.57, 2.76, 1.37],
  [-.41, 5.10, 1.78, 2.42, 1.24],
  [-1.04, 4.87, .85, 2.32, 1.18],
  [-1.72, 4.45, -.05, 2.37, 1.12],
  [-2.38, 3.91, -1.02, 2.39, 1.00],
  [-3.05, 3.23, -1.94, 2.25, .77],
  [-3.78, 2.50, -2.86, 1.95, .54],
  [-4.41, 1.89, -3.86, 1.60, .32],
  [-4.92, 1.39, -4.83, 1.31, .065],
]
const pitch = [.03, .47, .87, 1.24, 1.61, 1.97, 2.31, 2.64, 2.97, 3.3, 3.65, 4, 4.35,
  4.72, 5.09, 5.47, 5.87, 6.27, 6.73, 7.24, 7.79, 8.36, 8.91, 9.46, 10, 10.55, 11.12, 11.69,
  12.22, 12.74, 13.22, 13.65, 14.06, 14.44, 14.81, 15.14, 15.45, 15.74, 16, 16.24, 16.45, 16.65, 16.83, 17]

function base(t: number, a: number) {
  const [z1, y1, z2, y2, r] = curve(trunk, t)
  const k = (1 - cos(a)) * .5
  return V(r * sin(a), y1 + (y2 - y1) * k, z1 + (z2 - z1) * k)
}

const cols = 19
function scale(x: number, y: number, h: number, tone: number) {
  const a = 2 * PI * x / cols
  y = (y + .31) * (pitch.length - 1) / (pitch.length - .39)
  const i = max(0, min(pitch.length - 2, Math.floor(y)))
  const t = pitch[i] + (pitch[i + 1] - pitch[i]) * (y - i)
  const p = base(t, a)
  const axis = base(min(t + .05, 17), a).sub(base(max(t - .05, 0), a))
  const n = base(t, a + .01).sub(base(t, a - .01)).cross(axis).normalize()
  const b = t < 9 ? between(neck, 6 * sat((8 - t) / 8)) : between(tail, 4 * sat((t - 11) / 5.4))
  const seat = 1 - .84 * smooth((cos(a) - .73) / .27) * smooth((t - 5.7) / 1.2) * smooth((10.3 - t) / 1.3)
  const relief = (.024 + .022 * smooth((t - 2) / 4)) * seat * (1 - .9 * smooth((t - 12.6) / 4.4))
  const id = point(p.addScaledVector(n, relief * h), b, tone)
  return guideNormal(id, n.addScaledVector(axis.normalize(), -.115 * seat).multiplyScalar(h ? 1.3 : 4))
}

// A zigzag seam is shared by the scalloped ends of one row and the roots of the next.
export function torso() {
  const rnd = random('scrimshaw')
  const rows = pitch.map((_, r) => seq(cols * 4, j => {
    const k = j % 4
    const cut = [0, .273, .5, .727][k]
    const y = [.61, .40, 0, .40][k]
    const x = Math.floor(j / 4) + cut + .5 * r
    const t = r + y - .31
    return scale(x, t, 0, .44)
  }))
  cap('scales', rows[0].slice().reverse(), point(V(0, 6.95, 3.82), skull))
  for (let r = 0; r < rows.length - 1; r++) {
    const get = (k: number, j: number) => rows[k][(j + 4 * cols) % (4 * cols)]
    for (let j = 0; j < cols; j++) {
      const x = j + .5 * (r + 1), y = r + .5
      const upper = seq(5, k => get(r, j * 4 + k))
      const lower = seq(5, k => get(r + 1, j * 4 - 2 + k))
      const tone = .75 + .22 * rnd()
      const center = scale(x, y, .62, tone)
      const ridge = [[-.47, -.109, .41], [-.26, .511, .954], [0, .751, 1.04], [.26, .511, .954], [.47, -.109, .41]]
        .map(([u, v, h]) => scale(x + u, y + v, h, tone * (.92 + .07 * h)))
      const edge = ridge.map(k => crease(k, tone * .46))
      for (let k = 0; k < 4; k++) {
        tri('scales', center, upper[k], upper[k + 1])
        tri('scales', center, ridge[k + 1], ridge[k])
        quad('scales', edge[k], edge[k + 1], lower[k + 1], lower[k])
      }
      tri('scales', center, ridge[0], upper[0])
      tri('scales', center, upper[4], ridge[4])
      tri('scales', upper[0], edge[0], lower[0])
      tri('scales', edge[4], upper[4], lower[4])
    }
  }
  cap('scales', rows.at(-1)!, point(V(0, 1.28, -5), tail[4]))
}
