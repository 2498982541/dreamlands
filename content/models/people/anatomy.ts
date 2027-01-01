// The body as a sculpture on the frames of figure.ts. Numbers are metres of a person 1.75 m high.
import { Matrix4 } from 'three'
import { origin, sides, type Build, type Frames, type Side, measure } from './figure.ts'
import { mix, Sculpt, smooth, type P } from './sdf.ts'

export interface Face {
  /** 0 child, 0.3 young, 1 old: hollows of cheeks and temples, folds beside the mouth. */
  age?: number
  /** Widths and lengths against the average. */
  jaw?: number; nose?: number; brow?: number; cheek?: number; lips?: number;
  /** Closed eyes, for statues. */
  shut?: boolean
}

/** Children have their features lower in the face. */
export const low = (face: Face) => { const child = Math.max(0, 0.3 - (face.age ?? 0.4)) / 0.3; return (y: number) => y - child * 0.062 * smooth(0, 0.42, y) * smooth(1, 0.62, y) }

/** Chin at y = 0, crown at 1, face to +z; the unit is the height of the head. */
export function headFrame(b: Build, frames: Frames) {
  const { head } = measure(b)
  return frames.head.clone().multiply(new Matrix4().makeTranslation(0, -0.13 * head, 0.055 * head)).multiply(new Matrix4().makeScale(head, head, head))
}

