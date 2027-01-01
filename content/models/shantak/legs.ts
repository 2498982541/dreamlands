// Legs: scaled drumstick and shank, then a foot of four toes with talons.
import { Ray, Vector3 } from 'three'
import { station, trunk } from './body.ts'
import { clip, egg, gradient, polygonize, rod, simplify, smax, smin, type Field } from './field.ts'
import { shade, tint, type Mesh, type Weights } from './mesh.ts'
import { scales, type Skin } from './scales.ts'
import { clamp, curve, mix, onSheet, PX, smooth, world } from './sheet.ts'

// front x y, rear x y, middle sideways, half width; the first ones lie inside the body
const SECTIONS = [
  [374, 262, 462, 254, 53, 30], [373, 288, 465, 276, 54, 31.5], [377, 313, 468, 298, 55, 30], [388, 335, 471, 319, 55, 27], [406, 355, 475, 338, 55, 23.5], [423, 369, 480, 356, 55, 21],
  [433, 382, 485, 377, 56, 20], [439, 396, 482, 393, 56, 17.8], [441, 410, 477, 410, 57, 16.2], [441, 425, 475, 426, 58, 15.6],
  [438, 440, 474, 441, 58, 15.8], [435, 449, 474, 450, 59, 16.6], [433, 455.5, 475, 456, 59, 17.4],
]
const along = [0]
for (let i = 1; i < SECTIONS.length; i++) {
  const m = (k: number) => [(SECTIONS[k][0] + SECTIONS[k][2]) / 2, (SECTIONS[k][1] + SECTIONS[k][3]) / 2]
  along.push(along[i - 1] + Math.hypot(m(i)[0] - m(i - 1)[0], m(i)[1] - m(i - 1)[1]) * PX)
}
const section = curve(SECTIONS, along), LENGTH = along.at(-1)!, KNEE = along[6], SHANK = along[9]
export const HIP = [418, 262, 50], HOCK = [461, 377, 56], ANKLE = [454, 452, 59]

// joints of each toe in sheet pixels, thickness there, then the talon: root, bend, point
export const TOES = [
  { name: 'toe1', cut: 23, points: [[445, 466, 47], [430, 472, 35.5], [420, 477, 28], [412, 479, 22]], claw: [[413, 474, 23], [400, 466, 13.5], [393, 492.5, 6]] },
  { name: 'toe2', cut: 20, points: [[442, 466, 59], [424, 472, 59], [412, 477, 59], [403, 479, 59]], claw: [[404, 474, 59], [386, 465, 59], [375, 493, 58]] },
  { name: 'toe3', cut: 23, points: [[445, 466, 71], [430, 472, 82.5], [420, 477, 90], [412, 479, 96]], claw: [[413, 474, 95], [400, 466, 104.5], [393, 492.5, 112]] },
  { name: 'toe4', cut: 12, points: [[462, 470, 59], [470, 475, 59], [477, 478, 59], [481, 479, 59]], claw: [[478, 474, 59], [500, 462, 59], [512, 491, 59]] },
]
const THICK = [12.5, 9.8, 9.4, 9.6]

/** The muscle of the thigh as the trunk sees it, so that the flank swells towards it. */
export const legField = (x: number, y: number, z: number) => egg(x, y, z, [424, 276, 54], [52, 42, 31.5], 0.5)

