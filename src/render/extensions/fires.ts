import { Color, MathUtils } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { SiteDef } from '../../core/site.ts'
import { localToFrame } from '../../core/coordinates.ts'
import type { RenderExtension } from '../graph.ts'
import type { Resources } from '../resources.ts'
import { hearths } from '../uniforms.ts'

// at is local to the site, reach in metres. flicker 0 is steady as a glow, 1 is an open flame.
export interface Fire { at: Vec3; ink: number; power: number; reach: number; flicker?: number }
interface Hearth { at: Vec3; ink: Color; power: number; reach: number; flicker: number; seed: number; score: number }
interface Bed { frame: string; hearths: Hearth[]; level: number }

const worlds = new WeakMap<Resources,Set<Bed>>()
// Seconds for flames, sparks and lava. The dream clock runs too fast for them.
export const hearthTime = { value:0 }

// Light of a place on everything that stands in it. Raise or lower level in the runtime,
// move a hearth by writing to at.
export function kindle(gpu: Resources,site: SiteDef,fires: readonly Fire[]) {
  const beds = worlds.get(gpu)!
  const bed = { frame:site.frame, level:1, hearths:fires.map((f,i) => ({
    at:localToFrame(site,f.at),ink:new Color(f.ink),power:f.power,reach:f.reach,flicker:f.flicker ?? 0,seed:i*2.39996,score:0 })) }
  beds.add(bed)
  return Object.assign(bed,{ put:() => { beds.delete(bed) } })
}

export default function install(gpu: Resources): RenderExtension {
  const beds = new Set<Bed>(), time = hearthTime
  worlds.set(gpu,beds)
  const near: Hearth[] = [], levels = new Map<Hearth,number>()
  let last = performance.now()
  return { passes:[{
    stage:'shadow', setSize() {}, dispose() { worlds.delete(gpu) },
    render({ frame,eye,uniforms:u }) {
      const now = performance.now()
      time.value += Math.min(.1,(now-last)/1000)
      last = now
      near.length = 0
      for (const bed of beds) if (bed.frame===frame && bed.level>0) for (const h of bed.hearths) {
        const d = Math.hypot(h.at[0]-eye[0],h.at[1]-eye[1],h.at[2]-eye[2])
        h.score = h.power*bed.level*h.reach/Math.max(h.reach*.4,d-h.reach*.4)
        levels.set(h,bed.level)
        near.push(h)
      }
      near.sort((a,b) => b.score-a.score)
      // A fire grows out of the dark as it joins the chosen ones.
      const least = near.length>hearths ? near[hearths].score : 0
      const n = Math.min(hearths,near.length)
      for (let i=0; i<n; i++) {
        const { at,ink,power,reach,flicker,seed,score } = near[i]
        const flame = 1+flicker*(.13*Math.sin(time.value*7.3+seed)+.09*Math.sin(time.value*12.7+seed*3)+.10*Math.sin(time.value*2.1+seed))
        const light = power*levels.get(near[i])!*flame*(least ? MathUtils.smoothstep(score/least,1,1.35) : 1)
        for (let k=0; k<3; k++) u.uFires.value[4*i+k] = at[k]-eye[k]
        u.uFires.value[4*i+3] = reach
        u.uFireInk.value[3*i] = ink.r*light
        u.uFireInk.value[3*i+1] = ink.g*light
        u.uFireInk.value[3*i+2] = ink.b*light
      }
      u.uFireCount.value = n
      u.uForge.value = frame==='surface' || !n ? 0 : 1
      levels.clear()
    },
  }] }
}
