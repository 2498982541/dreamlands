import { DoubleSide, type Group } from 'three'
import type { Attach } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { kindle, type Fire } from '../../render/extensions/fires.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { beside, every, struck } from '../../audio/scene.ts'
import { smoke } from '../_kit-ulthar/smoke.ts'

export const flame=(at:Vec3,ink=0xffae4a,power=3.7,reach=8):Fire=>({at,ink,power,reach,flicker:.68})
type Move=(part:Group,t:number)=>void
const bodies={bell:293.7,chime:1046.5,gong:130.8,glass:659.3,iron:622.3,harp:466.2}
interface Life {
  fires:Fire[]
  motion?:Record<string,Move>
  steam?:Vec3[]
  // Hertz, in the scale of the region's theme, and the pitch and name of the recorded body that is struck.
  chime?:{body:keyof typeof bodies;hz:number[]}
  glass?:number
}
const light:MaterialFactory=ctx=>({...plain(ctx),side:DoubleSide,
  surface:'uniform vec3 uDirect; vec3 surface(){return vColour*(2.9-1.4*min(1.,uDirect.r));}'})
const solid:MaterialFactory=ctx=>({...plain(ctx),side:DoubleSide,
  surface:realmGLSL+'vec3 surface(){return impasto(normalize(vNormal),normalize(vFlow),vChart,vTone,vColour,1.);}'})

export const live=({fires,motion={},steam,chime,glass}:Life):Attach=>async rt=>{
  attachGarden(rt)
  const bed=kindle(rt.gpu,rt.site,fires)
  const off=[bed.put]
  if(steam) off.push(await smoke(rt,steam))
  if(chime) off.push(struck(rt,'body-'+chime.body,here=>chime.hz.map((hz,i)=>{
    const {gain,pan}=beside(here,[i-1,0])
    return {beat:every(here.t,9+2.1*i,-1.62*i),gain:.6*gain,pan,rate:hz/bodies[chime.body]}
  })))
  const parts=await Promise.all(rt.root.children.filter(p=>p.name.startsWith('light')||p.name==='glass'||Object.hasOwn(motion,p.name)).map(async pivot=>{
    const name=pivot.name
    const paint:MaterialFactory=name.startsWith('light')?light:name==='glass'?
      ctx=>({...solid(ctx),alpha:String(glass)}):solid
    const group=await rt.use(name,paint)
    pivot.add(group)
    return {group,move:motion[name]}
  }))
  off.push(rt.events.on('tick',({clock})=>{
    const t=clock.hours*120
    for(const {group,move} of parts) move?.(group,t)
  }))
  return ()=>{for(const {group} of parts) group.removeFromParent();off.forEach(stop=>stop())}
}