export function skull(b: Build, face: Face, frames: Frames) {
  const f = b.female ?? 0, m = 1 - f, age = face.age ?? 0.4, child = Math.max(0, 0.3 - age) / 0.3, old = Math.max(0, age - 0.4) / 0.6
  const jaw = (face.jaw ?? 1) * mix(1, 0.94, f), nose = (face.nose ?? 1) * (1 - 0.25 * child), brow = (face.brow ?? 1) * mix(1, 0.45, f) * (1 - 0.8 * child), cheek = face.cheek ?? 1, lips = face.lips ?? 1
  const s = new Sculpt(headFrame(b, frames))
  s.warp = low(face)
  s.egg(0, [0, 0.665, -0.07], [0.335, 0.335, 0.415])
  s.egg(0.12, [0, 0.72, 0.1], [0.285, 0.25, 0.262])                              // forehead
  s.egg(0.16, [0, 0.40, 0.12], [0.235, 0.33, 0.24])                               // mask of the face
  for (const x of [1, -1]) {
    s.rod(0.13, [0.24 * x * jaw, 0.27, -0.03], [0.062 * x * jaw, 0.075, 0.25], 0.075, 0.066)
    s.rod(0.12, [0.265 * x, 0.43, -0.02], [0.23 * x * jaw, 0.26, -0.02], 0.07, 0.07)
    s.egg(0.08, [0.185 * x, 0.405, 0.215], [0.085, 0.062, 0.09], [0, 25 * x, 12 * x]) // cheekbone
    s.egg(0.1, [0.13 * x, 0.27, 0.225], [0.08 + 0.02 * child, 0.11, 0.075 * cheek + 0.035 * child])
  }
  s.egg(0.09, [0, 0.21, 0.235], [0.125, 0.12, 0.12])                              // muzzle
  s.egg(0.05, [0, 0.06, 0.262], [0.075 * jaw, 0.062, 0.066])                       // chin
  for (const x of [1, -1]) {
    s.egg(-0.07, [0.142 * x, 0.498, 0.372], [0.098, 0.056, 0.085])                // orbit
    s.egg(-0.09, [0.33 * x, 0.55, 0.22], [0.05, 0.12, 0.12])                       // temple
    s.egg(-0.12, [0.235 * x, 0.24, 0.285], [0.045, 0.1, 0.06 - 0.03 * child + 0.03 * old])
    s.chain(0.05, [[0.03 * x, 0.572, 0.318, 0.03], [0.12 * x, 0.6, 0.306, 0.034], [0.235 * x, 0.565, 0.225, 0.034]].map(([a, c, d, r]) => [a, c, d + 0.014 * (brow - 1), r * (0.7 + 0.3 * brow)] as const))
  }
  // nose
  s.chain(0.05, [[0, 0.555, 0.335, 0.034], [0, 0.45, 0.383 + 0.015 * (nose - 1), 0.03], [0, 0.345, 0.43 + 0.03 * (nose - 1), 0.038]])
  s.egg(0.03, [0, 0.325, 0.425 + 0.03 * (nose - 1)], [0.044, 0.036, 0.046])
  for (const x of [1, -1]) {
    s.egg(0.028, [0.052 * x, 0.315, 0.372], [0.03, 0.033, 0.042], [0, 15 * x, 0])
    s.egg(-0.012, [0.024 * x, 0.288, 0.4], [0.014, 0.014, 0.024])
  }
  // eyes: ball, lids with their edges, fold above
  for (const x of [1, -1]) {
    s.egg(0.016, [0.139 * x, 0.494, 0.27], [0.073, 0.057, 0.064])
    const lid = (k: number, points: number[][], r: number) => s.chain(k, points.map(([a, c, d]) => [a * x, c, d, r] as const))
    lid(0.02, [[0.07, 0.483, 0.318], [0.1, 0.518, 0.338], [0.14, 0.531, 0.341], [0.182, 0.518, 0.321], [0.214, 0.487, 0.282]], 0.0105)
    lid(0.02, [[0.072, 0.48, 0.316], [0.11, 0.459, 0.328], [0.15, 0.454, 0.326], [0.187, 0.464, 0.305], [0.212, 0.482, 0.283]], 0.0085)
    if (face.shut) s.egg(0.012, [0.139 * x, 0.499, 0.284], [0.064, 0.048, 0.056])
    if (old) lid(-0.02 * old, [[0.09, 0.44, 0.35], [0.14, 0.427, 0.345], [0.19, 0.44, 0.31]], 0.006)
  }
  // lips: two bows of the upper, one cushion of the lower, the line between
  const full = lips * mix(0.85, 1.05, f)
  for (const x of [1, -1]) {
    s.chain(0.022, [[0, 0.206, 0.352, 0.02 * full], [0.032 * x, 0.213, 0.35, 0.021 * full], [0.075 * x, 0.202, 0.325, 0.014 * full], [0.105 * x, 0.193, 0.295, 0.007]])
    s.chain(0.022, [[0, 0.168, 0.342, 0.025 * full], [0.04 * x, 0.171, 0.338, 0.022 * full], [0.095 * x, 0.188, 0.302, 0.009]])
    s.chain(-0.014, [[0, 0.188, 0.378, 0.006], [0.04 * x, 0.191, 0.37, 0.006], [0.108 * x, 0.188, 0.318, 0.007]])
    if (old) s.chain(-0.03, [[0.085 * x, 0.315, 0.365, 0.008 * old], [0.135 * x, 0.2, 0.33, 0.008 * old]])
    // ear
    s.egg(0.02, [0.325 * x, 0.45, -0.045], [0.022, 0.1, 0.06], [18, 24 * x, 0])
    s.egg(0.015, [0.318 * x, 0.36, -0.015], [0.02, 0.035, 0.028])
    s.egg(-0.015, [0.348 * x, 0.46, -0.035], [0.016, 0.055, 0.028], [18, 24 * x, 0])
  }
  s.egg(-0.025, [0, 0.268, 0.385], [0.012, 0.03, 0.014])
  // neck
  const n = s.on(frames.neck.clone().multiply(new Matrix4().makeScale(...unit(b)))), r = mix(0.053, 0.043, f) * mix(1, 0.86, child)
  n.rod(0.03, [0, -0.05, -0.018], [0, 0.09, 0.006], r * 1.06, r)
  for (const x of [1, -1]) n.rod(0.02, [0.012 * x, -0.045, 0.042], [0.055 * x, 0.11, -0.008], 0.009, 0.014)
  if (m > 0.5) n.egg(0.02, [0, 0.045, 0.05], [0.013, 0.018, 0.014])
  return s
}
const unit = (b: Build): P => { const k = b.height / 1.75; return [k, k, k] }
const scaled = (m: Matrix4, x: number, y = x, z = x) => m.clone().multiply(new Matrix4().makeScale(x, y, z))