function axis(p: Vector3) {
  const a = world(HIP[0], HIP[1], HIP[2]), b = world(HOCK[0], HOCK[1], HOCK[2]), q = new Vector3(Math.abs(p.x), p.y, p.z)
  const d = b.clone().sub(a), t = q.clone().sub(a).dot(d) / d.lengthSq()
  return { t, r: q.distanceTo(a.addScaledVector(d, t)) }
}
/** How far a place follows the thigh; nothing near the middle line, so that the legs do not pull at one another. */
export function thighShare(p: Vector3) { const { t, r } = axis(p); return smooth(-0.05, 0.55, t) * smooth(1.1, 0.5, r) * smooth(0.2, 0.55, Math.abs(p.x)) }
/** Middle of the leg, and the half axes of its section, in sheet pixels. */
function middle(s: number) {
  const [fx, fy, rx, ry, cx, hw] = section(clamp(s, 0, LENGTH))
  return { x: (fx + rx) / 2, y: (fy + ry) / 2, ax: (fx - rx) / 2, ay: (fy - ry) / 2, cx, hw }
}
/** Where the trunk is left open for the leg: inside the tube that comes out of it. */
export function legOpening(p: Vector3) {
  const [x, y, w] = onSheet(p)
  let near = 9, inside = 9
  for (let s = 0; s < KNEE; s += 0.04) {
    const m = middle(s), long = m.ax ** 2 + m.ay ** 2, along = ((x - m.x) * m.ax + (y - m.y) * m.ay) / long, off = Math.abs((x - m.x) * m.ay - (y - m.y) * m.ax) / Math.sqrt(long)
    if (off < near) { near = off; inside = Math.hypot(along, (Math.abs(w) - m.cx) / m.hw) }
  }
  return near < 3 && inside < 1.02 // not what lies above its upper end
}

const tube = (s: number, f: number) => {
  // wider plates down the front of the shank
  const m = middle(s), a = -(f + 0.085 * smooth(KNEE, SHANK, s) * Math.sin(f * Math.PI * 2)) * Math.PI * 2, c = Math.cos(a)
  return world(m.x + m.ax * c, m.y + m.ay * c, m.cx + m.hw * Math.sin(a))
}
/** Place along the leg where it comes out of the body, by turn. */
const EXITS = 24, exits: number[] = []
function exit(f: number) {
  if (!exits.length) {
    const flank = Array.from({ length: 41 }, (_, i) => Array.from({ length: 31 }, (_, k) => trunk.at(station(8 + i * 0.22), 0.1 + k * 0.4 / 30))), hit = new Vector3()
    for (let e = 0; e < EXITS; e++) {
      let last = 0.3
      for (let s = 0; s < along[5]; s += 0.05) {
        const from = tube(s, e / EXITS), way = tube(s + 0.05, e / EXITS).sub(from), long = way.length(), ray = new Ray(from, way.normalize())
        for (let i = 0; i < 40; i++) for (let k = 0; k < 30; k++) for (const [a, b, c] of [[flank[i][k], flank[i + 1][k], flank[i + 1][k + 1]], [flank[i][k], flank[i + 1][k + 1], flank[i][k + 1]]])
          if (ray.intersectTriangle(a, b, c, false, hit) && hit.distanceTo(from) < long) last = s + 0.05 * hit.distanceTo(from) / long
      }
      exits.push(last)
    }
  }
  const at = (f - Math.floor(f)) * EXITS, i = Math.floor(at)
  return mix(exits[i % EXITS], exits[(i + 1) % EXITS], at - i)
}

const shank: Skin = {
  at: (s, f) => tube(s + exit(f) * clamp(1 - s / KNEE), f),
  around: s => { const { ax, ay, hw } = middle(Math.max(s, along[2])); return Math.PI * (Math.hypot(ax, ay) + hw) * PX },
  weights(p, s): Weights {
    const knee = smooth(KNEE - 0.42, KNEE + 0.42, s), foot = smooth(SHANK, LENGTH, s)
    const body = 1 - thighShare(p)
    return { body: body * (1 - knee), thigh_L: (1 - body) * (1 - knee), shank_L: knee * (1 - foot), foot_L: knee * foot }
  },
}

export function buildLeg(mesh: Mesh) {
  scales(mesh, shank, {
    from: 0, to: LENGTH, count: () => 12, seed: 21, jitter: 0.2, material: s => s < KNEE ? 'scales' : 'hide',
    row: s => 0.8 - 0.22 * smooth(along[3], KNEE, s), lift: s => 0.17 - 0.1 * smooth(along[4], along[8], s), detail: (s, f) => s < along[5] && f > 0.45 ? 2 : s < along[7] ? 1 : 0, // the inner side is plainer
    colour: s => tint(s < KNEE ? 'scales' : 'hide', 0.7, smooth(along[3], SHANK, s)),
  })
}

