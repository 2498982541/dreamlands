import type { Attach, SiteRuntime } from '../../core/site.ts'
import type { Group } from '../../life/data.ts'
import { attachLife } from '../../life/index.ts'
import { shade, glowing } from '../_kit-west/live.ts'
import { frameToLocal } from '../../core/coordinates.ts'

export const light=(rt:SiteRuntime,name:string)=>shade(rt,name,glowing)
type Setup=(rt:SiteRuntime)=>Promise<()=>void>
export const live=(people:Group[],setup?:Setup):Attach=>async rt=>{
  const off=await attachLife(rt,people)
  const end=await setup?.(rt)
  return ()=>{off();end?.()}
}

export function local(rt:SiteRuntime,fn:(x:number,z:number,hour:number,seconds:number,yaw:number)=>void) {
  return rt.events.on('tick',({clock,seconds})=>{
    const sim=window.dreamlands?.game?.sim
    if(!sim || sim.frame!=='surface') return
    const [x,,z]=frameToLocal(rt.site,sim.position.toArray())
    fn(x,z,clock.hour,seconds,sim.yaw-rt.site.yaw)
  })
}