export function torso(b: Build, frames: Frames, s = new Sculpt()) {
  const f = b.female ?? 0, m = 1 - f, k = b.height / 1.75, g = b.girth ?? 1, mus = b.muscle ?? 0.5, belly = b.belly ?? 0.2, wide = b.shoulders ?? 1
  const up = measure(b).trunk / 0.58 / k
  const hips = s.on(scaled(frames.hips, k * g * (b.hips ?? 1), k * up, k * g)), waist = s.on(scaled(frames.spine, k * g, k * up, k * g)), chest = s.on(scaled(frames.chest, k * mix(1, g, 0.6), k * up, k * mix(1, g, 0.8)))
  hips.egg(0, [0, 0.0, 0.0], [0.15 + 0.014 * f, 0.115, 0.1])
  hips.egg(0.05, [0, 0.02, 0.03], [0.12, 0.1, 0.078])
  for (const x of [1, -1]) hips.egg(0.05, [0.072 * x, -0.07, -0.045], [0.082, 0.085, 0.078])
  waist.egg(0.1, [0, 0.03, 0.004], [0.134 - 0.018 * f, 0.13, 0.092])
  waist.egg(0.08, [0, -0.01, 0.045], [0.115, 0.115, 0.055 + 0.09 * belly])
  chest.egg(0.09, [0, 0.03, 0.002], [0.144 - 0.016 * f, 0.17, 0.106])
  for (const x of [1, -1]) {
    chest.egg(0.05, [0.085 * x, 0.0, -0.035], [0.06 + 0.015 * mus, 0.13, 0.062])
    if (m > 0.4) chest.egg(0.035, [0.066 * x * wide, 0.065, 0.07], [0.075, 0.055, 0.03 + 0.016 * mus], [0, 12 * x, -10 * x])
    if (f > 0.4) chest.egg(0.045, [0.07 * x, 0.03, 0.082], [0.056, 0.058, 0.052], [0, 14 * x, 0])
    chest.rod(0.06, [0.03 * x, 0.19, -0.035], [0.13 * x * wide, 0.155, -0.03], 0.048, 0.042)      // trapezius
    chest.rod(0.02, [0.018 * x, 0.166, 0.062], [0.145 * x * wide, 0.172, 0.012], 0.011, 0.012)    // collar bone
    chest.egg(0.04, [0.085 * x, 0.08, -0.075], [0.055, 0.075, 0.03], [0, -15 * x, 0])              // shoulder blade
  }
  if (m > 0.4 && mus > 0.6) chest.chain(-0.02, [[0, 0.11, 0.112, 0.006], [0, 0.02, 0.125, 0.007], [0, -0.1, 0.115, 0.006]])
  return s
}

/** `part` below 1 stops above the elbow. */
export function arm(b: Build, frames: Frames, side: Side, s = new Sculpt(), part = 1) {
  const k = b.height / 1.75, f = b.female ?? 0, g = mix(1, b.girth ?? 1, 0.6) * mix(1, 0.84, f), mus = b.muscle ?? 0.5, thick = g * mix(0.9, 1.12, mus)
  const o = side === 'L' ? 1 : -1, chest = frames.chest, a = s.on(scaled(frames[`arm_${side}`], k * thick, k, k * thick)), l = s.on(scaled(frames[`forearm_${side}`], k * thick, k, k * thick))
  const shoulder = origin(frames[`arm_${side}`]).applyMatrix4(chest.clone().invert()).divideScalar(k)
  s.on(scaled(chest, k)).rod(0.06, [0.115 * o * (b.shoulders ?? 1), 0.13, -0.012], [shoulder.x * 0.96, shoulder.y - 0.004, shoulder.z], 0.052, 0.047)
  a.egg(0.035, [0.012, 0.045, 0], [0.05, 0.088, 0.055])
  if (part < 1) return a.rod(0.03, [0, 0, 0], [0, 0.3 * part, 0], 0.046, 0.042)
  a.rod(0.03, [0, 0, 0], [0, 0.3, 0], 0.044, 0.035)
  a.egg(0.02, [-0.002, 0.18, 0.02], [0.034, 0.085, 0.028 + 0.006 * mus])
  a.egg(0.02, [0.002, 0.15, -0.02], [0.036, 0.1, 0.03])
  a.egg(0.012, [0, 0.305, -0.02], [0.022, 0.026, 0.02])
  l.rod(0.025, [0, 0, 0], [0, 0.245, 0], 0.034, 0.022)
  l.egg(0.02, [0.013, 0.07, 0.006], [0.032, 0.095, 0.034])
  l.egg(0.02, [-0.013, 0.075, 0.002], [0.031, 0.1, 0.034])
  return s
}

/** `melt` joins the fingers into a mitten; statues keep them apart. `curl` in radians, for all or from the forefinger on. */
export function hand(b: Build, frames: Frames, side: Side, melt: number, curl: number | readonly number[], s = new Sculpt()) {
  const k = measure(b).hand / 0.185, h = s.on(scaled(frames[`hand_${side}`], k)), g = s.on(scaled(frames[`fingers_${side}`], k))
  h.rod(0.02, [0, -0.035, 0], [0, 0.01, 0], 0.022, 0.024)
  h.box(0.022, [-0.001, 0.055, -0.002], [0.04, 0.05, 0.014], 0.013)
  h.egg(0.015, [0.026, 0.036, 0.011], [0.019, 0.034, 0.016], [0, 0, -18])
  h.egg(0.015, [-0.026, 0.04, 0.009], [0.014, 0.036, 0.013])
  h.chain(0.012, [[0.03, 0.022, 0.008, 0.014], [0.052, 0.056, 0.02, 0.0125], [0.06, 0.084, 0.024, 0.0105], [0.062, 0.104, 0.021, 0.0085]])
  const fingers = [[0.0295, -0.002, 0.074, 0.0098], [0.0098, 0.003, 0.082, 0.0101], [-0.0102, 0.001, 0.076, 0.0096], [-0.029, -0.007, 0.06, 0.0086]]
  fingers.forEach(([x, y, length, r], i) => {
    let py = y - 0.012, pz = 0, turn = 0.05 + i * 0.05
    const points: [number, number, number, number][] = [[x, py, pz, r * 1.12], [x, y, 0, r * 1.1]]
    py = y
    for (const [part, share] of [0.46, 0.3, 0.24].entries()) {
      py += Math.cos(turn) * length * share; pz += Math.sin(turn) * length * share
      points.push([x * (1 - 0.04 * part), py, pz, r * (1 - 0.09 * (part + 1))])
      turn += (typeof curl === 'number' ? curl : curl[i]) * (part ? 0.7 : 1)
    }
    g.chain(melt, points)
  })
  return s
}

