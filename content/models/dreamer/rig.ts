// The dreamer's skeleton, its clips, and a cloak that keeps out of its way.
import { Matrix4, Quaternion, Vector3 } from 'three'
import { carry, measure, origin, solve, type Arm, type Bone, type Build, type Frames, type Leg, type Side, type Stance } from '../people/figure.ts'
import { add, gait, mixArm, wave } from '../people/rig.ts'
import { clamp, mix, smooth, type P } from '../people/sdf.ts'
import { gaits, plants } from '../../../src/creatures/dreamer/gait.ts'
import { chains, HOOD } from './garb.ts'

const TAU = 2 * Math.PI, RAD = Math.PI / 180
const hung: Arm = { at: [0.05, -0.532, 0.07], elbow: [0.15, 0, -1], fingers: [-0.05, -1, 0.2], palm: [-1, -0.1, -0.1], curl: 0.45, shrug: [-6, 0, 0] }
export const build: Build = { height: 1.85, head: 0.127, shoulders: 0.985, girth: 0.94, muscle: 0.5, belly: 0, legs: 0.963 }
export const dressed: Stance = { arm_L: hung, arm_R: hung, leg_L: { at: [0.012, 0.08, 0] }, leg_R: { at: [0.012, 0.08, 0] } }
const m = measure(build), { s } = m

type Chain = 'L' | 'M' | 'R'
const strands: Chain[] = ['L', 'M', 'R']
/** Parents before children; the townspeople's names where the bone is the same. */
export const parents: Record<string, string | null> = {
  hips: null, spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', hood1: 'head', hood2: 'hood1',
  ...Object.fromEntries((['L', 'R'] as const).flatMap(o => [[`clavicle_${o}`, 'chest'], [`arm_${o}`, `clavicle_${o}`], [`forearm_${o}`, `arm_${o}`], [`hand_${o}`, `forearm_${o}`], [`fingers_${o}`, `hand_${o}`], [`thigh_${o}`, 'hips'], [`shin_${o}`, `thigh_${o}`], [`foot_${o}`, `shin_${o}`], [`toes_${o}`, `foot_${o}`]])),
  skirt_front: 'hips', skirt_back: 'hips', ...Object.fromEntries(strands.flatMap(k => [[`cloak_${k}1`, 'chest'], [`cloak_${k}2`, `cloak_${k}1`], [`cloak_${k}3`, `cloak_${k}2`]])),
}
export const bones = Object.keys(parents)

/** Three segments of a strand in degrees from how it hangs at rest: streaming back, swung outward. */
type Fall = [back: number, out: number][]
interface Clip {
  name: string; seconds: number; frames: number; pose: (t: number) => Stance; cloak: (t: number, k: Chain) => Fall
  /** Tip of the hood, degrees back. */
  tip?: (t: number) => number
  once?: boolean; stride?: number; ground?: boolean; mount?: boolean
  /** The arms reach out of the front of the cloak, which falls behind them. */
  bare?: boolean
}

/** Keys joined by a smooth curve: time, then values. */
function curve(keys: number[][], t: number) {
  let i = 0
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++
  const a = keys[i], b = keys[i + 1], before = keys[i - 1] ?? a, after = keys[i + 2] ?? b, d = b[0] - a[0], u = clamp((t - a[0]) / d)
  return a.slice(1).map((p, k) => {
    const q = b[k + 1], from = before === a ? (q - p) / d : (q - before[k + 1]) / (b[0] - before[0]), to = after === b ? (q - p) / d : (after[k + 1] - p) / (after[0] - a[0])
    return (2 * u ** 3 - 3 * u ** 2 + 1) * p + (u ** 3 - 2 * u ** 2 + u) * d * from + (3 * u ** 2 - 2 * u ** 3) * q + (u ** 3 - u ** 2) * d * to
  })
}

