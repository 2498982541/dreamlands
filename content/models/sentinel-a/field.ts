// A small sculpting kit: an ordered list of smooth additions, cuts and strokes that together give a signed distance.
export type P = number[]
export type Part = 'body' | 'heads' | 'hand-right' | 'hand-left'

export interface Look {
  /** Depth of the bedding ledges: 1 = open cliff, 0 = none. */
  rock?: number
  /** How coarsely the surface is hewn into flat plates: 1 = plates the size of a house row, 0 = as drawn. */
  plate?: number
  part?: Part
}
export interface Op extends Required<Look> {
  mode: 'add' | 'cut' | 'stroke'
  /** Blend radius in metres, or half the width of a stroke. */
  k: number
  depth: number
  /** 0 = world; -1 or 1 = that head, mirrored about its own axis. */
  head: number
  dist: Form
}

export const HEAD_X = 57
const { sqrt, abs, max, min, hypot } = Math

/** Catmull-Rom through the points, each step cut into `cuts` pieces; one cut leaves straight pieces. */
export function curve(points: P[], cuts = 5): P[] {
  const out: P[] = []
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b, c, d] = [points[max(i - 1, 0)], points[i], points[i + 1], points[min(i + 2, points.length - 1)]]
    for (let j = 0; j < cuts; j++) {
      const t = j / cuts
      out.push(b.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)))
    }
  }
  return [...out, points.at(-1)!]
}
export const unit = (v: P) => { const l = hypot(...v) || 1; return v.map(c => c / l) }

/** A form knows a ball that holds it, so that far forms cost nothing. */
export interface Form { (x: number, y: number, z: number): number; hold: P }
function form(points: P[], reach: number, dist: (x: number, y: number, z: number) => number): Form {
  const c = [0, 1, 2].map(a => (min(...points.map(p => p[a])) + max(...points.map(p => p[a]))) / 2)
  return Object.assign(dist, { hold: [...c, reach + max(...points.map(p => hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])))] })
}

/** Cross-sections: an ellipse, an ellipse nearly square, a block with cut corners, a keeled blade. */
const sections = {
  round: (u: number, v: number) => sqrt(u * u + v * v),
  square: (u: number, v: number) => sqrt(sqrt(u ** 4 + v ** 4)),
  hewn: (u: number, v: number) => max(u, v, (u + v) * 0.66),
  blade: (u: number, v: number) => u + v,
}
/**
 * A limb along points [x, y, z, half width, half thickness = half width]. `up` points across the thickness.
 * With `cuts` = 1 it runs straight from point to point.
 */
export function tube(points: P[], { up = [0, 0, 1], section = 'round' as keyof typeof sections, cuts = 5 } = {}) {
  const nodes = curve(points.map(p => [p[0], p[1], p[2], p[3], p[4] ?? p[3]]), cuts), n = nodes.length - 1, S = 11, shape = sections[section]
  // Round limbs end in half a ball, hewn ones almost flat.
  const blunt = section === 'round' ? 1 : 2.4
  // Per node: place, half width, half thickness, direction, side.
  const data = new Float64Array(nodes.flatMap((p, i) => {
    const a = nodes[max(i - 1, 0)], b = nodes[min(i + 1, n)], t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
    return [...p, ...t, ...unit([t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]])]
  }))
  return form(points, max(...nodes.map(p => max(p[3], p[4]))) * 1.2, (x, y, z) => {
    let best = Infinity, o = 0, t = 0
    for (let i = 0; i < n; i++) {
      const j = i * S, ax = data[j], ay = data[j + 1], az = data[j + 2], ex = data[j + S] - ax, ey = data[j + S + 1] - ay, ez = data[j + S + 2] - az
      const px = x - ax, py = y - ay, pz = z - az, h = max(0, min(1, (px * ex + py * ey + pz * ez) / (ex * ex + ey * ey + ez * ez)))
      const q = (px - h * ex) ** 2 + (py - h * ey) ** 2 + (pz - h * ez) ** 2
      if (q < best) { best = q; o = j; t = h }
    }
    const mix = (k: number) => data[o + k] + (data[o + S + k] - data[o + k]) * t
    const qx = x - mix(0), qy = y - mix(1), qz = z - mix(2), ra = mix(3), rb = mix(4)
    const tx = mix(5), ty = mix(6), tz = mix(7), sx = mix(8), sy = mix(9), sz = mix(10)
    const ux = sy * tz - sz * ty, uy = sz * tx - sx * tz, uz = sx * ty - sy * tx
    const a = (qx * sx + qy * sy + qz * sz) / sqrt(sx * sx + sy * sy + sz * sz), b = (qx * ux + qy * uy + qz * uz) / (sqrt(ux * ux + uy * uy + uz * uz) || 1)
    const place = o / S + t, beyond = place === 0 || place === n ? max(0, qx * qx + qy * qy + qz * qz - a * a - b * b) : 0
    const norm = hypot(shape(abs(a) / ra, abs(b) / rb), sqrt(beyond) * blunt / min(ra, rb))
    return norm < 1e-4 ? -min(ra, rb) : sqrt(a * a + b * b + beyond) * (1 - 1 / norm)
  })
}

