// The bat wing, built spread: arm, hand, four fingers and the skin between them as one closed shell,
// and the crust of rime along the leading edge. Left side only; the right one is its mirror image.
import { Vector3 } from 'three'
import { ARMPIT, flank as onFlank, trunk } from './body.ts'
import { scales, type Skin } from './scales.ts'
import { blend, shade, type Mesh, type Weights } from './mesh.ts'
import { clamp, line, mix, random, smooth } from './sheet.ts'

/** Pixels of the sheet's view from above, to metres, at the height of the shoulder. */
const top = (x: number, y: number, height = 0) => new Vector3((478 - x) * 0.0235, 4.74 + height, 1.5 + (693 - y) * 0.0235)

export const SHOULDER = top(438, 692), ELBOW = top(375, 713, 0.03), WRIST = top(281, 657, 0.08)
const arm = line([top(462, 688, -0.12), top(448, 690, -0.05), SHOULDER, top(408, 708, 0.01), ELBOW, top(340, 700, 0.06), top(308, 675, 0.08), WRIST])
// two knuckles and the tip of each finger; the bones between them are nearly straight
const FINGERS = [
  [[146, 681], [60, 717], [8, 783]],
  [[147, 731], [99, 784], [75, 847]],
  [[209, 771], [195, 826], [187, 912]],
  [[286, 769], [296, 818], [315, 884]],
].map((joints, i) => {
  const at = [WRIST, ...joints.map(([x, y], k) => top(x, y, 0.1 - 0.16 * (3 - i) * [0.25, 0.6, 1][k]))]
  return line([WRIST, ...at.slice(1).flatMap((p, k) => [at[k].clone().lerp(p, k ? 0.2 : 0.4), at[k].clone().lerp(p, k < 2 ? 0.8 : 0.6)]), at[3]])
})
/** Share of the length of finger i at its two knuckles. */
const KNUCKLES = FINGERS.map(f => [(f.knots[2] + f.knots[3]) / 2, (f.knots[4] + f.knots[5]) / 2])
/** Joints of finger i: root at the hand, two knuckles, tip. */
export const fingerJoints = (i: number) => [0.045, ...KNUCKLES[i], 1].map(t => FINGERS[i].at(t))

/** How far the middle of a skin follows its helper bone. */
const WEB = 0.3
const END = 0.94, SKIN = 0.012, ROOT = 0.4
// rows across finger and skin: a half and three quarters are the knuckles
const ROWS = [0, 0.06, 0.15, 0.27, 0.39, 0.465, 0.5, 0.535, 0.62, 0.715, 0.75, 0.785, 0.88, 1]
const ARM = [0, 0.05, 0.12, 0.2, 0.26, 0.32, 0.39, 0.45, 0.52, 0.62, 0.74, 0.86, 0.93]
const share = (i: number, u: number) => {
  const [k, l] = KNUCKLES[i], a = ROOT / FINGERS[i].length
  return u < 0.5 ? mix(a, k, u * 2) : u < 0.75 ? mix(k, l, u * 4 - 2) : mix(l, END, u * 4 - 3)
}

/** Where the skin meets the body, from the armpit (0) to its trailing corner (1). */
const onBody = (v: number) => { const { p, s } = onFlank(mix(1.2, -1.95, v), mix(4.66, 3.45, v ** 1.4)); return { p: p.clone().multiply(new Vector3(0.94, 1, 1)), s } }
/** A helper bone in the middle of a skin, hung between its two borders: a place on each, the way along it, and the bone that carries it. */
export interface Hanger { name: string; parent: string; ends: { bone: string; at: Vector3; way: Vector3 }[] }
const border = (bone: string, f: (u: number) => Vector3, u: number) => ({ bone, at: f(u), way: f(u - 0.06).sub(f(u + 0.06)) })
const ray = (i: number, u: number, part = 'b') => border(`finger${i + 1}${part}_L`, x => FINGERS[i].at(share(i, x)), u)
export const WEBS: Hanger[] = [0, 1, 2].map(i => ({ name: `web${i + 1}_L`, parent: 'hand_L', ends: [ray(i, 0.62), ray(i + 1, 0.62)] }))
export const FOLDS: Hanger[] = [
  { name: 'fold1_L', parent: 'chest', ends: [border('chest', v => onBody(v).p, 0.3), ray(3, 0.3, 'a')] },
  { name: 'fold2_L', parent: 'chest', ends: [border('body', v => onBody(v).p, 0.8), ray(3, 0.75)] },
]