interface Pace { speed: number; seconds: number; share: number; front: number; land: number; rise: number; bob: number; lean: number; yaw: number; apart: number; /** Way of the ankle through the air: part of the flight, z from the hip, height, pitch. */ air: number[][] }
/** A gait with both feet off the ground between steps. The foot on the ground moves back exactly as fast as the ground. */
function lope(p: Pace) {
  const way = p.speed * p.seconds, heel = [-m.ankle, -0.1], ball = [-m.ankle + 0.022 * s, m.ball]
  const turn = ([y, z]: number[], deg: number) => [y * Math.cos(deg * RAD) - z * Math.sin(deg * RAD), y * Math.sin(deg * RAD) + z * Math.cos(deg * RAD)]
  const ground = (t: number) => {
    const u = t / p.share, pitch = u < 0.22 ? -p.land * (1 - u / 0.22) ** 1.5 : p.rise * smooth(0.42, 1.32, u) / smooth(0.42, 1.32, 1), on = pitch < 0 ? heel : ball, [y, z] = turn(on, pitch)
    return [(pitch < 0 ? 0 : 0.022 * s) - y, way * (p.share * p.front - t) + on[1] - z, pitch]
  }
  const [y0, z0, p0] = ground(p.share), [y1, z1, p1] = ground(0), keys = [[0, z0, y0, p0], ...p.air, [1, z1, y1, p1]]
  const foot = (t: number) => {
    if (t < p.share) { const [y, z, pitch] = ground(t); return { y, z, pitch, toes: Math.max(0, pitch) } }
    const u = (t - p.share) / (1 - p.share), [z, y, pitch] = curve(keys, u)
    return { y, z, pitch, toes: Math.max(0, p0) * smooth(0.25, 0, u) }
  }
  const at = (t: number, o: Side) => foot((t + (o === 'L' ? 0 : 0.5)) % 1), reach = (m.thigh + m.shin) * 0.993, bob = (t: number) => -p.bob * Math.cos(2 * TAU * (t - p.share * 0.45))
  let high = m.hip
  for (let i = 0; i < 96; i++) for (const o of ['L', 'R'] as const) { const f = at(i / 96, o); high = Math.min(high, f.y + Math.sqrt(Math.max(0.01, reach ** 2 - f.z ** 2 - 0.05 ** 2)) - bob(i / 96)) }
  return (t: number) => {
    const of = (o: Side): Leg => { const f = at(t, o); return { at: [-m.hipWide / s + p.apart, f.y / s, f.z / s], knee: [0.08, 0.1, 1], foot: [f.pitch, 5, f.toes] } }
    const back = Math.cos(TAU * (t + 0.08)), yaw = -p.yaw * back, over = Math.cos(TAU * (t - p.share / 2)), nod = wave(t, 0.1, 2)
    return {
      back, hips: { at: [0.01 * over, (high + bob(t) - m.hip) / s, 0] as P, turn: [p.lean * 0.45 + 1.5 * nod, yaw, -3 * over] as P }, spine: [p.lean * 0.3, -yaw * 1.1, 2 * over] as P, chest: [p.lean * 0.25, -yaw * 1.1, 2 * over] as P,
      neck: [-p.lean * 0.3, yaw * 0.6, -0.5 * over] as P, head: [-p.lean * 0.35 - nod, yaw * 0.6, -0.5 * over] as P, leg_L: of('L'), leg_R: of('R'),
    }
  }
}

const between = (t: number, a: number, b: number) => smooth(a, b, t)
/** Cloth in moving air: a wave runs down it, the strands one after the other. */
const flutter = (t: number, k: Chain, back: P, out: P, swell: number, turns: number, sway = 0): Fall => back.map((b, i) => {
  const lag = 0.16 * i + (k === 'M' ? 0 : k === 'L' ? 0.09 : 0.14), more = (i + 1) / 3
  return [b + swell * more * wave(t, lag, turns), out[i] * (k === 'M' ? 0 : 1) + sway * more * wave(t, 0.1 * i + 0.1) * (k === 'R' ? -1 : 1)] as [number, number]
})

const walk = gait(build, { seconds: 1.05, speed: 1.6, share: 0.605, lean: 3, swing: 1, apart: 0.06, behind: 0.095 })
const stride = lope({ ...gaits.stride, share: gaits.stride.stance, front: .41, land: 13, rise: 50, bob: .02, lean: 9, yaw: 8, apart: .045,
  air: [[.17, -.58, .33, 64], [.42, -.24, .43, 54], [.64, .15, .33, 20], [.85, .43, .185, -8]] })

// The wrist and elbow describe the same arc about the shoulder. Interpolating
// just the two wrist extremes folds the arm against the chest at mid-swing.
function pump(swing: number): Arm {
  const a = (43 * swing + 2) * RAD, c = Math.cos(a), d = Math.sin(a)
  return {
    at: [.124 - .077 * swing, -.277 * c + .25 * d, .277 * d + .25 * c],
    elbow: [.87, -c, d], fingers: [-.23, d, c], palm: [-1, 0, 0], curl: .85,
    shrug: [2, 6 * swing, 0],
  }
}

