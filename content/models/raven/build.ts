// node content/models/raven/build.ts [out.glb]   Raven of the northern quarries, 1.25 m across the wings, made from nothing.
import { makeBird, shade, to } from '../_beasts/bird.ts'
import { v3 } from '../_beasts/mesh.ts'
import { bump, turn, wave, type Clip } from '../_beasts/rig.ts'
import { mix, step } from '../_beasts/shape.ts'

const bird = makeBird({
  name: 'raven', sides: 8, face: v3(0, 0.264, 0.255),
  palette: { feather: [[0.05, 0.05, 0.065], 0.5], beak: [[0.045, 0.043, 0.045], 0.4], eye: [[0.03, 0.018, 0.01], 0.1], hide: [[0.05, 0.047, 0.045], 0.7] },
  body: [[-0.16, 0.236, 0.02, 0.014], [-0.115, 0.232, 0.043, 0.034], [-0.05, 0.226, 0.06, 0.056], [0.02, 0.223, 0.067, 0.067], [0.085, 0.228, 0.06, 0.064], [0.132, 0.24, 0.045, 0.053], [0.166, 0.251, 0.036, 0.043], [0.2, 0.264, 0.0365, 0.037], [0.23, 0.267, 0.029, 0.03], [0.245, 0.266, 0.019, 0.021]],
  coat: p => shade(0.75 + 0.25 * step(0.2, 0.27, p.y)),
  beak: [[0.238, 0.265, 0.016, 0.0195], [0.278, 0.265, 0.0125, 0.0185], [0.312, 0.257, 0.007, 0.0115], [0.332, 0.244, 0, 0]],
  eye: { at: v3(0.0285, 0.274, 0.216), r: 0.0078, sides: 5, colour: shade(1) },
  wing: {
    joints: [v3(0.045, 0.25, 0.085), v3(0.17, 0.257, 0.02), v3(0.345, 0.262, 0.095), v3(0.435, 0.26, 0.082)], chord: [0.13, 0.11, 0.075, 0.035], thick: 0.02, tertials: 2, secondaries: 7, primaries: 9,
    long: [0.2, 0.19, 0.2, 0.285], wide: 0.054, finger: 0.52, fan: [24, 90], colour: (_, b) => shade(mix(1, 0.72, b)),
  },
  tail: { count: 7, long: 0.215, wedge: 0.24, spread: 17, wide: 0.05, at: v3(0, 0.237, -0.135), colour: shade(0.8) },
  hip: v3(0.03, 0.19, -0.03), ankle: v3(0.032, 0.085, -0.05), foot: v3(0.034, 0.01, -0.01), neck: v3(0, 0.245, 0.145), middle: v3(0, 0.23, 0),
  legs: mesh => {
    mesh.tube('feather', [v3(0.03, 0.2, -0.025), v3(0.031, 0.14, -0.04), v3(0.032, 0.08, -0.05)], t => { const r = mix(0.027, 0.008, t); return [r, r] }, 5, to('leg_L'), { end: true, colour: () => shade(0.7) })
    mesh.tube('hide', [v3(0.032, 0.09, -0.05), v3(0.034, 0.008, -0.01)], () => [0.005, 0.005], 4, to('tarsus_L'))
    for (const [a, l] of [[0, 0.055], [0.5, 0.046], [-0.45, 0.046], [Math.PI, 0.042]]) {
      const at = v3(0.034, 0.008, -0.01), d = v3(Math.sin(a), 0, Math.cos(a)), side = v3(d.z, 0, -d.x), w = { foot_L: 1 }
      const v = [at.clone().addScaledVector(side, -0.006), at.clone().addScaledVector(side, 0.006), at.clone().add(v3(0, 0.007)), at.clone().addScaledVector(d, l).setY(0)].map(p => mesh.add(p, w))
      mesh.face('hide', v[2], v[0], v[3]); mesh.face('hide', v[1], v[2], v[3])
    }
  },
})
// Upright on a stone; now and then the head jumps to something else, as a bird's does.
const look = (p: number) => 34 * (step(0.1, 0.135, p) - step(0.38, 0.415, p)) - 46 * (step(0.55, 0.585, p) - step(0.86, 0.9, p))
const perch: Clip = {
  name: 'perch', seconds: 4, frames: 48, pose: p => {
    const pose = bird.fold({ body: { move: v3(0, 0.004 + 0.0015 * wave(p, 0, 2), -0.01), turn: turn(-27) } }, v3(1, 0.35, 0), v3(0.12, -0.05, -1), v3(-0.04, -0.1, 1), v3(-0.1, 0.14, -1), {
      tert: { at: v3(0.036, -0.03, -0.085), way: v3(-0.1, -0.8, -0.45) }, sec: { at: v3(0.03, 0.062, -0.115), way: v3(0, -0.72, 0.7) }, prim: { at: v3(0.028, 0.015, -0.04), way: v3(0, -0.8, -0.6) },
    })
    Object.assign(pose, { leg_L: { turn: turn(27 - 8) }, tarsus_L: { turn: turn(8) }, foot_L: { turn: turn(0) } })
    const tilt = 14 * (bump(p, 0.12, 0.16, 0.4) - bump(p, 0.6, 0.64, 0.9))
    return { ...bird.both(pose), tail: { turn: turn(4 + 3 * bump(p, 0.44, 0.47, 0.52)) }, head: { turn: turn(20 - 5 * bump(p, 0.55, 0.6, 0.9), look(p), tilt) } }
  },
}
await bird.write(process.argv[2] ?? 'build/models/raven.glb', [bird.glide(3, 24, 7), bird.beat(0.42, 14, 42, 28), perch])
