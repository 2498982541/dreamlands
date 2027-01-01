import { channel } from '../../src/terrain/lines.ts'
import { chartX, chartZ, mix, smooth } from '../../src/terrain/field.ts'
import waters from '../../content/world/waters.json' with { type: 'json' }
import coast from '../../content/world/coast.json' with { type: 'json' }
import { size, w, X, Z, roll, distance, signedDistance, segment, polyline } from './grid.ts'

export function shoreline() {
  const d = distance(Object.values(coast.land)), mask = new Uint8Array(size)
  for (let p = 0; p < size; p++) {
    let c = d[p]
    if (Math.abs(c) < 215) {
      const x = X(p % w), z = Z(Math.floor(p / w))
      const fjord = smooth((-z - 2200) / 1700)
      const exposed = smooth(.55 + roll(x, z, 540))
      const fractures = roll(x - z * .27, z * .28, 81) + .35 * roll(x, z, 36)
      c += 55 * roll(x, z, 315) + (8 + 46 * exposed) * roll(x, z, 112)
        + fjord * 71 * fractures + (4 + 17 * exposed) * roll(x, z, 39)
    }
    mask[p] = +(c > 0)
  }
  // Distributary bars grow across the estuaries, with the main fairway open.
  for (const [u, v, dx, dz] of [[541, 784, -3, -12], [436, 741, 13, -8], [716, 1232, 4, 11], [1530, 1007, -7, 16]]) {
    const a = chartX(u), b = chartZ(v)
    segment(a, b, a + 16 * dx, b + 16 * dz, 163, (p, r, t) => {
      const warp = roll(X(p % w), Z(Math.floor(p / w)), 39)
      if (r > 45 + 16 * t && r < (93 + warp * 47) * (1 - t * .37) && d[p] > -132) mask[p] = 1
    })
  }
  return signedDistance(mask)
}

export type Water = ReturnType<typeof streams>

export function streams() {
  const bank = new Float32Array(size).fill(1e5), bed = new Float32Array(size)
  const radius = new Uint8Array(size), lake = new Uint8Array(size)
  for (const river of waters.rivers) {
    const line = channel(river.line)
    polyline(line, 3, 280, (p, d, i, t) => {
      const progress = (i + t * 3) / (line.length - 3)
      const x = X(p % w), z = Z(Math.floor(p / w))
      const r = river.width * (.276 + .245 * Math.sqrt(progress) + .09 * roll(x, z, 163))
      if (d - r >= bank[p]) return
      const datum = mix(line[i + 2], line[i + 5], t)
      radius[p] = r
      bank[p] = d - r
      bed[p] = datum + Math.max(-2, Math.min(4, (d - r) * .17)) + .036 * Math.max(d - r - 24, 0)
    })
  }
  for (const { ring, level } of waters.lakes) {
    const d = distance([ring])
    for (let p = 0; p < size; p++) if (d[p] > -240 && -d[p] < bank[p]) {
      lake[p] = 1
      bank[p] = -d[p]
      radius[p] = 255
      bed[p] = level - Math.min(level ? 4 : 22, d[p] * (d[p] < 0 ? .034 : .13))
    }
  }
  return { bank, bed, radius, lake }
}

export function floor(y: Float32Array, coast: Float32Array) {
  for (let p = 0; p < size; p++) {
    if (coast[p] > 0) continue
    const x = X(p % w), z = Z(Math.floor(p / w))
    const offset = smooth(-coast[p] / 1350) * 66
    const i = Math.max(0, Math.min(w - 1, p % w + Math.round(offset * roll(x, z, 1073))))
    const j = Math.max(0, Math.min(size / w - 1, Math.floor(p / w) + Math.round(offset * roll(z, x, 948))))
    const d = -coast[j * w + i]
    const fold = roll(x, z, 1150), knoll = roll(x, z, 217)
    const shelf = 447 + fold * 255 + knoll * 58
    const basin = smooth((d - shelf) / 1640)
    const depth = 58 + Math.min(1320, d * .21) + fold * 170 + knoll * 39 + 13 * roll(x, z, 74)
    y[p] = -Math.min(2890, Math.max(2.5, mix(d * (.104 + .039 * knoll), 360 + depth, basin)
      + 1350 * smooth((-x - 15300) / 4200) * smooth(d / 800)))
  }
  for (const { line, name } of waters.rivers) {
    if (name === 'Yath Canal') continue
    const n = line.length, x = chartX(line[n - 3]), z = chartZ(line[n - 2])
    const a = x - chartX(line[n - 6]), b = z - chartZ(line[n - 5]), l = Math.hypot(a, b)
    segment(x, z, x + a * 1550 / l, z + b * 1550 / l, 255, (p, d, t) => {
      const offset = roll(X(p % w), Z(Math.floor(p / w)), 137)
      if (coast[p] < 0) y[p] -= 126 * smooth(-coast[p] / 480) * smooth((1 - t) * 3)
        * smooth(1 - d / (61 + t * 160 + offset * 32))
    })
  }
  // The pillars stand on the last submerged dyke before the ocean drops.
  segment(-17280, 5020, -17280, 11332, 1240, (p, d) => {
    const x = X(p % w), z = Z(Math.floor(p / w))
    const lift = smooth((1240 - d) / 925)
    const lava = roll(x, z, 306) * 113 + roll(z, x, 84) * 27
    y[p] = mix(y[p], -637.5 + lava * smooth(Math.hypot(x + 17280, z - 8177) / 240), lift)
  })
  segment(1488, 6433, 1488, 6433, 910, (p, d) => {
    const shelf = -64 + 21 * smooth(1 - d / 220) + 12 * roll(X(p % w), Z(Math.floor(p / w)), 125)
    y[p] = mix(y[p], shelf, smooth((910 - d) / 660))
  })
  for (const [x, z] of [[1715, 6575], [1290, 6280]]) segment(x, z, x, z, 162, (p, d) => {
    y[p] = mix(y[p], -16, smooth(1 - d / 162))
  })
}