const run = (t: number): Stance => {
  const { speed, seconds, stance, reach } = gaits.run
  const way = seconds * speed
  const push = Math.cos(TAU * (t + .07)), roll = Math.cos(TAU * (t - .06))
  const ankle = (u: number) => {
    const pitch = 54 * smooth(.034, stance + .02, u)
    const a = pitch * RAD, h = m.ankle - .022 * s
    // Rotate about the ball until it leaves the ground.
    return [reach - way * u + m.ball * (1 - Math.cos(a)) + h * Math.sin(a),
      m.ankle + m.ball * Math.sin(a) - h * (1 - Math.cos(a)), pitch]
  }
  const leg = (u: number): Leg => {
    const [z, y, pitch] = u <= stance ? ankle(u) : curve([
      [stance, ...ankle(stance)], [.18, -.601, .34, 69], [.31, -.56, .65, 86],
      [.45, -.35, .731, 89], [.58, -.21, .60, 72], [.69, -.10, .405, 47], [.76, .041, .272, 27],
      [.84, .235, .201, 12], [.925, .322, .16, -4], [1, ...ankle(0)],
    ], u)
    return { at: [-.044, y / s, z / s], knee: [.09, 0, 1], foot: [pitch, 3, pitch * smooth(.29, .15, u)] }
  }
  const high = curve([[0,.911],[.065,.863],[.125,.839],[.215,.925],[.325,.973],[.43,.953],[.5,.911]], t % .5)[0]
  return {
    hips: { at: [.012 * roll, (high - m.hip) / s, 0], turn: [16, -8 * push, -3 * roll] },
    spine: [1, 8 * push, 2 * roll], chest: [1, 11 * push, 2 * roll],
    neck: [-9, -6 * push, -.5 * roll], head: [-9, -5 * push, -.5 * roll],
    leg_L: leg(t), leg_R: leg((t + .5) % 1), arm_L: pump(-push), arm_R: pump(push),
  }
}
const swinging = (back: number, o: Side, ahead: Arm, behind: Arm) => mixArm(behind, ahead, 0.5 - 0.5 * back * (o === 'L' ? 1 : -1))
const strolling: [Arm, Arm] = [{ ...hung, at: [0.035, -0.485, 0.21], fingers: [-0.1, -1, 0.5] }, { ...hung, at: [0.055, -0.537, -0.05], fingers: [-0.05, -1, 0] }]
const loping: [Arm, Arm] = [{ at: [0.0, -0.32, 0.31], elbow: [0.3, -0.5, -1], fingers: [-0.3, 0.1, 1], palm: [-1, -0.1, 0], curl: 0.75 }, { at: [0.08, -0.47, -0.02], elbow: [0.25, 0, -1], fingers: [-0.1, -1, 0.35], palm: [-1, 0, -0.1], curl: 0.75 }]
const moving = (g: (t: number) => Omit<Stance, 'arm_L' | 'arm_R'> & { back: number }, [ahead, behind]: [Arm, Arm]) => (t: number): Stance => { const { back, ...body } = g(t); return { ...body, arm_L: swinging(back, 'L', ahead, behind), arm_R: swinging(back, 'R', ahead, behind) } }

const stand = (t: number): Stance => {
  const b = wave(t), x = 0.5 + 0.4 * wave(t, 0.2), still = (o: number): Arm => ({ ...hung, at: add(hung.at, [0.004 * b, 0.002 * b, 0.006 * wave(t, 0.15 + 0.1 * o)]) })
  return {
    hips: { at: [0.018 * x, -0.006 - 0.006 * x, 0], turn: [1, 2 * x, -2 * x] }, spine: [0.5, -1.5 * x, 2.2 * x], chest: [1 - 0.9 * b, -1, -0.6 * x], neck: [1, 2 * wave(t, 0.1), 0], head: [1 + 0.8 * b, 5 * wave(t, 0.06), 0.5],
    leg_L: { at: [0.012, 0.08, 0.015], knee: [0.14, 0, 1], foot: [0, 8, 0] }, leg_R: { at: [0.022, 0.08, -0.02], knee: [0.18, 0, 1], foot: [0, 13, 0] }, arm_L: still(0), arm_R: still(1),
  }
}

/** Up a face: opposite hand and foot let go together, the other two carry. The holds sink past the body at an even speed. */
const RISE = 0.7
const climb = (t: number): Stance => {
  const share = 0.64, pull = wave(t, 0.02)
  const hold = (t: number, top: number, away: number) => { const u = ((t % 1) + 1) % 1; if (u < share) return [top - RISE * u, 0]; const v = (u - share) / (1 - share); return [mix(top - RISE * share, top, v * v * (3 - 2 * v)) + 0.05 * Math.sin(Math.PI * v), away * Math.sin(Math.PI * v)] }
  const hand = (o: Side): Arm => { const [y, off] = hold(t + (o === 'L' ? 0 : 0.5), 1.84, 0.1); return { world: true, at: [(o === 'L' ? 1 : -1) * 0.21 / s, y / s, (0.43 - off) / s], elbow: [0.75, -0.7, -0.35], fingers: [-0.1, 1, 0.25], palm: [0, -0.2, 1], curl: 0.6 } }
  const foot = (o: Side): Leg => { const [y, off] = hold(t + (o === 'L' ? 0.5 : 0) + 0.04, 0.56, 0.11); return { at: [0.075, y / s, (0.215 - off) / s], knee: [0.55, 0.25, 1], foot: [-6 + off * 260, 18, 0] } }
  return {
    hips: { at: [0.03 * pull, -0.03 + 0.012 * wave(t, 0.1, 2), -0.1], turn: [9, 5 * pull, 5 * pull] }, spine: [2, -3 * pull, -4 * pull], chest: [0, -4 * pull, -5 * pull], neck: [-8, 0, 0], head: [-13 + 2 * wave(t, 0.1, 2), 5 * pull, 0],
    leg_L: foot('L'), leg_R: foot('R'), arm_L: hand('L'), arm_R: hand('R'),
  }
}

