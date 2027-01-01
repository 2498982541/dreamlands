// Overlapping scales as one closed skin. Every scale is a leaf hung between two tips of the row before;
// its rounded lower edge stands proud of the skin and is joined to it by a thin underside.
import { Vector3 } from 'three'
import { Mesh, type Material, type Weights } from './mesh.ts'
import { random } from './sheet.ts'

/** A tube-like skin: s runs along it (the way the scales point), f once around it, outward = df x ds. */
export interface Skin { at(s: number, f: number): Vector3; around(s: number): number; weights(p: Vector3, s: number): Weights }
export interface Pattern {
  from: number; to: number
  /** Wanted number of scales round the body; rows gain or lose a pair at a time to follow it. */
  count(s: number): number
  /** Length of a row against the width of a scale. */
  row(s: number): number
  /** Height of the tip against the width of a scale. */
  lift(s: number, f: number, p: Vector3): number
  /** Points along each half of the rounded edge, 1 to 3; 0 is a flat pebble. */
  detail(s: number, f: number): number
  material(s: number): Material
  /** Colour as seen, before edges and undersides are set off. */
  colour(s: number, f: number, p: Vector3): Vector3
  hole?(p: Vector3): boolean
  seed: number
  jitter: number
  tip?: Vector3
}

// rounded edge of a scale, from its shoulder to its tip: share of the half width, share of the row
const LEAF = [[[0.8, 0.66]], [[0.72, 0.55]], [[0.94, 0.3], [0.55, 0.69]], [[1, 0.12], [0.88, 0.45], [0.5, 0.77]]]
interface Node { s: number; f: number; p: Vector3 }

interface Work { mesh: Mesh; skin: Skin; pattern: Pattern; next: () => number }

/** One scale between `left` and `right`, over the skin that `chain` bounds from above. */
function scale({ mesh, skin, pattern, next }: Work, left: Node, chain: Node[], right: Node, tip: Node, width: number) {
  const node = (s: number, f: number): Node => ({ s, f, p: skin.at(s, f) }), vertex = (n: Node, c: Vector3, p = n.p) => mesh.add(p, skin.weights(n.p, n.s), c)
  const fold = right.f < left.f ? 1 : 0, rf = right.f + fold, tf = tip.f < left.f - 0.2 ? tip.f + 1 : tip.f
  const ms = (left.s + right.s) / 2, mf = (left.f + rf) / 2
  const on = (a: number, b: number, side: number) => node(ms + ((side < 0 ? left.s : right.s) - ms) * a + (tip.s - ms) * b, mf + ((side < 0 ? left.f : rf) - mf) * a + (tf - mf) * b)
  const middle = on(0, 0.12, 1)
  if (pattern.hole?.(middle.p)) return
  const n = right.p.clone().sub(left.p).cross(tip.p.clone().sub(left.p)).normalize(), lift = pattern.lift(middle.s, mf, middle.p) * width * (0.85 + 0.3 * next())
  const base = pattern.colour(middle.s, mf, middle.p).multiplyScalar(0.9 + 0.2 * next())
  const dark = base.clone().multiplyScalar(0.42), rim = base.clone().multiplyScalar(1.12), under = base.clone().multiplyScalar(0.25)
  const material = pattern.material(middle.s), leaf = LEAF[pattern.detail(middle.s, mf)]
  const raise = (q: Node, h: number) => q.p.clone().addScaledVector(n, h * lift)
  const edge = (side: number) => leaf.map(([a, b]) => ({ q: on(a, b, side), h: 0.55 + 0.4 * b }))
  const r = edge(1), l = edge(-1)
  const top = [vertex(left, dark), ...chain.map(c => vertex(c, dark)), vertex(right, dark),
    ...r.map(e => vertex(e.q, rim, raise(e.q, e.h))), vertex(tip, rim, raise(tip, 1)), ...l.toReversed().map(e => vertex(e.q, rim, raise(e.q, e.h)))]
  // two halves that meet in a low rib from the crown to the tip
  const high = raise(middle, 0.76), t = 2 + chain.length + r.length, other = mesh.copy(top[t], { c: rim }), rib = Math.floor(chain.length / 2) + 1
  const crowns = [vertex(middle, base, high), vertex(middle, base, high)]
  top.forEach((v, i) => mesh.face(material, crowns[i >= rib && i < t ? 0 : 1], i === t ? other : v, top[(i + 1) % top.length]))
  for (const [end, side] of [[right, r], [left, l]] as const) {
    const strip = [vertex(end, under), ...side.map(e => vertex(e.q, under, raise(e.q, e.h))), vertex(tip, under, raise(tip, 1))], foot = vertex(tip, under)
    for (let i = 0; i + 1 < strip.length; i++)
      if (end === right) mesh.face(material, foot, strip[i + 1], strip[i])
      else mesh.face(material, foot, strip[i], strip[i + 1])
  }
}