export function leg(b: Build, frames: Frames, side: Side, s = new Sculpt()) {
  const k = b.height / 1.75, m = measure(b), f = b.female ?? 0, g = mix(1, b.girth ?? 1, 0.7), mus = b.muscle ?? 0.5
  const ly = m.thigh / 0.43, sy = m.shin / 0.42, t = s.on(scaled(frames[`thigh_${side}`], k * g * mix(1, 1.05, f), ly, k * g)), c = s.on(scaled(frames[`shin_${side}`], k * g * mix(1, 0.93, f), sy, k * g * mix(1, 0.93, f)))
  t.rod(0.04, [-0.008, 0.02, 0], [0, 0.43, 0], 0.075, 0.045)
  t.egg(0.03, [0.01, 0.19, 0.026], [0.056, 0.19, 0.05])
  t.egg(0.02, [-0.024, 0.355, 0.022], [0.026, 0.062, 0.027])
  t.egg(0.02, [0.026, 0.33, 0.018], [0.024, 0.08, 0.028])
  t.egg(0.03, [0, 0.2, -0.026], [0.052, 0.17, 0.048])
  t.egg(0.04, [-0.03, 0.09, -0.004], [0.045, 0.13, 0.06])
  t.egg(0.016, [0, 0.425, 0.034], [0.026, 0.032, 0.018])
  c.rod(0.025, [0, 0, 0], [0, 0.41, 0], 0.044, 0.029)
  c.egg(0.022, [-0.016, 0.125, -0.028], [0.035, 0.1, 0.033 + 0.012 * mus])
  c.egg(0.022, [0.019, 0.115, -0.025], [0.033, 0.09, 0.032 + 0.01 * mus])
  c.rod(0.015, [-0.002, 0.04, 0.026], [-0.004, 0.34, 0.016], 0.018, 0.016)
  c.rod(0.014, [0, 0.25, -0.03], [0, 0.43, -0.036], 0.014, 0.012)
  return s
}

export function foot(b: Build, frames: Frames, side: Side, melt: number, s = new Sculpt()) {
  const k = b.height / 1.75, a = s.on(scaled(frames[`foot_${side}`], k)), t = s.on(scaled(frames[`toes_${side}`], k))
  a.egg(0.012, [0.031, 0.0, -0.002], [0.012, 0.015, 0.015])
  a.egg(0.012, [-0.029, 0.007, 0.004], [0.012, 0.016, 0.017])
  a.rod(0.02, [0, 0.03, 0], [0, 0, 0], 0.028, 0.03)
  a.egg(0.03, [0, -0.043, -0.038], [0.03, 0.036, 0.034])
  a.chain(0.03, [[0, -0.02, 0.018, 0.034], [-0.006, -0.044, 0.085, 0.025], [-0.008, -0.058, 0.125, 0.02]])
  a.rod(0.02, [0.018, -0.06, -0.03], [0.03, -0.063, 0.1], 0.019, 0.016)
  a.egg(0.02, [-0.026, -0.06, 0.122], [0.022, 0.019, 0.028])
  a.egg(0.02, [0.012, -0.062, 0.115], [0.034, 0.017, 0.03])
  const toes = [[-0.027, 0.062, 0.0145], [-0.006, 0.066, 0.0105], [0.009, 0.058, 0.01], [0.022, 0.047, 0.0098], [0.034, 0.034, 0.0095]]
  for (const [x, length, r] of toes) t.chain(melt, [[x, -0.004, -0.016, r * 1.15], [x * 1.02, 0.0, length * 0.55, r], [x * 1.0, -0.008, length, r * 0.92]])
  a.form(-0.004, [0, -0.13, 0.05], 0.4, (_x, y) => y + 0.0795)
  return s
}

/** The whole naked body, for cloth to fall on. */
export function body(b: Build, frames: Frames, withHead?: Sculpt) {
  const s = torso(b, frames)
  for (const [side] of sides) { arm(b, frames, side, s); leg(b, frames, side, s); foot(b, frames, side, 0.012, s) }
  if (withHead) s.shapes.push(...withHead.shapes)
  return s
}