const ride = (t: number): Stance => {
  const b = wave(t), late = wave(t, 0.15), roll = Math.cos(TAU * t), foot = (o: number): Leg => ({ at: [0.27, -0.59 + 0.008 * b, 0.13 + 0.02 * wave(t, o)], knee: [0.75, 0.35, 1], foot: [-6 + 3 * late, 16, 0] })
  const rein = (o: number): Arm => ({ at: [-0.09, -0.31 + 0.008 * late, 0.31 + 0.022 * wave(t, 0.05 * o)], elbow: [0.45, -0.7, -0.6], fingers: [-0.45, -0.05, 1], palm: [-0.8, -0.6, 0], curl: 0.85, shrug: [-3, 3, 0] })
  return {
    hips: { at: [0.008 * roll, (0.105 * s - m.pelvis) / s + 0.012 * b, 0.012 * late], turn: [-3 + 3.5 * b, 3 * roll, 2 * roll] }, spine: [4 - 3 * late, -2 * roll, -2 * roll], chest: [5 - 1.5 * late, -2 * roll, -1.5 * roll], neck: [1, 1 * roll, 0], head: [-3 + 1.5 * wave(t, 0.25), 1.5 * roll, 0],
    leg_L: foot(0), leg_R: foot(0.5), arm_L: rein(0), arm_R: rein(1), skirt: { front: [66 + 2 * b, 66 + 2 * b, 0], back: [-44, -44, 0] },
  }
}

const rail = (t: number): Stance => {
  const b = wave(t), sway = wave(t, 0.1), on = (o: 1 | -1): Arm => ({ world: true, at: [o * 0.29 / s, 1.085 / s, 0.47 / s], elbow: [0.6, -0.6, -0.7], fingers: [-0.3, -0.04, 1], palm: [0, -1, 0], curl: 0.3 })
  return {
    hips: { at: [0.02 * sway, -0.012, 0.01 + 0.012 * b], turn: [5, 1.5 * sway, -1.5 * sway] }, spine: [5 + 0.8 * b, 0, 1.2 * sway], chest: [6 - 1.2 * b, 1.5 * sway, 0], neck: [-3, 3 * wave(t, 0.2), 0], head: [-6 + 1.2 * b, 6 * wave(t, 0.15), 0],
    leg_L: { at: [0.02, 0.08, 0.09], knee: [0.12, 0, 1], foot: [0, 9, 0] }, leg_R: { at: [0.035, 0.08, -0.13], knee: [0.16, 0, 1], foot: [0, 16, 0] }, arm_L: on(1), arm_R: on(-1),
  }
}

const glide = (t: number): Stance => {
  const b = wave(t), slow = wave(t, 0.2), out = (o: number): Arm => ({ at: [0.25 + 0.02 * wave(t, o), -0.46 + 0.015 * b, 0.1 + 0.02 * slow], elbow: [0.3, -0.2, -1], fingers: [0.4, -1, 0.05], palm: [-0.55, -0.2, 0.8], curl: 0.22, shrug: [2, 0, 0] })
  const trail = (o: number): Leg => ({ at: [-0.02 + 0.012 * wave(t, o), 0.225 + 0.05 * o + 0.012 * wave(t, 0.1 + o), -0.3 - 0.12 * o + 0.02 * wave(t, 0.2 + o)], knee: [0.12, 0.2, 1], foot: [44 + 4 * b, 6, 4] })
  return { hips: { at: [0.012 * slow, 0.1 + 0.018 * b, 0], turn: [13 + 1.2 * b, 2 * slow, 1.5 * slow] }, spine: [2, -1 * slow, -1 * slow], chest: [-4 - 1.2 * b, 0, 0], neck: [-5, 2 * slow, 0], head: [-7 + b, 3 * wave(t, 0.1), 0], leg_L: trail(0), leg_R: trail(1), arm_L: out(0), arm_R: out(0.3) }
}

