// Which bones move a point of the body or of the clothes.
import { Vector3 } from 'three'
import { measure, origin, sides, type Bone, type Build, type Frames, type Side } from './figure.ts'
import { arm, foot, hand, leg, torso } from './anatomy.ts'
import { smooth } from './sdf.ts'

export type Weights = Partial<Record<Bone, number>>
export type Skin = (x: number, y: number, z: number) => Weights

export function skins(b: Build, frames: Frames) {
  const m = measure(b), { s } = m, p = new Vector3(), at = (bone: Bone) => origin(frames[bone])
  const j = Object.fromEntries((Object.keys(frames) as Bone[]).map(k => [k, at(k)])) as Record<Bone, Vector3>
  const trunk = torso(b, frames), limbs = sides.map(([side]) => ({ side, arm: hand(b, frames, side, 0.02, 0.4, arm(b, frames, side)).at, leg: foot(b, frames, side, 0.02, leg(b, frames, side)).at }))
  const put = (w: Weights, bone: Bone, x: number) => { if (x > 1e-4) w[bone] = (w[bone] ?? 0) + x }
  /** Passes from bone to bone along a limb; t is measured across the plane that halves the joint. */
  const chain = (w: Weights, share: number, bones: Bone[], ends: number[][]) => {
    let left = share
    for (let i = 0; i < bones.length - 1; i++) {
      const a = j[bones[i]], c = j[bones[i + 1]], next = i + 2 < bones.length ? j[bones[i + 2]] : c.clone().multiplyScalar(2).sub(a)
      const axis = c.clone().sub(a).normalize().add(next.clone().sub(c).normalize()).normalize(), t = smooth(-ends[i][0] * s, ends[i][1] * s, p.clone().sub(c).dot(axis))
      put(w, bones[i], left * (1 - t)); left *= t
    }
    put(w, bones[bones.length - 1], left)
  }
  const spine = (w: Weights, share: number) => chain(w, share, ['hips', 'spine', 'chest', 'neck', 'head'], [[0.06, 0.06], [0.07, 0.07], [0.03, 0.04], [0.03, 0.03]])
  const armOf = (w: Weights, share: number, side: Side) => {
    const a = j[`arm_${side}`], along = j[`forearm_${side}`].clone().sub(a).normalize(), t = smooth(-0.045 * s, 0.055 * s, p.clone().sub(a).dot(along))
    put(w, `clavicle_${side}`, share * (1 - t) * 0.6); spine(w, share * (1 - t) * 0.4)
    chain(w, share * t, [`arm_${side}`, `forearm_${side}`, `hand_${side}`, `fingers_${side}`], [[0.04, 0.04], [0.03, 0.02], [0.012, 0.016]])
  }
  const legOf = (w: Weights, share: number, side: Side) => {
    const t = smooth(0.05 * s, -0.09 * s, p.y - j[`thigh_${side}`].y)
    put(w, 'hips', share * (1 - t)); chain(w, share * t, [`thigh_${side}`, `shin_${side}`, `foot_${side}`, `toes_${side}`], [[0.05, 0.05], [0.03, 0.02], [0.02, 0.02]])
  }
  const near = (d: number, melt: number) => Math.exp(-Math.max(d, -0.03 * s) / (melt * s))

  /** The body, and clothes that follow it closely; `loose` lets a sleeve or shawl melt into the trunk over a wider way. */
  const body = (loose = 0.012): Skin => (x, y, z) => {
    p.set(x, y, z)
    const w: Weights = {}, low = smooth(j.hips.y + 0.05 * s, j.hips.y - 0.1 * s, y), t = near(trunk.at(x, y, z), loose)
    const shares = limbs.map(l => [near(l.arm(x, y, z), loose), near(l.leg(x, y, z), loose) * low]), sum = t + shares.flat().reduce((a, c) => a + c, 0)
    spine(w, t / sum)
    limbs.forEach(({ side }, i) => { if (shares[i][0] / sum > 1e-3) armOf(w, shares[i][0] / sum, side); if (shares[i][1] / sum > 1e-3) legOf(w, shares[i][1] / sum, side) })
    return w
  }
  /** A gown: the trunk and sleeves above, a hanging skirt below. */
  const upper = sides.map(([side]) => arm(b, frames, side, undefined, 0.6).at)
  const gown = (loose = 0.03, sleeves: 'long' | 'short' = 'short', swing = 1): Skin => (x, y, z) => {
    p.set(x, y, z)
    const w: Weights = {}, arms = limbs.map((l, i) => near(sleeves === 'long' ? l.arm(x, y, z) : upper[i](x, y, z), loose)), down = smooth(j.thigh_L.y + 0.08 * s, j.thigh_L.y - 0.02 * s, y)
    const t = near(Math.min(trunk.at(x, y, z), y < j.thigh_L.y ? Math.min(limbs[0].leg(x, y, z), limbs[1].leg(x, y, z)) : 1), loose), sum = t + arms[0] + arms[1]
    spine(w, t / sum * (1 - down))
    limbs.forEach(({ side }, i) => { if (arms[i] / sum > 1e-3) armOf(w, arms[i] / sum, side) })
    p.set(x, y, z)
    const share = t / sum * down, hang = smooth(j.thigh_L.y + 0.04 * s, j.thigh_L.y - 0.2 * s, y) * swing, low = smooth(j.shin_L.y + 0.12 * s, j.shin_L.y - 0.1 * s, y)
    const front = smooth(-0.12 * s, 0.12 * s, z)
    put(w, 'hips', share * (1 - hang))
    put(w, 'skirt_front', share * hang * front * (1 - low)); put(w, 'skirt_front_low', share * hang * front * low)
    put(w, 'skirt_back', share * hang * (1 - front) * (1 - low)); put(w, 'skirt_back_low', share * hang * (1 - front) * low)
    return w
  }
  /** One arm alone, even where the other hand touches it. */
  const limb = (side: Side): Skin => (x, y, z) => { p.set(x, y, z); const w: Weights = {}; armOf(w, 1, side); return w }
  const only = (bone: Bone): Skin => () => ({ [bone]: 1 })
  return { body, gown, limb, only }
}