const bump = (x: number, at: number, wide: number) => Math.exp(-(((x - at) / wide) ** 2))
const fingerRadius = (i: number, t: number) => (0.098 - 0.056 * t) * (1 + 0.45 * bump(t, KNUCKLES[i][0], 0.02) + 0.45 * bump(t, KNUCKLES[i][1], 0.018)) * (t > 0.93 ? Math.sqrt(clamp((1 - t) / 0.07)) : 1)
const armRadius = (t: number) => mix(0.13, 0.15, smooth(0.1, 0.3, t)) + 0.03 * bump(t, arm.knots[4], 0.05)

/** Middle, leading side and way of a rod at a share of its length. */
function frame(rod: typeof arm, t: number) {
  const way = rod.at(Math.min(1, t + 0.01)).sub(rod.at(Math.max(0, t - 0.01))).normalize()
  return { at: rod.at(t), way, lead: new Vector3(-way.z, 0, way.x).normalize() }
}

function armWeights(t: number): Weights {
  const [s, e, w] = [arm.knots[2], arm.knots[4], 1]
  const free = smooth(s - 0.09, s + 0.06, t), elbow = Math.max(0, 1 - Math.abs(t - e) / 0.09), past = t > e ? 1 : 0, hand = smooth(w - 0.2, w - 0.08, t)
  return {
    chest: 1 - free, humerus_L: free * (past ? 0 : 1 - elbow), elbow_L: free * elbow,
    forearm_L: free * (past ? 1 - elbow : 0) * (1 - hand), hand_L: free * hand,
  }
}
function fingerWeights(i: number, t: number): Weights {
  const name = 'finger' + (i + 1), from = ROOT / FINGERS[i].length, [k, l] = KNUCKLES[i], a = smooth(from, from + 0.09, t), b = smooth(k - 0.1, k + 0.1, t), c = smooth(l - 0.1, l + 0.1, t)
  return { hand_L: 1 - a, [name + 'a_L']: a * (1 - b), [name + 'b_L']: b * (1 - c), [name + 'c_L']: c }
}