const fall = (t: number): Stance => {
  const b = wave(t), c = wave(t, 0.25), out = (o: 1 | -1): Arm => ({ at: [0.4 + 0.03 * o * b, 0.17 + 0.05 * o * c, 0.12 + 0.06 * o * b], elbow: [0.4, -1, -0.4], fingers: [0.7, 0.7, 0.2 + 0.2 * o * c], palm: [-0.3, -0.5, 1], curl: 0.2, shrug: [12, 4, 0] })
  const kick = (o: 1 | -1): Leg => ({ at: [0.08, 0.32 + 0.09 * o * b, -0.2 - 0.17 * o * c], knee: [0.35, 0.2, 1], foot: [38 + 10 * o * b, 8, 6] })
  return { hips: { at: [0.012 * c, 0.01 * b, 0], turn: [16 + 3 * b, 5 * c, 4 * b] }, spine: [-3, -3 * c, -3 * b], chest: [-6 - 2 * b, -3 * c, -2 * b], neck: [2, 0, 0], head: [8 + 3 * c, -4 * c, 0], leg_L: kick(1), leg_R: kick(-1), arm_L: out(1), arm_R: out(-1) }
}

/** Right knee first, then the left; rising, the left foot is set down first. Neither foot slides while it bears weight. */
const wake = (t: number): Stance => {
  const T = t * 3, down = between(T, 0.15, 1.0) * (1 - between(T, 1.95, 2.8)), bowed = between(T, 0.3, 1.35) * (1 - between(T, 1.6, 2.7)), knees = 0.505
  const leg = (away: number, home: number, x: number): Leg => {
    const f = away * (1 - home), hop = 0.06 * (Math.sin(Math.PI * away) + Math.sin(Math.PI * home)), z = mix(0, -0.582, f)
    const on = smooth(0.0, 0.6, f), pitch = 60 * on
    return { at: [x, (mix(m.ankle, 0.168, on) + hop) / s, z / s], knee: [0.16, -0.25 * f, 1], foot: [pitch, mix(10, 4, f), pitch] }
  }
  const high = mix(m.hip - 0.008, knees, down), heart: Arm = { at: [0.0, -0.4, 0.27], elbow: [0.7, -0.2, -0.8], fingers: [-0.3, -0.6, 0.8], palm: [-0.2, -0.9, -0.3], curl: 0.3 }
  return {
    hips: { at: [-0.02 * down * (1 - between(T, 0.8, 1.1)), (high - m.hip) / s, (-0.215 * down) / s], turn: [10 * Math.sin(Math.PI * down) + 5 * bowed, 0, 0] }, spine: [10 * bowed + 4 * down, 0, 0], chest: [1 + 13 * bowed, 0, 0], neck: [1 + 10 * bowed, 0, 0], head: [1 + 15 * bowed, 0, 0],
    leg_R: leg(between(T, 0.12, 0.62), between(T, 2.45, 2.9), 0.022), leg_L: leg(between(T, 0.85, 1.25), between(T, 1.55, 1.98), 0.014), arm_L: mixArm(hung, heart, bowed), arm_R: mixArm(hung, heart, bowed),
  }
}

function jump(running: boolean, stage: 'takeoff' | 'air' | 'land'): Clip {
  const launch = stage === 'takeoff', landing = stage === 'land'
  const seconds = launch ? .067 : landing ? .23 : .86
  return {
    name: stage + (running ? 'Run' : ''), seconds, frames: launch ? 5 : landing ? 14 : 24,
    once: true, bare: true, ground: !running && (landing || launch),
    pose(t) {
      const flight = launch ? 0 : landing ? 1 : t
      const tuck = Math.sin(Math.PI * flight)
      const low = landing ? Math.sin(Math.PI * t ** .65) : launch ? Math.sin(Math.PI * t) : 0
      if (running && landing) {
        const body = run(t * seconds / gaits.run.seconds)
        body.hips!.at![1] -= .103 * low
        body.spine![0] += 11 * low
        return body
      }
      const leg = (side: number): Leg => {
        const pitch = tuck * (running ? 36 - 23 * side : 23)
        return { at: [0, .08 + tuck * (.25 + .063 * side), (running ? .19 : .035) * side + tuck * (.2 * side - .17)],
          knee: [.19, 0, 1], foot: [pitch, 7, 0] }
      }
      const arm = (side: number): Arm => running ? pump(-side * (.4 + .59 * tuck)) : {
        ...hung, at: [.045 + .19 * tuck + .065 * low, -.49 + .27 * tuck, .04 + .33 * tuck - .22 * low],
        elbow: [.45, -.6, -1], fingers: [.1, -.46, .8],
      }
      return {
        hips: { at: [0, -.03 - low * (launch ? .086 : .172), -.044 * low], turn: [6 + 6 * tuck + 9 * low, -6 * tuck, 0] },
        spine: [3 * tuck + 10 * low, 10 * tuck, 0], neck: [-3 - 8 * low, 0, 0], head: [-4 - 7 * tuck - 7 * low, -4 * tuck, 0],
        arm_L: arm(1), arm_R: arm(-1), leg_L: leg(1), leg_R: leg(-1),
      }
    },
    cloak: (t, k) => {
      const h = (running ? 32 : 5) + (launch ? t : landing ? 1 - t : 1 + .6 * Math.sin(Math.PI * t)) * 22
      return flutter(t, k, [.8 * h, h + 8, h + 17], [2, 6, 9], 3, 1, 2)
    },
  }
}

