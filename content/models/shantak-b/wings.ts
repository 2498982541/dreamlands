import { random } from '../../../src/core/random.ts'
import { Vector3 } from 'three'
import { body, tail, turn } from './body.ts'
import { V, seq, bell, point, joint, quad, tri, sin, cos, PI, sat, smooth, sqrt, mix, position, type Bind } from './mesh.ts'

// Each row runs from the leading edge through the second knuckle to the trailing point.
const flight = [
  [.68, 4.84, 1.76, .85, 4.16, -.12, .24, 3.05, -2.16],
  [4.20, 5.20, 1.97, 4.49, 5.04, .23, 3.88, 4.35, -2.06],
  [4.46, 5.29, 2.21, 6.17, 5.02, .14, 6.78, 4.05, -2.7],
  [4.68, 5.35, 2.47, 7.79, 5.06, 1.36, 9.39, 4.14, -1.49],
  [4.82, 5.39, 2.77, 9.12, 5.25, 1.85, 10.98, 4.35, -.21]
]
const folded = [
  [.74, 4.75, 1.405, .78, 3.77, .04, .41, 2.94, -2.49],
  [1.459, 4.43, 1.78, 1.52, 3.21, .46, 1.28, 2.48, -1.67],
  [1.711, 4.68, 1.96, 1.963, 3.42, -.02, 1.67, 2.27, -2.49],
  [1.54, 4.916, 1.91, 1.98, 4.13, -.64, 1.53, 1.78, -4.97],
  [.876, 5.035, 1.61, 1.575, 4.96, -1.22, 1.23, 2.9, -4.34]
]
function xyz(row: number[], i: number) {
  return V(row[i], row[i + 1], row[i + 2])
}
function rib(pose: number[][], i: number, u: number) {
  const row = pose[i]
  const a = xyz(row, 0), b = xyz(row, 3), c = xyz(row, 6)
  const bulge = b.sub(a.clone().lerp(c, .5))
  return a.lerp(c, u).addScaledVector(bulge, 4 * u * (1 - u))
}
function sail(t: number, u: number, fold: boolean) {
  const pose = fold ? folded : flight
  const i = Math.min(3, Math.floor(t)), f = t - i
  const p = rib(pose, i, u).lerp(rib(pose, i + 1, u), f)
  const arc = sqrt(f * (1 - f)) * 2
  const bow = arc * u ** 3
  if (fold) {
    p.y += bow * [.06, .11, .6, .16][i]
    p.z += bow * [.21, .08, .22, 0][i]
    p.x -= sin(PI * f) * sin(PI * u) * .065
    if (!i) {
      p.z -= .096 * sin(PI * f) * (1 - u)
      p.y += .24 * sin(PI * f) * (1 - u)
    }
    if (i > 0) p.y += .07 * u * (1 - u) * (t - 1)
  } else {
    p.y += sin(PI * f) * sin(PI * u) * .14
    if (i === 3) {
      p.x -= 2.28 * f * (1 - f) * u ** 3
      p.z += 3.86 * f * (1 - f) * u ** 3
    } else {
      p.z += bow * [1.27, 1.04, 1.07][i]
      p.x += bow * (.16 - .48 * f) * smooth(t - 1)
    }
    if (i === 0) {
      p.y -= .5 * sin(PI * f) * (1 - u)
      p.z -= .67 * sin(PI * f) * (1 - u)
    }
  }
  return p
}

