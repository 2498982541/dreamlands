// node content/models/gull/build.ts [out.glb]   Gull of the harbours, 1.4 m across the wings, made from nothing.
import { makeBird, shade } from '../_beasts/bird.ts'
import { v3 } from '../_beasts/mesh.ts'


const GREY = v3(0.42, 0.46, 0.52)
const bird = makeBird({
  name: 'gull', sides: 7, face: v3(0, 0.252, 0.222),
  palette: { feather: [[0.9, 0.9, 0.88], 0.7], beak: [[0.85, 0.5, 0.06], 0.5], eye: [[0.03, 0.02, 0.01], 0.1], hide: [[0.75, 0.42, 0.35], 0.7] },
  body: [[-0.17, 0.236, 0.024, 0.014], [-0.11, 0.232, 0.044, 0.034], [-0.03, 0.226, 0.058, 0.056], [0.05, 0.225, 0.058, 0.059], [0.11, 0.236, 0.042, 0.047], [0.155, 0.25, 0.032, 0.036], [0.195, 0.254, 0.026, 0.028]],
  coat: p => p.y > 0.25 && p.z < 0.1 && p.z > -0.12 ? GREY.clone() : shade(1),
  beak: [[0.206, 0.252, 0.011, 0.012], [0.243, 0.25, 0.007, 0.01], [0.268, 0.241, 0, 0]],
  eye: { at: v3(0.0215, 0.26, 0.186), r: 0.0055, sides: 4, colour: shade(1) },
  wing: {
    joints: [v3(0.04, 0.25, 0.07), v3(0.19, 0.262, 0.025), v3(0.4, 0.268, 0.1), v3(0.49, 0.265, 0.07)], chord: [0.12, 0.1, 0.065, 0.03], thick: 0.016, tertials: 1, secondaries: 5, primaries: 7,
    long: [0.15, 0.14, 0.15, 0.26], wide: 0.066, finger: 0.62, fan: [26, 66], colour: (span, b) => span > 0.6 ? shade(0.05) : GREY.clone().lerp(shade(1), b > 0.9 && span < 0.45 ? 0.8 : 0),
  },
  tail: { count: 5, long: 0.13, wedge: 0.05, spread: 20, wide: 0.052, at: v3(0, 0.236, -0.15), colour: shade(1) },
  hip: v3(0.022, 0.18, -0.06), ankle: v3(0.022, 0.165, -0.12), foot: v3(0.022, 0.17, -0.18), neck: v3(0, 0.24, 0.12), middle: v3(0, 0.23, 0),
  legs: mesh => {
    // tucked under the tail for good: this one only flies
    const web = [[0.022, 0.184, -0.08], [0.036, 0.206, -0.19], [0.01, 0.206, -0.19], [0.022, 0.196, -0.09]].map(([x, y, z]) => mesh.add(v3(x, y, z), { body: 1 }))
    for (const [a, b, c] of [[0, 1, 2], [0, 3, 1], [0, 2, 3], [3, 2, 1]]) mesh.face('hide', web[a], web[b], web[c])
  },
})
await bird.write(process.argv[2] ?? 'build/models/gull.glb', [bird.glide(3, 24, 7), bird.beat(0.5, 14, 38, 24)])