const clips: Clip[] = [
  ...[false, true].flatMap(run => [jump(run, 'takeoff'), jump(run, 'air'), jump(run, 'land')]),
  { name: 'stand', seconds: 4, frames: 16, pose: stand, cloak: (t, k) => flutter(t, k, [0, 1, 2], [0, 0, 0], 1.6, 1, 1), tip: t => wave(t, 0.2) },
  { name: 'walk', seconds: 1.05, frames: 24, stride: 1.68, pose: moving(walk, strolling), cloak: (t, k) => flutter(t, k, [4, 9, 13], [0, 1, 2], 3, 2, 3.5), tip: t => 2 + 1.5 * wave(t, 0.1, 2) },
  { name: 'stride', seconds: gaits.stride.seconds, frames: 36, stride: gaits.stride.speed * gaits.stride.seconds, pose: moving(stride, loping), cloak: (t, k) => flutter(t, k, [15, 25, 32], [1, 2, 3], 5, 2, 4), tip: t => 5 + 3 * wave(t, 0.1, 2) },
  { name: 'run', seconds: gaits.run.seconds, frames: 48, stride: gaits.run.speed * gaits.run.seconds, bare: true, pose: run, cloak: (t, k) => flutter(t, k, [53, 62, 67], [-19, -10, 0], 7, 2, 4), tip: t => 9 + 4 * wave(t, 0.1, 2) },
  { name: 'climb', seconds: 1.2, frames: 24, stride: RISE, bare: true, pose: climb, cloak: (t, k) => flutter(t, k, [16, 9, 5], [4, 3, 2], 2.5, 1, 4), tip: t => 5 + wave(t) },
  { name: 'ride', seconds: 1.4, frames: 16, mount: true, bare: true, pose: ride, cloak: (t, k) => k === 'M' ? flutter(t, k, [14, 40, 72], [0, 0, 0], 2.5, 1) : flutter(t, k, [12, 28, 42], [5, 10, 14], 2.5, 1), tip: t => 1.5 * wave(t, 0.3) },
  { name: 'rail', seconds: 4, frames: 24, bare: true, pose: rail, cloak: (t, k) => flutter(t, k, [16, 14, 17], [5, 4, 3], 6, 2, 3), tip: t => 3 + 2.5 * wave(t, 0.1, 2) },
  { name: 'glide', seconds: 3, frames: 36, bare: true, pose: glide, cloak: (t, k) => flutter(t, k, [46, 64, 74], [5, 9, 12], 15, 3, 6), tip: t => 10 + 4 * wave(t, 0.1, 3) },
  { name: 'fall', seconds: 1.6, frames: 24, bare: true, pose: fall, cloak: (t, k) => flutter(t, k, k === 'M' ? [66, 112, 138] : [58, 96, 120], [14, 24, 30], 15, 2, 6), tip: t => -4 + 4 * wave(t, 0.1, 2) },
  {
    name: 'wake', seconds: 3, frames: 40, once: true, pose: wake, ground: true,
    cloak: (t, k) => { const T = t * 3, low = between(T, 0.15, 1.05) * (1 - between(T, 1.95, 2.85)), air = Math.sin(Math.PI * between(T, 0.1, 1.3)) * 8; return [[4 * low + air * 0.4, 0], [14 * low + air, 2 * low], [k === 'M' ? 58 * low + 1.3 * air : 46 * low + 1.3 * air, 10 * low]] },
    tip: t => -6 * Math.sin(Math.PI * between(t * 3, 0.3, 2.6)),
  },
]

/** A round part of the body or its clothes, fixed to a bone. */
export interface Limb { bone: Bone; a: Vector3; b: Vector3; r1: number; r2: number; arm?: boolean }
/** The cloth as the solver sees it: its middle, which way is out and its weights. */
export interface Drape { at: Vector3[]; up: Vector3[]; weights: [string, number][][] }
const pivots = Object.fromEntries(strands.map(k => [k, chains[k].map(p => new Vector3(...p))])) as Record<Chain, Vector3[]>
const X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1)