export function wing(s: number) {
  const suffix = s > 0 ? 'L' : 'R'
  const mirror = (p: Vector3) => V(s * p.x, p.y, p.z)
  const arm = joint('shoulder' + suffix, mirror(V(.91, 4.47, 1.82)), body)
  const elbow = joint('elbow' + suffix, mirror(sail(.5, 0, false)), arm, mirror(sail(.5, 0, true)))
  const wrist = joint('wrist' + suffix, mirror(sail(2, 0, false)), elbow, mirror(sail(2, 0, true)))
  const hand = seq(4, k => {
    const i = k + 1
    const finger = joint('ray' + i + suffix, mirror(rib(flight, i, 0)), wrist, mirror(rib(folded, i, 0)))
    const tip = joint('tip' + i + suffix, mirror(rib(flight, i, .5)), finger, mirror(rib(folded, i, .5)))
    finger.turn = (t, f) => turn(f ? .21 * sin(t - .24) : 0, f ? (i - 2) * s * .106 * sat(-sin(t + .4)) : 0)
    tip.turn = (t, f) => turn(f ? -.16 * sin(t - .7) : 0, 0, f ? s * .161 * sin(2 * t - .4) : 0)
    return [finger, tip]
  })
  arm.turn = (t, f) => turn(0, 0, f ? -s * .56 * sin(t) : 0)
  elbow.turn = (t, f) => turn(0, f ? s * .35 * sat(-sin(t + .49)) : 0, f ? s * .092 * sin(t * 2) : 0)
  wrist.turn = (t, f) => turn(0, 0, f ? s * (.205 * sin(2 * t) + .174 * sin(t)) : 0)
  function weight(t: number, u: number): Bind {
    const i = Math.min(3, Math.floor(t)), f = t - i
    const k = smooth((u - .31) / .38)
    if (t < .5) {
      const k = smooth((u - .53) * 2)
      const w = 2 * t
      return [[body, (1 - k) * (1 - w)], [tail[2], k * (1 - w)], [arm, w * (1 - w)], [elbow, w * w]]
    }
    if (!i) return [[elbow, 2 - 2 * f], [hand[0][0], (2 * f - 1) * (1 - k)], [hand[0][1], (2 * f - 1) * k]]
    const a = hand[i - 1], b = hand[i]
    return [[a[0], (1 - f) * (1 - k)], [a[1], (1 - f) * k], [b[0], f * (1 - k)], [b[1], f * k]]
  }
  const spacing = [0, .026, .065, .114, .185, .29, .4, .51, .62, .74, .84, .9, .944, .975]
  const ts = [0, .066, .132, .198, .264, .33, .41, .5, .595, .69, .78, .866, .929, .969,
    ...[1, 2, 3].flatMap(i => spacing.map(t => i + t)), 4]
  function spread(t: number, u: number) {
    const f = t - Math.floor(t)
    const k = 1 - smooth((u - .036) / .45)
    return t + (t >= 1 ? .052 : .016) * sin(2 * PI * f) * k
  }
  const us = [0, .028, .066, .12, .19, .28, .37, .45, .49, .52, .57, .65, .75, .84, .92, 1]
  const N = ts.length - 1, M = us.length - 1
  function normal(t: number, u: number, fold: boolean) {
    const d = sail(Math.min(t + .18, 4), u, fold).sub(sail(Math.max(t - .18, 0), u, fold))
    const e = sail(t, Math.min(u + .02, 1), fold).sub(sail(t, Math.max(u - .02, 0), fold))
    if (fold) {
      const angle = .79 * (t - .73)
      const a = mix(angle, 1.52 - .29 * (t - 2.5), smooth(3 * u) * smooth(t))
      return V(-sin(a), cos(a), 0)
    }
    return d.cross(e).normalize().lerp(V(0, 1, 0), .71).normalize()
  }
  const rows = ts.map(column => us.map(u => {
    const t = spread(column, u)
    const d = t - Math.round(t)
    const rib = bell(d / (.169 / (1 + 5.6 * u))) * (.124 + .065 * bell((u - .5) / .042)) * (1 - u ** 2)
    const radius = (.348 - .18 * sat(t / 4)) * (1 - .91 * u)
    const h = .011 + Math.max(rib, radius * bell(u / .058))
    function shell(fold: boolean, side: number) {
      return mirror(sail(t, u, fold).addScaledVector(normal(t, u, fold), side * h))
    }
    const light = .69 + rib * 4 + .18 * bell(u / .12) - .19 * bell((Math.abs(d) - .089) / .044)
    return [s, -s].map(side => point(shell(false, side), weight(t, u), light, shell(true, side)))
  }))
  const rnd = random('hoarfrost' + suffix)
  const edge = ts.map(t => [spread(t, 0), 0]).concat(us.slice(1).map(u => [4, u]))
  let prev: number[] = []
  edge.forEach(([t, u], i) => {
    const [a, b] = i <= N ? rows[i][0] : rows[N][i - N]
    function arc(fold: boolean, theta: number) {
      const p = sail(t, u, fold)
      const n = normal(t, u, fold)
      const [t0, u0] = edge[Math.max(0, i - 2)], [t1, u1] = edge[Math.min(edge.length - 1, i + 2)]
      const tangent = sail(t1, u1, fold).sub(sail(t0, u0, fold))
      const out = fold ? V(-.25 * smooth(t - 3) * (1 - smooth(3 * u)), smooth(t - 3), smooth(4 - t)).normalize()
        : tangent.cross(n).normalize().lerp(V(0, 0, 1), smooth((t - .2) / .7) * (1 - smooth(u / .24)) * .69).normalize()
      const r = .011 + (.348 - .18 * sat(t / 4)) * (1 - .94 * u)
      return mirror(p.addScaledVector(n, s * cos(theta) * r).addScaledVector(out, sin(theta) * r))
    }
    const rim = [a, ...seq(5, k => {
      const theta = PI * (k + 1) / 6
      return point(arc(false, theta), weight(t, u), .16 + .65 * rnd(), arc(true, theta))
    }), b]
    if (i) {
      const [pt, pu] = edge[i - 1]
      const depth = (1 - smooth((u - .35) / .47)) * smooth(t / .28)
      // Keep the two membrane seams intact while subdividing long sections of the crest.
      const divisions = t < 1 ? 2 : u > 0 && u < .7 ? 4 : 1
      let last = prev
      for (let m = 1; m <= divisions; m++) {
        const f = m / divisions
        const bind = weight(mix(pt, t, f), mix(pu, u, f))
        const next = f === 1 ? rim : rim.map((v, k) => {
          if (!k || k === 6) return prev[k]
          const blend = (fold: boolean) => position(prev[k], fold).clone().lerp(position(v, fold), f)
          return point(blend(false), bind, .17 + .65 * rnd(), blend(true))
        })
        for (let j = 1; j < next.length; j++) {
          const cell = [next[j - 1], last[j - 1], last[j], next[j]]
          if (cell[0] === cell[1]) { tri('hide', cell[0], cell[2], cell[3]); continue }
          if (cell[2] === cell[3]) { tri('hide', cell[0], cell[1], cell[2]); continue }
          const crest = Math.abs(j - 3.5)
          if (depth < .12 || rnd() > depth * (crest < 1 ? 1 : crest < 2 ? .79 : .32) || divisions > 1 && crest > 2) {
            quad('hide', cell[0], cell[1], cell[2], cell[3])
            continue
          }
          const h = (.014 + .16 * rnd() ** 2) * depth
          function crystal(fold: boolean) {
            const [a, b, c, d] = cell.map(j => position(j, fold))
            const along = b.clone().sub(a).add(c).sub(d)
            const across = d.clone().sub(a).add(c).sub(b)
            const height = Math.min(h, .42 * along.length(), .42 * across.length())
            return a.clone().add(b).add(c).add(d).multiplyScalar(.25)
              .addScaledVector(along.cross(across).normalize(), height)
          }
          const q = (m - .5) / divisions
          const tip = point(crystal(false), weight(mix(pt, t, q), mix(pu, u, q)), .72 + .28 * rnd(), crystal(true))
          for (let k = 0; k < 4; k++)tri('rime', cell[k], cell[(k + 1) % 4], tip)
        }
        last = next
      }
    }
    if (!i || i === edge.length - 1) {
      const ring = i ? rim : rim.slice().reverse()
      for (let j = 2; j < ring.length; j++) tri('hide', ring[0], ring[j - 1], ring[j])
    }
    prev = rim
  })
  function rim(a: number[], b: number[]) {
    quad('membrane', b[0], a[0], a[1], b[1])
  }
  rows.forEach((r, k) => r.forEach((a, j) => {
    if (k && j) {
      const b = rows[k - 1][j], c = rows[k - 1][j - 1], d = r[j - 1]
      quad('membrane', c[0], d[0], a[0], b[0])
      quad('membrane', c[1], b[1], a[1], d[1])
    }
    if (k && j === M) rim(a, rows[k - 1][j])
    if (j && k === 0) rim(a, r[j - 1])
  }))
}
