import relief from '../../content/world/relief.json' with { type: 'json' }
import { mix, smooth } from '../../src/terrain/field.ts'
import type { Vec3 } from '../../src/core/frames.ts'
import { w, h, row, roll, step, X, Z } from './grid.ts'

import { crest } from '../../src/terrain/crest.ts'

export const divide = Float32Array.from({ length: w }, (_, i) => crest(X(i)))

export function darkness([a, , b]: Vec3) {
  const data = new Uint8Array(w * h / 16)
  for (let i = 0; i < w; i += 4) {
    const x = X(i) + 12, top = crest(x)
    for (let j = 0; j < h; j += 4) {
      const z = Z(j) + 12
      // The full bilinear footprint must be dark even on a diagonal pass.
      const dusk = smooth((top + 2000 - z) / (2000 - 64))
      const mountain = smooth((2230 - Math.hypot(x - a, z - b)) / 770)
      data[(j * w / 4 + i) / 4] = Math.round(255 * Math.max(dusk, mountain))
    }
  }
  return data
}

// Rifts narrow into the divide. Leave isolated rock across the deepest fissures.
export function precipice(y: Float32Array, excluded: Uint8Array) {
  // Reconstruct the lip from the eroded flanks. The first fixed row can
  // alternate with the first free row many times along a sloping divide.
  const shoulder = new Float32Array(w)
  for (let i = 0; i < w; i++) {
    const j = row(divide[i]), p = j * w + i
    const t = .5 + (divide[i] - Z(j)) / step
    const near = mix(y[p + 3 * w], y[p + 4 * w], t)
    const far = mix(y[p + 7 * w], y[p + 8 * w], t)
    shoulder[i] = Math.max(near, far) + 64 + 55 * roll(X(i), divide[i], 86)
  }
  const ridge = new Float32Array(w)
  for (let i = 0; i < w; i++) {
    let sum = 0
    for (let k = -4; k <= 4; k++) sum += (5 - Math.abs(k)) * shoulder[Math.min(w - 1, Math.max(0, i + k))]
    ridge[i] = Math.min(relief.peaks.kadath[0] as number, sum / 25)
  }
  for (let i = 0; i < w; i++) {
    const x = X(i), top = divide[i]
    for (let j = row(top + 120); j >= 0; j--) {
      const p = j * w + i, z = Z(j), d = top - z
      if (d <= 9) {
        y[p] = mix(y[p], ridge[i], smooth((120 + d) / 112))
        continue
      }
      const a = i + smooth(d / 220) * (18 * roll(x, z, 287) + 4 * roll(z, x, 84))
      const u0 = Math.min(w - 1, Math.max(0, a))
      const peak = mix(ridge[Math.floor(u0)], ridge[Math.ceil(u0)], u0 % 1)
      const u = x + .14 * d + 56 * roll(x, z, 180)
      const ribs = roll(u, z * .32, 170) + .52 * roll(u, z * .37, 68) + .21 * roll(x, z, 27)
      const reach = 1650 + 256 * roll(x, z, 620) + 361 * ribs + 105 * roll(x, z, 87)
      const t = (d - 9) / Math.min(2470, Math.max(1000, reach))
      excluded[p] = +(t > 1)
      y[p] = mix(peak, -2960, Math.min(1, t ** 1.37)) + 226 * ribs * smooth(d / 170) * smooth(1 - t)
    }
  }
}