/** Turns the segments until no part of the cloth lies inside a limb: least squares on their eighteen angles, near the wished fall. */
function clear(wish: number[], drape: Drape, fixed: Vector3[], ups: Vector3[], limbs: { a: Vector3; b: Vector3; r1: number; r2: number; arm: boolean; /** Comes out below the hem behind. */ foot: boolean }[], chest: ReturnType<typeof carry>, chestBind: Vector3, clip: Clip, rounds: number) {
  const q = wish.slice(), n = 18, gap = 0.014
  let worst = 0
  for (let round = 0; round <= rounds; round++) {
    const f = strand(q, chest, chestBind), A = new Float64Array(n * n), g = new Float64Array(n), J = new Float64Array(n), d = new Vector3(), e = new Vector3(), up = new Vector3(), arm = new Vector3()
    worst = 0
    const push = (i0: number, dir: Vector3, depth: number, count = true, firm = 1) => {
      if (count) worst = Math.max(worst, depth - gap)
      J.fill(0)
      for (const [c, k] of strands.entries()) for (let i = 0; i < 3; i++) {
        arm.set(0, 0, 0)
        for (const [bone, w] of drape.weights[i0]) {
          if (!bone.startsWith('cloak') || bone[6] !== k) continue
          const j = Number(bone[7]) - 1
          if (j === i) arm.addScaledVector(d.copy(drape.at[i0]).sub(pivots[k][j]).applyQuaternion(f[k][i].turn), w); else if (j > i) arm.addScaledVector(e.copy(f[k][i + 1].at).sub(f[k][i].at), w)
        }
        if (!arm.lengthSq()) continue
        J[(c * 3 + i) * 2] = d.copy(f[k][i].side).cross(arm).dot(dir); J[(c * 3 + i) * 2 + 1] = d.copy(Z).cross(arm).dot(dir)
      }
      for (let a = 0; a < n; a++) if (J[a]) { g[a] += J[a] * depth * firm; for (let b = 0; b < n; b++) A[a * n + b] += J[a] * J[b] * firm }
    }
    for (let i = 0; i < drape.at.length; i++) {
      const weights = drape.weights[i], free = weights.reduce((s, [b, w]) => s + (b.startsWith('cloak') ? w : 0), 0)
      if (free < 0.12) continue
      const now = place(weights, drape.at[i], fixed[i], f), n0 = turnOf(weights, drape.up[i], ups[i], f, up)
      for (const l of limbs) {
        e.copy(l.b).sub(l.a); const u = clamp(d.copy(now).sub(l.a).dot(e) / e.lengthSq()), r = mix(l.r1, l.r2, u) + gap
        d.copy(now).sub(l.a).addScaledVector(e, -u)
        const far = d.length(), out = d.dot(n0)
        if (far > r + 0.1 || (far >= r && out >= 0)) continue
        const through = out < -0.35 * far && !l.foot
        if (!through && far >= r) continue
        const dir = through ? n0.clone() : d.clone().divideScalar(far || 1), depth = through ? Math.min(0.12, r - out) : r - far
        push(i, dir, depth, !l.arm, l.arm ? 0.2 : 1)
      }
      if (clip.ground && now.y < 0.026) push(i, new Vector3(0, 1, 0), 0.026 - now.y)
    }
    if (round === rounds) break
    for (let a = 0; a < n; a++) { A[a * n + a] += 0.03; g[a] += 0.03 * (wish[a] - q[a]) }
    const step = linear(A, g, n)
    for (let a = 0; a < n; a++) q[a] += clamp(step[a], -0.25, 0.25)
  }
  return { q, worst }
}
type Strands = Record<Chain, { at: Vector3; turn: Quaternion; side: Vector3 }[]>
/** Pitch turns about the side axis after the swing outward has been applied. */
function strand(q: number[], chest: ReturnType<typeof carry>, chestBind: Vector3): Strands {
  return Object.fromEntries(strands.map((k, c) => {
    let at = pivots[k][0].clone().sub(chestBind).applyQuaternion(chest.turn).add(chest.at)
    return [k, [0, 1, 2].map(i => {
      const o = (c * 3 + i) * 2, roll = new Quaternion().setFromAxisAngle(Z, q[o + 1]), turn = roll.clone().multiply(new Quaternion().setFromAxisAngle(X, q[o])), here = { at, turn, side: X.clone().applyQuaternion(roll) }
      if (i < 2) at = pivots[k][i + 1].clone().sub(pivots[k][i]).applyQuaternion(turn).add(at)
      return here
    })]
  })) as Strands
}
const place = (weights: [string, number][], v: Vector3, fixed: Vector3, f: Strands) => {
  const out = fixed.clone(), p = new Vector3()
  for (const [b, w] of weights) if (b.startsWith('cloak')) { const k = b[6] as Chain, i = Number(b[7]) - 1; out.addScaledVector(p.copy(v).sub(pivots[k][i]).applyQuaternion(f[k][i].turn).add(f[k][i].at), w) }
  return out
}
const turnOf = (weights: [string, number][], up: Vector3, fixed: Vector3, f: Strands, out: Vector3) => {
  const p = new Vector3(); out.copy(fixed)
  for (const [b, w] of weights) if (b.startsWith('cloak')) out.addScaledVector(p.copy(up).applyQuaternion(f[b[6] as Chain][Number(b[7]) - 1].turn), w)
  return out.normalize()
}
/** Solves a symmetric system by elimination. */
function linear(A: Float64Array, g: Float64Array, n: number) {
  const x = g.slice()
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const k = A[j * n + i] / A[i * n + i]; if (k) { for (let c = i; c < n; c++) A[j * n + c] -= k * A[i * n + c]; x[j] -= k * x[i] } }
  for (let i = n - 1; i >= 0; i--) { for (let c = i + 1; c < n; c++) x[i] -= A[i * n + c] * x[c]; x[i] /= A[i * n + i] }
  return x
}