export function ball(c: P, r: P, turn: P = [0, 0, 0]) {
  const m = rotation(turn)
  return form([c], max(...r), (x, y, z) => {
    const px = x - c[0], py = y - c[1], pz = z - c[2]
    const a = (m[0] * px + m[1] * py + m[2] * pz) / r[0], b = (m[3] * px + m[4] * py + m[5] * pz) / r[1], d = (m[6] * px + m[7] * py + m[8] * pz) / r[2]
    const k = sqrt(a * a + b * b + d * d), g = sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2)
    return g < 1e-9 ? -min(r[0], r[1], r[2]) : k * (k - 1) / g
  })
}

export function box(c: P, half: P, turn: P = [0, 0, 0]) {
  const m = rotation(turn)
  return form([c], hypot(...half), (x, y, z) => {
    const px = x - c[0], py = y - c[1], pz = z - c[2]
    const a = abs(m[0] * px + m[1] * py + m[2] * pz) - half[0], b = abs(m[3] * px + m[4] * py + m[5] * pz) - half[1], d = abs(m[6] * px + m[7] * py + m[8] * pz) - half[2]
    return hypot(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0)
  })
}
/** Rows of the inverse of a turn about x, then y, then z, in degrees. */
function rotation([rx, ry, rz]: P) {
  const [a, b, c] = [rx, ry, rz].map(v => v * Math.PI / 180), { sin, cos } = Math
  return [
    cos(c) * cos(b), sin(c) * cos(b), -sin(b),
    cos(c) * sin(b) * sin(a) - sin(c) * cos(a), sin(c) * sin(b) * sin(a) + cos(c) * cos(a), cos(b) * sin(a),
    cos(c) * sin(b) * cos(a) + sin(c) * sin(a), sin(c) * sin(b) * cos(a) - cos(c) * sin(a), cos(b) * cos(a),
  ]
}

/**
 * A body drawn by its cross-sections along z and mirrored in x: rows [z, x0, y0, x1, y1, ...], each from the top of
 * the middle line outwards and round to its bottom. Edges between the points stay as planes, softened by `round`.
 */
export function planes(rows: P[], round: number, cuts = 3) {
  const n = (rows[0].length - 1) / 2
  // Drawn in by the rounding, which is added again as distance.
  const inner = curve(rows, cuts).map(([z, ...r]) => {
    const p = Array.from({ length: n + 2 }, (_, i) => i === 0 ? [-r[2], r[3]] : i === n + 1 ? [-r[2 * n - 4], r[2 * n - 3]] : [r[2 * i - 2], r[2 * i - 1]])
    const side = (i: number) => unit([p[i][1] - p[i + 1][1], p[i + 1][0] - p[i][0]])
    return [z, ...p.slice(1, -1).flatMap((q, i) => {
      const a = side(i), b = side(i + 1), s = round / max(0.4, 1 + a[0] * b[0] + a[1] * b[1])
      return [max(0, q[0] - (a[0] + b[0]) * s), q[1] - (a[1] + b[1]) * s]
    })]
  })
  const S = 2 * n + 1, data = new Float64Array(inner.flat()), last = inner.length - 1, r = new Float64Array(2 * n)
  return form(rows.flatMap(([z, ...p]) => Array.from({ length: n }, (_, i) => [[p[2 * i], p[2 * i + 1], z], [-p[2 * i], p[2 * i + 1], z]]).flat()), 0, (x, y, z) => {
    let i = 0
    while (i < last - 1 && data[(i + 1) * S] < z) i++
    const a = i * S, b = a + S, t = max(0, min(1, (z - data[a]) / (data[b] - data[a])))
    for (let j = 0; j < 2 * n; j++) r[j] = data[a + 1 + j] + (data[b + 1 + j] - data[a + 1 + j]) * t
    x = abs(x)
    let best = Infinity, inside = false
    for (let j = 0; j < 2 * n; j += 2) {
      const ax = r[j], ay = r[j + 1], end = j + 2 === 2 * n, bx = end ? r[0] : r[j + 2], by = end ? r[1] : r[j + 3]
      if (ay > y !== by > y && x < ax + (y - ay) / (by - ay) * (bx - ax)) inside = !inside
      if (end) break
      const ex = bx - ax, ey = by - ay, h = max(0, min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)))
      best = min(best, (x - ax - h * ex) ** 2 + (y - ay - h * ey) ** 2)
    }
    const d = (inside ? -1 : 1) * sqrt(best), dz = max(data[0] - z, z - data[last * S]) + round
    return sqrt(max(d, 0) ** 2 + max(dz, 0) ** 2) + min(max(d, dz), 0) - round
  })
}