export function buildWing(mesh: Mesh) {
  shoulder(mesh)
  const shell = mesh.faces.length, bone = shade(0.95, 0.03), skin = shade(0.5), edge = shade(0.38)
  const up = (p: Vector3, h: number) => p.clone().setY(p.y + h)
  type Row = { p: Vector3; w: Weights; h: number; c: Vector3 }[]
  /** Both faces of a sheet between neighbouring rows; rows may differ in number of points. */
  function sheet(rows: Row[], under = (h: number) => -h, bare = (_top: boolean, _row: number, _column: number) => false) {
    for (const side of [1, -1]) {
      const ids = rows.map(row => row.map(v => mesh.add(up(v.p, side > 0 ? v.h : under(v.h)), v.w, v.c)))
      for (let r = 0; r + 1 < ids.length; r++) {
        const a = ids[r], b = ids[r + 1]
        for (let i = 0, j = 0; i < a.length - 1 || j < b.length - 1;) {
          const stepB = j < b.length - 1 && (i === a.length - 1 || (j + 0.5) / (b.length - 1) <= (i + 0.5) / (a.length - 1))
          const t = stepB ? [a[i], b[j], b[j + 1]] : [a[i], b[j], a[i + 1]], hidden = bare(side > 0, r, stepB ? j : i)
          if (stepB) j++; else i++
          if (hidden) continue
          if (side > 0) mesh.face('membrane', t[0], t[1], t[2]); else mesh.face('membrane', t[0], t[2], t[1])
        }
      }
    }
  }
  const under = (h: number) => Math.abs(h) <= SKIN ? -h : -h * 0.85

  // cross-sections of the rods, from the leading to the trailing side
  const ACROSS = [1, 0.72, 0, -0.72, -1], HIGH = [0, 0.74, 1.05, 0.74, 0]
  const section = (rod: typeof arm, t: number, r: number, w: Weights, thin: number, c = bone, front = false): Row => {
    const { at, lead } = frame(rod, t)
    return ACROSS.map((x, k) => ({ p: at.clone().addScaledVector(lead, x * r), w, h: HIGH[k] * r + (HIGH[k] || (front && !k) ? 0 : thin), c }))
  }
  const fingers = FINGERS.map((f, i) => [...ROWS.map(u => share(i, u)), 0.96, 0.98, 1].map((t, k) =>
    section(f, t, fingerRadius(i, t), fingerWeights(i, t), k < ROWS.length - 1 ? SKIN : 0, bone, i === 0)))
  for (const f of fingers) f[f.length - 1] = [f.at(-1)![2]].map(v => ({ ...v, h: 0 }))
  const armRows = ARM.map((t, k) => section(arm, t, armRadius(t), armWeights(t), k ? SKIN : 0, bone, true))
  // neighbours at the hand share their corner
  const wristEnd = armRows.at(-1)!
  for (let i = 0; i < 4; i++) {
    const a = fingers[i][0][4], b = i < 3 ? fingers[i + 1][0][0] : wristEnd[4]
    a.p = b.p = a.p.clone().add(b.p).multiplyScalar(0.5)
  }
  // the crust of rime takes the place of the leading faces: three columns above, two below
  const crusted = (top: boolean, column: number) => column < (top ? 3 : 2), from = armRows.findIndex((_, i) => ARM[i] >= BARE)
  fingers.forEach((f, i) => sheet(f, under, (top, row, column) => !i && row < ROWS.length && crusted(top, column)))
  sheet(armRows, under, (top, row, column) => row >= from && crusted(top, column))

  // hand: a dome over the roots of the fingers
  for (const side of [1, -1]) {
    const lead = frame(arm, 1).lead.add(new Vector3(0.75, 0, 0.1)).normalize()
    const loop = [...wristEnd, ...[3, 2, 1, 0].flatMap(i => fingers[i][0].toReversed().slice(1)), { p: WRIST.clone().addScaledVector(lead, 0.2), w: { hand_L: 1 }, h: 0, c: bone }]
    const ids = loop.map(v => mesh.add(up(v.p, side > 0 ? v.h : under(v.h)), v.w, v.c)), middle = mesh.add(up(WRIST, side * 0.15), { hand_L: 1 }, bone)
    // from the front of the arm round by the back to the front of the first finger, less what the rime covers
    const cover = side > 0 ? 3 : 2
    ids.forEach((a, i) => { const b = ids[(i + 1) % ids.length]; if (i < cover || i >= ids.length - 2 - cover) return; if (side > 0) mesh.face('membrane', middle, b, a); else mesh.face('membrane', middle, a, b) })
  }
  // root of the arm, inside the shoulder
  const root = armRows[0], cap = [...root.map(v => up(v.p, v.h)), ...root.slice(1, -1).toReversed().map(v => up(v.p, under(v.h)))].map(p => mesh.add(p, root[0].w, bone))
  for (let i = 1; i + 1 < cap.length; i++) mesh.face('membrane', cap[0], cap[i], cap[i + 1])

  // darker in the hollows beside the bones and towards the hand, faintly streaked along the pleats
  const tone = (across: number, out: number, j: number) => skin.clone().multiplyScalar((0.72 + 0.36 * Math.sin(Math.PI * clamp(across)) ** 0.6) * (0.8 + 0.25 * out) * (j % 2 ? 1.06 : 0.94))
  // skin between the fingers: rows run across, hung between the rods and scalloped at the rim
  const hang = (s: number) => 1 - Math.abs(2 * s - 1) ** 2.4
  for (let i = 0; i < 3; i++) {
    const rows = ROWS.map((u, k): Row => {
      const a = fingers[i][k][4], b = fingers[i + 1][k][0], wide = a.p.distanceTo(b.p), rich = k > ROWS.length - 3 ? 0.27 : 0.42, n = k ? Math.max(1, Math.min(11, Math.round(wide / rich))) : 0
      return Array.from({ length: n + 1 }, (_, j) => {
        const s = n ? j / n : 0, back = 0.135 * u ** 2.5 * hang(s), ta = share(i, u) - back, tb = share(i + 1, u) - back
        const p = j === 0 ? a.p : j === n ? b.p : FINGERS[i].at(ta).lerp(FINGERS[i + 1].at(tb), s)
        const pleat = j && j < n ? 0.02 * (j % 2 - 0.5) * Math.sin(Math.PI * u) : 0
        const billow = pleat + wide * 0.085 * Math.sin(Math.PI * s) ** 1.7 * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 0.8)))
        return { p: up(p, billow), w: blend(blend(fingerWeights(i, ta), fingerWeights(i + 1, tb), s), { [`web${i + 1}_L`]: 1 }, WEB * smooth(0, 0.4, s) * smooth(1, 0.6, s) * smooth(0.06, 0.32, u)), h: k < ROWS.length - 1 ? SKIN : 0, c: k < ROWS.length - 1 ? tone(s, u, j) : edge }
      })
    })
    sheet(rows)
  }
  // skin between the last finger, the arm and the flank
  const J = armRows.length - 1, K = ROWS.length - 1
  const flank = ROWS.map(u => { const { p, s } = onBody(u); return { w: trunk.weights(p, s), p } })
  const inner = armRows.map(r => r[4]), outer = fingers[3].slice(0, K + 1).map(r => r[4]), start = inner[0].p, end = flank[K].p
  const rim = armRows.map((_, j) => { const u = j / J; return end.clone().lerp(outer[K].p, u).add(new Vector3(0.1, 0.16, 0.85).multiplyScalar(hang(u))) })
  const reach = armRows.map((_, j) => inner[j].p.distanceTo(start) / inner[J].p.distanceTo(start))
  const patch = armRows.map((_, j): Row => ROWS.map((v, k) => {
    const u = mix(j / J, reach[j], (1 - v) ** 2), across = flank[k].p.clone().lerp(outer[k].p, u), down = inner[j].p.clone().lerp(rim[j], v)
    const corners = start.clone().lerp(inner[J].p, u).lerp(end.clone().lerp(outer[K].p, u), v)
    const p = j === J ? outer[k].p : k === 0 ? inner[j].p : k === K ? rim[j] : j === 0 ? flank[k].p : across.add(down).sub(corners)
    const billow = j && j < J && k ? 0.28 * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.85)) : 0
    const w = j === J ? outer[k].w : blend(blend(blend(flank[k].w, outer[k].w, u), inner[j].w, (1 - v) ** 2), blend({ fold1_L: 1 }, { fold2_L: 1 }, smooth(0.35, 0.75, v)), smooth(0, 0.35, u) * smooth(1, 0.65, u) * smooth(0, 0.3, v))
    return { p: up(p, billow), w, h: j && k < K ? SKIN : 0, c: k < K ? tone(u, v, j) : edge }
  }))
  sheet(patch)

  rime(mesh, shell)
}

