// The seated lion. Unit: its own height; z to the front.
import { Matrix4, Vector3 } from 'three'
import { Grid } from '../people/grid.ts'
import { clamp, mix, Sculpt, smooth, type Field } from '../people/sdf.ts'

const TURN = 0.38
/** Axes of the head: it looks a little to its left and over the sea. */
const head = new Matrix4().makeTranslation(0.012, 0.83, 0.185).multiply(new Matrix4().makeRotationY(TURN)).multiply(new Matrix4().makeRotationX(-0.02)).multiply(new Matrix4().makeScale(1.2, 1.2, 1.2))

function body() {
  const s = new Sculpt()
  // trunk: haunches, loin, ribs, chest
  s.egg(0, [0, 0.235, -0.31], [0.155, 0.19, 0.19], [18, 0, 0])
  s.egg(0.09, [0, 0.43, -0.15], [0.125, 0.23, 0.16], [38, 0, 0])
  s.egg(0.08, [0, 0.545, 0.015], [0.138, 0.235, 0.165], [24, 0, 0])
  s.rod(0.06, [0, 0.34, -0.4], [0, 0.72, -0.03], 0.05, 0.075)
  s.egg(0.06, [0, 0.49, 0.12], [0.125, 0.17, 0.095])
  for (const x of [1, -1]) {
    // shoulder and foreleg
    s.egg(0.045, [0.112 * x, 0.565, 0.05], [0.062, 0.145, 0.1], [14, 0, 6 * x])
    s.egg(0.03, [0.125 * x, 0.44, 0.045], [0.048, 0.1, 0.066], [-14, 0, 0])
    s.chain(0.03, [[0.118 * x, 0.5, 0.09, 0.066], [0.126 * x, 0.36, 0.055, 0.061], [0.12 * x, 0.2, 0.088, 0.05], [0.116 * x, 0.09, 0.1, 0.044], [0.116 * x, 0.05, 0.125, 0.046]])
    s.egg(0.02, [0.136 * x, 0.3, 0.06], [0.04, 0.09, 0.05])
    s.egg(0.012, [0.12 * x, 0.105, 0.075], [0.03, 0.025, 0.022])
    // haunch, shank along the ground
    s.egg(0.05, [0.13 * x, 0.225, -0.22], [0.072, 0.165, 0.17], [-34, 8 * x, 6 * x])
    s.egg(0.03, [0.165 * x, 0.215, -0.1], [0.05, 0.085, 0.075])
    s.chain(0.03, [[0.17 * x, 0.2, -0.09, 0.05], [0.172 * x, 0.12, -0.23, 0.042], [0.165 * x, 0.065, -0.345, 0.034]])
    s.chain(0.018, [[0.165 * x, 0.06, -0.35, 0.034], [0.17 * x, 0.04, -0.2, 0.032], [0.175 * x, 0.038, -0.08, 0.036]])
    // paws: four toes, the claws hidden
    for (const [cx, cz, turn] of [[0.116, 0.152, 0], [0.178, -0.035, 0.12]] as const) {
      s.egg(0.02, [cx * x, 0.036, cz], [0.052, 0.04, 0.058])
      for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.0245, long = 0.056 - 0.0045 * Math.abs(i - 1.5) ** 2 * 2; s.chain(0.006, [[(cx + a) * x, 0.042, cz + 0.015, 0.019], [(cx + a * 1.1 + turn * 0.03) * x, 0.034, cz + long, 0.02], [(cx + a * 1.12 + turn * 0.04) * x, 0.018, cz + long + 0.014, 0.0155]]) }
    }
    // folds of the flank and the hollow before the haunch
    s.egg(-0.03, [0.15 * x, 0.4, -0.13], [0.024, 0.06, 0.05], [30, 0, 0])
    for (let i = 0; i < 3; i++) s.chain(-0.014, [[0.142 * x, 0.6 - 0.055 * i, -0.075 - 0.03 * i, 0.004], [0.155 * x, 0.5 - 0.05 * i, -0.02 - 0.03 * i, 0.006], [0.14 * x, 0.43 - 0.04 * i, 0.02 - 0.03 * i, 0.004]])
  }
  s.egg(-0.05, [0, 0.27, 0.1], [0.055, 0.22, 0.09])
  // tail round the right haunch
  s.chain(0.02, [[0, 0.09, -0.475, 0.036], [-0.09, 0.045, -0.5, 0.03], [-0.19, 0.034, -0.45, 0.026], [-0.245, 0.032, -0.35, 0.024], [-0.262, 0.032, -0.22, 0.023], [-0.255, 0.034, -0.12, 0.023]])
  s.form(0.02, [-0.25, 0.05, -0.04], 0.13, (x, y, z) => {
    const t = clamp((z + 0.13) / 0.17), r = 0.05 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12)) ** 0.8, d = Math.hypot(x + 0.255 - 0.02 * t, (y - 0.04) * 1.1), a = Math.atan2(x + 0.255, y - 0.04)
    return Math.max(d - r * (1 + 0.16 * Math.sin(a * 5 + t * 7)), -0.13 - z, z - 0.045) * 0.7
  })
  return s
}