/** Distance to a line of points; `along` drops an axis, so that the stroke is stamped straight through all that lies above `from`. */
export function line(points: P[], along?: 'x' | 'z', from = -Infinity) {
  const drop = along ? 'xyz'.indexOf(along) : -1
  const fine = curve(points.map(p => p.map((v, i) => i === drop ? 0 : v)))
  return form(points, along ? Infinity : 0, (x, y, z) => {
    if (drop === 0) x = 0
    if (drop === 2) { if (z < from) return Infinity; z = 0 }
    let best = Infinity
    for (let i = 0; i + 1 < fine.length; i++) {
      const a = fine[i], b = fine[i + 1], ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]
      const t = max(0, min(1, (px * ex + py * ey + pz * ez) / (ex * ex + ey * ey + ez * ez)))
      best = min(best, (px - t * ex) ** 2 + (py - t * ey) ** 2 + (pz - t * ez) ** 2)
    }
    return sqrt(best)
  })
}

/** What rules at the place of the last `evaluate`; `groove` is the depth of the strokes there. */
export const at = { rock: 0, plate: 0, groove: 0, part: 'body' as Part }

/** Distance to the bare figure, without grooves and without rock. */
export function evaluate(ops: Op[], x: number, y: number, z: number) {
  let d = 1e6, rock = 0, plate = 0, groove = 0, part: Part = 'body'
  for (const op of ops) {
    let px = x
    if (op.head) {
      px = abs(x - op.head * HEAD_X)
      if (op.mode !== 'add' && x * op.head < 0) continue
    }
    const [cx, cy, cz, reach] = op.dist.hold, far = sqrt((px - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) - reach
    if (far > (op.mode === 'add' ? d + op.k : op.mode === 'cut' ? op.k - d : op.k)) continue
    const e = op.dist(px, y, z)
    if (op.mode === 'stroke') {
      const r = abs(e) / op.k
      if (r < 1) groove += op.depth * (1 - r) * (1 - r * r)
      continue
    }
    const cut = op.mode === 'cut' ? -1 : 1, own = d * cut
    const h = max(op.k - abs(own - e), 0) / op.k, m = h * h / 2, s = m * op.k / 2
    const mix = own < e ? m : 1 - m
    d = cut * (min(own, e) - s)
    if (mix > 0) {
      rock += (op.rock - rock) * mix; plate += (op.plate - plate) * mix
      if (mix > 0.5 && cut > 0) part = op.part
    }
  }
  at.rock = rock; at.plate = plate; at.groove = groove; at.part = part
  return d
}

/** The operations that can matter within `radius` of a point. */
export function near(ops: Op[], x: number, y: number, z: number, radius: number) {
  const r = radius * 1.5
  const dist = ops.map(op => op.dist(op.head ? abs(x - op.head * HEAD_X) : x, y, z))
  let least = Infinity
  ops.forEach((op, i) => { if (op.mode === 'add') least = min(least, dist[i]) })
  return ops.filter((op, i) => op.mode === 'add' ? dist[i] < least + 2 * r + 2 * op.k : dist[i] < r + op.k)
}