export function scales(mesh: Mesh, skin: Skin, pattern: Pattern) {
  const next = random(pattern.seed)
  const work = { mesh, skin, pattern, next }, node = (s: number, f: number): Node => ({ s, f, p: skin.at(s, f) })
  const vertex = (n: Node, c: Vector3, p = n.p) => mesh.add(p, skin.weights(n.p, n.s), c)
  let tips = Array.from({ length: pattern.count(pattern.from) }, (_, i, all = pattern.count(pattern.from)) => node(pattern.from, i / all))
  let between: Node[][] = tips.map(() => []), s = pattern.from, turn = 0

  while (true) {
    let width = skin.around(s) / tips.length
    const step = width * pattern.row(s)
    if (s + step > pattern.to) break
    // one pair more or fewer, on both flanks alike, never at the same place twice running
    const want = pattern.count(s), place = [0.3, 0.16, 0.38, 0.23][turn % 4], dropped = new Set<number>()
    const nearest = (f: number, list: Node[]) => list.reduce((best, t, i) => Math.abs(t.f - f) < Math.abs(list[best].f - f) ? i : best, 0)
    if (want <= tips.length - 2 && tips.length > 6) {
      const i = nearest(place, tips)
      dropped.add(i).add(nearest(1 - tips[i].f, tips)); turn++
    } else if (want >= tips.length + 2 && between.every(b => b.length === 1)) {
      // a new tip a little above its row; the scales on both sides of it share the edge up to the old corner
      const cusps = between.map(b => b[0]), i = nearest(place, cusps), pair = [cusps[i], cusps[nearest(1 - cusps[i].f, cusps)]]
      const all = tips.flatMap((t, k): [Node, Node[]][] => {
        const c = cusps[k]
        return pair.includes(c) ? [[t, [c]], [node(s - 0.35 * step, c.f), [c]]] : [[t, between[k]]]
      })
      tips = all.map(x => x[0]); between = all.map(x => [...x[1]]); turn++
    }
    const kept = tips.map((_, i) => i).filter(i => !dropped.has(i)), row: Node[] = [], below: Node[][] = []
    const spots = kept.map((i, k) => {
      const j = kept[(k + 1) % kept.length], f = tips[i].f, g = tips[j].f + (j <= i ? 1 : 0)
      return { i, j, f: (f + g) / 2 }
    })
    const even = spots.map((p, k) => {
      const a = spots.at(k - 1)!.f - (k ? 0 : 1), b = spots[(k + 1) % spots.length].f + (k + 1 < spots.length ? 0 : 1)
      return p.f + 0.3 * ((a + b) / 2 - p.f)
    })
    spots.forEach(({ i, j }, k) => {
      const f = even[k] % 1, middle = Math.min(f, 1 - f, Math.abs(f - 0.5)) < 0.01
      const away = middle ? 0 : (next() - 0.5) * pattern.jitter / tips.length
      const tip = node(s + step * (1 + (next() - 0.5) * pattern.jitter), (f + away + 1) % 1)
      const chain: Node[] = []
      for (let t = i; t !== j; t = (t + 1) % tips.length) { if (t !== i) chain.push(tips[t]); chain.push(...between[t]) }
      width = Math.min(1.6 * width, tips[i].p.distanceTo(tips[j].p))
      scale(work, tips[i], chain, tips[j], tip, width)
      row.push(tip)
      below.push([tips[j]])
    })
    const order = row.map((_, i) => i).sort((a, b) => row[a].f - row[b].f)
    tips = order.map(i => row[i]); between = order.map(i => below[i])
    s += step
  }
  // what is left open: closed by a point, or left for a neighbour
  if (pattern.tip) {
    const ring = tips.flatMap((t, i) => [t, ...between[i]]), last = { s: pattern.to, f: 0, p: pattern.tip }
    const c = pattern.colour(pattern.to, 0, last.p), v = ring.map(n => vertex(n, c.clone().multiplyScalar(0.6))), end = vertex(last, c)
    v.forEach((a, i) => mesh.face(pattern.material(pattern.to), a, v[(i + 1) % v.length], end))
  }
}
