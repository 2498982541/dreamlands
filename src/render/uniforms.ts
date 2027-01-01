import { Color, MathUtils, Matrix4, Vector2, Vector3, Vector4, type DataTexture, type PerspectiveCamera, type Texture } from 'three'
import { DreamClock } from '../core/clock.ts'
import { periodicOrigin } from '../core/coordinates.ts'
import type { Vec3 } from '../core/frames.ts'
import type { LightProfile } from '../core/site.ts'

import { sun as lastSun } from '../regions/sunset-city/plan.ts'
import { materials } from './material-layout.ts'
import { lightUniforms } from './light.ts'
import { noiseSide, patterns, setPatterns } from './patterns.ts'
export { noiseSide }
export const noiseBytes = (4*noiseSide**2-1)*4/3

// Hearths nearest to the eye. render/extensions/fires.ts chooses them every frame.
export const hearths = 12

export const layers = { surface: 1, threshold: 2, underworld: 3, moon: 4, void: 5, sunset: 6 }

export function frameUniforms() {
  const uWorldEye={ value: new Vector3() }
  return {
    // Site programs declare the eye under its own name, the shared shading under this.
    uHere: uWorldEye,
    ...patterns(),
    uMatColour: { value:null as Texture|null },
    uMatRelief: { value:null as Texture|null },
    uMatMetres: { value:Float32Array.from(Object.values(materials),m=>m.metres) },
    uRenderScale: { value: 1 },
    ...lightUniforms(),
    uResolution: { value: new Vector2() },
    uCameraMod: { value: new Vector3() },
    uDreamer: { value: new Vector4(0,0,0,0) },
    uTraveller:{ value:new Vector3() },
    uWorldEye,
    uLayer: { value: 0 },
    uCityDepth: { value: null as Texture | null },
    uEstuary: { value: null as DataTexture | null },
    uSeen: { value: null as Texture | null }, // metres to what is nearest
    uCover: { value: null as Texture | null }, // the same while the colours are drawn
    uDim: { value: new Color() }, // light on what nobody sees
    uRegionMap: { value: null as Texture | null },
    uNoise: { value: null as Texture | null },
    uRealm: { value: new Vector3() },
    uClimate: { value: new Vector4() }, // nightfall, canopy, brink, immersion
    uDay: { value: new Vector3() }, // day, twilight, lunar phase
    uOwnDay: { value: 0 }, // 1 where the light has a day and a night of its own
    uStarlit: { value: 0 }, // 1 where a voyage lays its own night over whatever the clock says
    uEyeDelta: { value:new Vector3() },
    uPreviousTime: { value:0 },
    uGlow: { value: null as Texture | null }, // phosphorescence on the floor of the wood
    uFires: { value:new Float32Array(4*hearths) }, // metres from the eye, then the reach
    uFireInk: { value:new Float32Array(3*hearths) },
    uFireCount: { value: 0 },
    uForge: { value: 0 },
    uTime: { value: 0 },
    uWaveTime: { value: 0 },
    uNearFar: { value: new Vector2() },
    uInvProjection: { value: new Matrix4() },
    uSun: { value: new Vector3() },
    uDirect: { value: new Color() },
    uAmbient: { value: new Color() },
    uHazeDistance: { value: 0 },
    uHorizon: { value: new Color() },
  }
}

export type FrameUniforms = ReturnType<typeof frameUniforms>

const clock = new DreamClock()
const twilight = new Color()
const twilightDirection = new Vector3(-.81, .37, .41).normalize()

export function setFrame(u: FrameUniforms, camera: PerspectiveCamera, position: Vec3, hours: number, light: LightProfile) {
  setPatterns(u,position)
  clock.hours = hours
  const hour = light.time.mode === 'fixed' ? light.time.hour : clock.hour
  const angle = Math.PI * (hour - 6) / 12
  u.uTime.value = hours * 3600
  u.uWorldEye.value.set(...position)
  u.uCameraMod.value.set(...periodicOrigin(position, 1024))
  u.uNearFar.value.set(camera.near, camera.far)
  u.uInvProjection.value.copy(camera.projectionMatrixInverse)
  const sun = u.uSun.value.set(Math.cos(angle), Math.sin(angle), .45).normalize()
  const evening = u.uLayer.value === layers.sunset
  // There the sun never quite goes down, and it stands where the great stair looks.
  if (evening) sun.set(...lastSun)
  const direct = u.uDirect.value.setHex(light.sun ? light.direct : 0)
  const ambient = u.uAmbient.value.setHex(light.ambient)
  const horizon = u.uHorizon.value.setHex(light.sky ? light.horizon : 0)
  u.uHazeDistance.value = light.hazeDistance
  const fixed = u.uLayer.value === layers.surface ? Math.max(u.uClimate.value.x, u.uClimate.value.y,
    u.uRealm.value.x) : 0
  const day = evening ? 1 : MathUtils.lerp(MathUtils.smoothstep(sun.y, -.19, .26), 1, fixed)
  const dusk = (1 - fixed) * MathUtils.smoothstep(sun.y, -.22, -.03) * (1 - MathUtils.smoothstep(sun.y, .04, .42))
  // The painted sky of an evening is as bright as that of noon, only rose and violet.
  // Its light falls on the ground until the last of the glow is gone.
  const glow = Math.max(day, .8 * (1 - fixed) * MathUtils.smoothstep(sun.y, -.34, -.06))
  u.uDay.value.set(day, dusk, clock.phase)
  // Fixed hours and the sunless worlds keep their colours, whatever the clock says.
  u.uOwnDay.value = +(light.time.mode === 'clock' && light.sun && !evening)
  u.uStarlit.value = 0
  sun.lerp(twilightDirection, fixed).normalize()
  u.uSolar.value.copy(sun)
  u.uMoon.value.set(-sun.x*.92,.14-.4*sun.y,-.86).normalize()
  if (light.time.mode === 'clock' || evening) {
    const moon = .5 - .5 * Math.cos(2 * Math.PI * clock.phase)
    direct.multiply(twilight.setRGB(1 + dusk * .32, 1 - .38 * dusk, 1 - .56 * dusk))
      .multiplyScalar(MathUtils.smoothstep(sun.y, 0, .08))
    if (sun.y < 0 && light.sun && !evening) {
      // Neither light falls while the key passes overhead from one to the other; shading that
      // leans on its direction alone would otherwise jump at the horizon.
      const over = MathUtils.smoothstep(-sun.y,0,.06)
      const strength = moon * (1-fixed) * MathUtils.smoothstep(-sun.y,.06,.2)
      sun.lerp(u.uMoon.value,over)
      sun.y += Math.sin(Math.PI*over)
      sun.normalize()
      direct.setRGB(.052,.086,.17).multiplyScalar(strength)
    }
    ambient.multiply(twilight.setRGB(.07 + .93 * glow + .22 * dusk, .105 + .895 * glow - .13 * dusk,
      .16 + moon * .16 + (.84 - moon * .16) * glow + .04 * dusk))
    horizon.multiply(twilight.setRGB(.027 + day + dusk * .62, .049 + day + dusk * .06, .124 + day + dusk * .02))
  }
}