/** The scales of the trunk run out over the upper arm, down to where the rime begins. */
function shoulder(mesh: Mesh) {
  const middle = line([ARMPIT.clone().setX(0.72), ARMPIT.clone().lerp(SHOULDER, 0.6).setX(0.98), arm.at(0.17), arm.at(0.25), arm.at(0.33)])
  const sleeve: Skin = {
    at(s, f) {
      const { at, way, lead } = frame(middle, clamp(s / middle.length)), t = s / middle.length, a = f * Math.PI * 2, open = (1 - clamp(t)) ** 1.7
      const up = lead.clone().cross(way).normalize(), front = 0.19 + 0.28 * open, high = 0.17 + 0.17 * open
      at.addScaledVector(up, Math.cos(a) * high).addScaledVector(lead, Math.sin(a) * front)
      // the first ring lies on the back it grows out of
      return at.setX(mix(at.x, onFlank(at.z, at.y).p.x, open))
    },
    around: s => Math.PI * 2 * (0.18 + 0.28 * (1 - clamp(s / middle.length)) ** 1.7),
    weights: (_p, s) => { const t = smooth(0, 0.75, s / middle.length); return { chest: 1 - t, humerus_L: t } },
  }
  scales(mesh, sleeve, { from: 0, to: middle.length, count: s => s < 0.5 ? 10 : 8, row: () => 0.66, lift: () => 0.16, detail: () => 2, material: () => 'scales', colour: () => shade(0.66), seed: 11, jitter: 0.2, tip: arm.at(0.36) })
}