/** Every clip as frames of all bones, and how deep the cloth still lies in a leg. */
export function solved(drape: Drape, limbs: Limb[]) {
  const still = solve(build, dressed), bind = { ...still } as Record<string, Matrix4>
  HOOD.forEach((p, i) => { bind[`hood${i + 1}`] = new Matrix4().setPosition(...p) })
  for (const k of strands) pivots[k].forEach((p, i) => { bind[`cloak_${k}${i + 1}`] = new Matrix4().setPosition(p) })
  const chestBind = origin(still.chest), facts: string[] = []
  const done = clips.map(clip => {
    const n = clip.frames, last = clip.once ? n : n - 1, frames = Array.from({ length: last + 1 }, (_, i) => solve(build, clip.pose(i / n))), of = (i: number) => clip.once ? clamp(i, 0, n) : (i + n) % n
    const seen = frames.map(f => {
      const moved = (bone: string) => carry(still[bone as Bone], f[bone as Bone]), p = new Vector3(), carried = new Map(['chest', 'clavicle_L', 'clavicle_R', 'arm_L', 'arm_R'].map(b => [b, moved(b)]))
      const fixed = drape.at.map((v, i) => { const out = new Vector3(); for (const [b, w] of drape.weights[i]) { const c = carried.get(b); if (c) out.addScaledVector(p.copy(v).sub(origin(still[b as Bone])).applyQuaternion(c.turn).add(c.at), w) } return out })
      const ups = drape.up.map((v, i) => { const out = new Vector3(); for (const [b, w] of drape.weights[i]) { const c = carried.get(b); if (c) out.addScaledVector(p.copy(v).applyQuaternion(c.turn), w) } return out })
      const round = limbs.filter(l => !(l.arm && clip.bare)).map(l => { const c = moved(l.bone), o = origin(still[l.bone]), to = (x: Vector3) => x.clone().sub(o).applyQuaternion(c.turn).add(c.at); return { a: to(l.a), b: to(l.b), r1: l.r1, r2: l.r2, arm: !!l.arm, foot: l.bone.startsWith('foot') } })
      if (clip.mount) round.push({ a: new Vector3(0, -0.33, 0.9), b: new Vector3(0, -0.36, -1.3), r1: 0.3, r2: 0.3, arm: false, foot: false })
      return { chest: carried.get('chest')!, fixed, ups, round }
    })
    const target = frames.map((_, i) => strands.flatMap(k => clip.cloak(i / n, k).flatMap(([back, out]) => [back * RAD, out * RAD * (k === 'R' ? -1 : 1)])))
    let angles = target, worst = 0
    for (let pass = 0; pass < 6; pass++) {
      const from = pass === 0 ? angles : angles.map((_, i) => angles[i].map((_, k) => (angles[of(i - 1)][k] + 2 * angles[i][k] + angles[of(i + 1)][k]) / 4))
      worst = 0
      angles = from.map((wish, i) => { const { chest, fixed, ups, round } = seen[i], { q, worst: deep } = clear(wish, drape, fixed, ups, round, chest, chestBind, clip, pass === 5 ? 14 : 7); worst = Math.max(worst, deep); return q })
    }
    facts.push(`${clip.name} ${(worst * 1000).toFixed(0)}`)
    const poses = frames.map((f, i) => {
      const all = { ...f } as Record<string, Matrix4>, hung = strand(angles[i], seen[i].chest, chestBind), tip = clip.tip?.(i / n) ?? 0
      let on = f.head.clone(), from = origin(still.head)
      HOOD.forEach((p, k) => { on = on.clone().multiply(new Matrix4().makeTranslation(new Vector3(...p).sub(from))).multiply(new Matrix4().makeRotationX(tip * RAD * (k ? 0.8 : 0.5))); from = new Vector3(...p); all[`hood${k + 1}`] = on })
      for (const k of strands) hung[k].forEach(({ at, turn }, j) => { all[`cloak_${k}${j + 1}`] = new Matrix4().makeRotationFromQuaternion(turn).setPosition(at) })
      return all as unknown as Frames
    })
    if (!clip.once) poses.push(poses[0])
    return { name: clip.name, seconds: clip.seconds, poses, extras: clip.stride ? { stride: +clip.stride.toFixed(3), plants: clip.name === 'climb' ? [] : plants } : undefined }
  })
  return { bind: bind as unknown as Frames, clips: done, facts, strides: Object.fromEntries(clips.filter(c => c.stride).map(c => [c.name, +c.stride!.toFixed(3)])) }
}