/** The face without its mane, in the axes of the head. */
function face(s: Sculpt) {
  const h = s.on(head)
  h.egg(0, [0, 0.035, 0.02], [0.09, 0.092, 0.105])
  h.egg(0.04, [0, -0.012, 0.09], [0.066, 0.06, 0.085])
  h.box(0.035, [0, 0.03, 0.14], [0.029, 0.026, 0.07], 0.016, [27, 0, 0])                 // broad bridge of the nose
  h.box(0.02, [0, -0.036, 0.172], [0.052, 0.034, 0.046], 0.026)                         // square muzzle
  h.box(0.014, [0, -0.004, 0.213], [0.03, 0.015, 0.014], 0.009, [22, 0, 0])              // nose
  h.box(0.018, [0, -0.079, 0.158], [0.032, 0.023, 0.04], 0.017)                          // chin
  for (const x of [1, -1]) {
    h.egg(0.016, [0.032 * x, -0.032, 0.193], [0.031, 0.031, 0.033])                      // pads of the whiskers
    h.egg(0.03, [0.071 * x, 0.004, 0.07], [0.034, 0.05, 0.055])                          // cheek
    h.chain(0.02, [[0.012 * x, 0.066, 0.135, 0.017], [0.045 * x, 0.082, 0.118, 0.019], [0.082 * x, 0.06, 0.082, 0.015]]) // brow
    h.egg(-0.018, [0.05 * x, 0.044, 0.134], [0.026, 0.017, 0.022], [0, 28 * x, 16 * x])    // orbit
    h.egg(0.004, [0.049 * x, 0.043, 0.103], [0.0205, 0.018, 0.021])
    h.chain(0.004, [[0.025 * x, 0.032, 0.126, 0.005], [0.047 * x, 0.055, 0.123, 0.0068], [0.073 * x, 0.053, 0.1, 0.005]])
    h.chain(0.004, [[0.025 * x, 0.032, 0.126, 0.0045], [0.05 * x, 0.03, 0.119, 0.005], [0.073 * x, 0.053, 0.1, 0.0045]])
    h.chain(-0.009, [[0.001 * x, -0.044, 0.23, 0.0045], [0.024 * x, -0.066, 0.21, 0.0055], [0.05 * x, -0.066, 0.17, 0.006], [0.066 * x, -0.052, 0.125, 0.005]]) // mouth
    h.egg(-0.006, [0.014 * x, -0.006, 0.23], [0.0075, 0.006, 0.01])
    h.egg(0.012, [0.098 * x, 0.147, 0.0], [0.036, 0.046, 0.02], [-10, 26 * x, -32 * x]) // ear
    h.egg(-0.01, [0.101 * x, 0.15, 0.021], [0.021, 0.03, 0.015], [-10, 26 * x, -32 * x])
  }
  h.rod(-0.014, [0, 0.12, 0.112], [0, 0.066, 0.158], 0.004, 0.003)
  h.rod(-0.007, [0, -0.018, 0.236], [0, -0.05, 0.234], 0.0035)
  return s
}

/** Locks lie over one another like shingles, row behind row from the face outwards. */
function mane(): Field {
  const hull = new Sculpt(), back = head.clone().invert(), p = new Vector3()
  hull.on(head).egg(0, [0, 0.03, -0.015], [0.156, 0.138, 0.09]).egg(0.05, [0, -0.045, -0.045], [0.155, 0.165, 0.115])
  hull.egg(0.09, [0, 0.66, 0.05], [0.172, 0.2, 0.17]).egg(0.08, [0, 0.52, 0.135], [0.125, 0.19, 0.095], [-8, 0, 0]).egg(0.08, [0, 0.74, -0.06], [0.11, 0.13, 0.12], [30, 0, 0])
  return (x, y, z) => {
    const d = hull.at(x, y, z)
    if (d > 0.08) return d - 0.03
    p.set(x, y, z).applyMatrix4(back)
    const far = Math.hypot(p.x, p.y * 0.86, (p.z - 0.05) * 1.05), behind = Math.max(0, -0.01 - p.z), turn = Math.atan2(p.x, p.y + 2.2 * behind + 1e-6), t = (far - 0.07) / 0.054 + 0.1 * Math.sin(turn * 5)
    let high = 0
    for (let j = Math.floor(t) - 1; j <= Math.floor(t); j++) {
      if (j < -1) continue
      const f = (t - j) / 1.55
      if (f < 0 || f > 1) continue
      const n = Math.max(8, Math.round((0.07 + (j + 0.8) * 0.054) * 2 * Math.PI / 0.05)), q = turn / (2 * Math.PI) * n + (j % 2 ? 0.5 : 0) + 0.32 * Math.sin(f * 3.4 + turn * 3), c = Math.abs(q - Math.round(q)) * 2
      const wide = 1 - 0.85 * f ** 2.6
      if (c < wide) high = Math.max(high, (0.35 + 0.65 * f) * Math.sqrt(1 - (c / wide) ** 2) * (1 + 0.16 * Math.cos(c * 9)))
    }
    return (d - 0.03 * high + 0.01) * 0.75
  }
}

export function lion() {
  const s = body(), f = face(new Sculpt()), m = mane(), g = new Grid([-0.33, -0.02, -0.58], [0.33, 1.06, 0.46], 0.0036).add(s.at).add(m, 0.012)
  g.add(f.at, 0.01).change((d, _x, y) => Math.max(d, -0.002 - y), 0.1).blur(1)
  const c = new Vector3(0, 0, 0.12).applyMatrix4(head), p = new Vector3()
  return { solid: g, care: (x: number, y: number, z: number) => { const d = p.set(x, y, z).distanceTo(c); return d < 0.13 ? 2.4 : y < 0.07 ? 1.2 : mix(1.1, 1, smooth(0.1, 0.4, d)) } }
}