const FLOOR = 491.5, ANKLE_CUT = 457.5
const foot: Field = (x, y, z) => {
  let f = smin(rod(x, y, (z - 59) * 1.12, [454, 446, 0], [454, 463, 0], 19.6, 16), egg(x, y, z, [453, 474, 59], [16, 15, 15]), 8)
  for (const { points: p } of TOES) {
    let toe = 1e3
    for (let k = 0; k < 3; k++) toe = smin(toe, rod(x, y, z, p[k], p[k + 1], THICK[k], THICK[k + 1]), 2)
    for (const k of [1, 3]) toe = smin(toe, egg(x, y, z, [p[k][0], 484.5, p[k][2]], [9.2, 7, 8.2]), 4)
    f = smin(f, toe, 5)
  }
  return smax(f, y - FLOOR, 3)
}
/** Place along a toe, in pixels from its root, and the distance beside it. */
function onToe({ points: p }: typeof TOES[0], x: number, z: number) {
  const dx = p[3][0] - p[0][0], dz = p[3][2] - p[0][2], length = Math.hypot(dx, dz)
  return { length, way: [dx / length, dz / length], a: ((x - p[0][0]) * dx + (z - p[0][2]) * dz) / length, away: Math.abs((x - p[0][0]) * dz - (z - p[0][2]) * dx) / length }
}

export function buildFoot(mesh: Mesh, triangles: number) {
  // palm, open towards the ankle and the toes
  const beyond = (x: number, z: number) => TOES.map(t => ({ ...onToe(t, x, z), cut: t.cut })).filter(t => t.a > 0).reduce((best, t) => t.away < best.away ? t : best, { a: -9, cut: 0, away: 99 })
  const whole = clip(polygonize(foot, [420, ANKLE_CUT - 4, 32], [480, 494, 88], 0.9), (x, y, z) => { const { a, cut } = beyond(x, z); return Math.max(ANKLE_CUT - y, a - cut) })
  const thin = simplify(foot, whole, triangles, (_x, y) => y > 485 ? 0.5 : 1), first = mesh.faces.length, start = mesh.vertices.length
  const light = (x: number, y: number, z: number, g: number[]) => shade(0.3 + 0.65 * [2, 4, 8].reduce((s, d) => s + clamp(foot(x + g[0] * d, y + g[1] * d, z + g[2] * d) / d), 0) / 3)
  for (let i = 0; i < thin.position.length; i += 3) {
    const [x, y, z] = thin.position.slice(i, i + 3), g = gradient(foot, x, y, z, 0.4)
    mesh.add(world(x, y, z), toeWeights(x, z), light(x, y, z, g), new Vector3(g[2], -g[1], -g[0]).normalize())
  }
  for (let t = 0; t < thin.index.length; t += 3) mesh.face('hide', start + thin.index[t], start + thin.index[t + 2], start + thin.index[t + 1])

  const AROUND = 9
  for (const toe of TOES) {
    const { way, length } = onToe(toe, 0, 0), p = toe.points, from = toe.cut + 1.2, plates = toe.name === 'toe4' ? 2 : 4
    const height = curve(p.map(q => [q[1]]), p.map(q => onToe(toe, q[0], q[2]).a))
    const ring = (a: number, plate: number) => Array.from({ length: AROUND }, (_, k) => {
      const e = k / AROUND * Math.PI * 2, up = Math.cos(e), out = Math.sin(e), c = [p[0][0] + way[0] * a, height(a)[0], p[0][2] + way[1] * a]
      const d = [-way[1] * out, -up, way[0] * out]
      let r = 2
      while (r < 17 && foot(c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r) < 0) r += 0.25
      r += plate * smooth(-0.35, 0.5, up)
      const q = c.map((x, i) => x + d[i] * r) as [number, number, number]
      return { p: world(q[0], q[1], q[2]), w: toeWeights(c[0], c[2]), c: light(...q, d) }
    })
    const flat = mesh.faces.length, own = mesh.vertices.length, end = length + 5.5, stops = Array.from({ length: plates + 1 }, (_, i) => from + (end - from) * i / plates)
    for (let i = 0; i < plates; i++) {
      const bend = (stops[i] + stops[i + 1]) / 2, rows = [ring(stops[i], 0), ring(bend, 0.7), ring(stops[i + 1], i === plates - 1 ? 0 : 1)]
      const ids = rows.map((r, k) => r.map(v => mesh.add(v.p, v.w, v.c.clone().multiplyScalar([0.7, 1, 1.12][k])))), dark = shade(0.25)
      const low = ring(stops[i + 1], 0).map(v => mesh.add(v.p, v.w, dark)), rim = rows[2].map(v => mesh.add(v.p, v.w, dark))
      for (let k = 0; k < AROUND; k++) {
        const l = (k + 1) % AROUND, raised = (m: number) => mesh.vertices[rim[m]].p.distanceTo(mesh.vertices[low[m]].p) > 1e-6
        for (const j of [0, 1]) mesh.quad('hide', ids[j][k], ids[j][l], ids[j + 1][l], ids[j + 1][k])
        if (raised(k)) mesh.face('hide', rim[k], rim[l], low[k])
        if (raised(l)) mesh.face('hide', rim[l], low[l], low[k])
      }
      if (i === plates - 1) {
        const q = toe.claw[0], middle = mesh.add(world(q[0], q[1], q[2]).lerp(world(p[3][0] + way[0] * 8, p[3][1], p[3][2] + way[1] * 8), 0.8), toeWeights(q[0], q[2]), shade(0.4))
        for (let k = 0; k < AROUND; k++) mesh.face('hide', ids[2][k], ids[2][(k + 1) % AROUND], middle)
      }
    }
    const near = world(p[0][0] + way[0] * from, p[0][1] + 3, p[0][2] + way[1] * from)
    const [palm] = mesh.rings(first).filter(r => r.length > 5 && r.every(i => i < own && i >= start)).sort((a, b) => mesh.away(a, near) - mesh.away(b, near))
    mesh.bridge('hide', palm, mesh.rings(flat).find(r => r.length > 5)!, () => ({ c: shade(0.6) }))
  }
  for (const toe of TOES) talon(mesh, toe)
}