/** The rime begins at this share of the arm. */
const BARE = 0.19
/** Clumps of three needles on one wing. */
const TUFTS = 178
/** Rime along the leading edge: a lumpy crust, and tufts of needles that grow out of it and lean back over the skin. */
function rime(mesh: Mesh, wing: number) {
  const next = random(5), tip = FINGERS[0], bend = 0.93, first = arm.length * (bend - BARE), around = 6
  const path = line([...Array.from({ length: 9 }, (_, i) => arm.at(mix(BARE, bend, i / 8))), WRIST.clone().add(new Vector3(0.12, 0, 0.1)), ...Array.from({ length: 12 }, (_, i) => tip.at(mix(0.06, 0.95, i / 11)))])
  const place = (t: number) => {
    const d = t * path.length, a = BARE + d / arm.length, b = 0.06 + (d - first - 0.4) / tip.length, fade = smooth(0, 0.05, t) * smooth(1, 0.75, t) ** 0.6
    const [w, r] = d < first ? [armWeights(Math.min(a, 1)), armRadius(a)] : b < 0.08 ? [{ hand_L: 1 }, 0.15] : [fingerWeights(0, b), fingerRadius(0, Math.min(b, 0.9))]
    return { ...frame(path, t), w, r, fade }
  }
  const out = (f: { lead: Vector3 }, angle: number) => f.lead.clone().multiplyScalar(Math.cos(angle)).add(new Vector3(0, Math.sin(angle), 0))
  const rows = Math.round(path.length / 0.13)
  const net = Array.from({ length: rows + 1 }, (_, i) => {
    const f = place(i / rows)
    return Array.from({ length: around + 1 }, (_, k) => {
      const rim = k === 0 || k === around, angle = mix(2.35, -1.45, (k + (rim ? 0 : (next() - 0.5) * 0.7)) / around), lump = next()
      const p = f.at.clone().addScaledVector(out(f, angle), rim ? f.r : f.r + f.fade * mix(0.01, 0.12, lump ** 1.5)).addScaledVector(f.way, rim ? 0 : (next() - 0.5) * 0.11)
      return { p, w: f.w, c: rim ? 0.6 : mix(0.62, 1, lump) }
    })
  })
  const crust = mesh.faces.length, longest = (rings: number[][]) => rings.sort((a, b) => b.length - a.length)[0]
  const gap = longest(mesh.rings(wing))
  // facets, not a skin: ice has edges
  const facet = (...v: typeof net[0]) => { const [a, b, c] = v.map(q => mesh.add(q.p, q.w, shade(q.c))); mesh.face('rime', a, b, c) }
  for (let i = 0; i < rows; i++) for (let k = 0; k < around; k++) {
    const [a, b, c, d] = [net[i][k + 1], net[i + 1][k + 1], net[i + 1][k], net[i][k]]
    if (next() < 0.5) { facet(a, b, c); facet(a, c, d) } else { facet(a, b, d); facet(b, c, d) }
  }
  mesh.bridge('rime', gap, longest(mesh.rings(crust)), () => ({ c: shade(0.6) }))

  const needle = (root: Vector3, way: Vector3, long: number, thick: number, w: Weights) => {
    const x = way.clone().cross(new Vector3(0.3, 0.2, 1)).normalize(), y = way.clone().cross(x), c = 0.86 + 0.14 * next(), turn = next() * 6
    const base = [0, 1, 2].map(k => root.clone().addScaledVector(x, Math.cos(turn + k * 2.09) * thick).addScaledVector(y, Math.sin(turn + k * 2.09) * thick)), peak = root.clone().addScaledVector(way, long)
    for (let k = 0; k < 3; k++) mesh.face('rime', mesh.add(base[k], w, shade(0.62)), mesh.add(base[(k + 1) % 3], w, shade(0.62)), mesh.add(peak, w, shade(c)))
  }
  for (let i = 0; i < TUFTS; i++) {
    const f = place((i + next()) / TUFTS), fringe = i % 3 === 0, angle = fringe ? mix(1.9, 2.5, next()) : mix(2, -1.3, next())
    const root = f.at.clone().addScaledVector(out(f, angle), f.r + 0.02 * f.fade), sweep = f.way.clone().multiplyScalar(0.9 * next() + 0.1)
    // the fringe lies over the skin, the rest bristles off the bone
    const way = fringe ? f.lead.clone().multiplyScalar(-1).add(new Vector3(0, 0.12, 0)).add(sweep) : out(f, angle).addScaledVector(f.lead, -0.3).add(sweep.multiplyScalar(1.6))
    for (let k = 0; k < 3; k++) {
      const long = (fringe ? mix(0.12, 0.27, next() ** 1.6) : mix(0.09, 0.18, next())) * (0.35 + 0.65 * f.fade)
      needle(root.clone().addScaledVector(f.way, (k - 1) * 0.045), way.clone().addScaledVector(f.way, (k - 1) * 0.4).add(new Vector3(0, (next() - 0.5) * 0.3, 0)).normalize(), long, 0.034, f.w)
    }
  }
}