function toeWeights(x: number, z: number): Weights {
  let best = { foot_L: 1 } as Weights, most = 0
  for (const toe of TOES) {
    const { name, points: p } = toe, { a, away } = onToe(toe, x, z), on = smooth(-2, 12, a) * smooth(16, 10, away)
    const bend = Math.hypot(p[2][0] - p[0][0], p[2][2] - p[0][2]), far = smooth(bend - 5, bend + 5, a)
    if (on > most) { most = on; best = { foot_L: 1 - on, [name + 'a_L']: on * (1 - far), [name + 'b_L']: on * far } }
  }
  return best
}

/** A talon: a horn bent along three points, flatter below. */
function talon(mesh: Mesh, { name, claw }: { name: string; claw: number[][] }) {
  const [a, b, c] = claw.map(p => world(p[0], p[1], p[2])), rings = 6, around = 7, w = { [name + 'b_L']: 1 }
  const at = (t: number) => a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(c, t * t)
  const net = Array.from({ length: rings }, (_, i) => {
    const t = i / rings, way = at(t + 0.02).sub(at(t - 0.02)).normalize(), side = way.clone().cross(new Vector3(0, 1, 0)).normalize(), up = side.clone().cross(way)
    const r = 0.108 * (1 - t) ** 0.7
    return Array.from({ length: around }, (_, k) => {
      const e = k / around * Math.PI * 2
      return mesh.add(at(t).addScaledVector(side, Math.cos(e) * r * 0.82).addScaledVector(up, Math.sin(e) * r * (Math.sin(e) < 0 ? 0.8 : 1.1)), w, shade(0.75 + 0.25 * t))
    })
  })
  const tip = mesh.add(c, w, shade(1)), root = mesh.add(a, w, shade(0.5))
  for (let k = 0; k < around; k++) {
    const l = (k + 1) % around
    for (let i = 0; i + 1 < rings; i++) mesh.quad('claw', net[i][l], net[i][k], net[i + 1][k], net[i + 1][l])
    mesh.face('claw', net[rings - 1][l], net[rings - 1][k], tip)
    mesh.face('claw', root, net[0][k], net[0][l])
  }
}
