import type { Attach } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { attachLife } from '../../life/index.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { fire, light, together } from '../pnath/flames.ts'
import { backdrop,reach } from '../hatheg-kla/display.ts'
import { floats } from '../_kit-ulthar/open.ts'
import { smoke } from '../_kit-ulthar/smoke.ts'

export const attach:Attach=async rt=>{
  reach(rt,{'flints-':45,'hearth-':90,scree:35,shale:50,erratics:100,'pavement-stone':110,'pavement-':190,yardangs:1100})
  const camp=floats(rt,'camp'), hearths=[0,3,6].map((i):Vec3=>[camp[i],camp[i+1],camp[i+2]])
  const flames=await light(rt,together(...hearths.map(([a,b,c],i)=>fire(a,b+.1,c,1.1,[2.5,.8,.13],'camp'+i))))
  const lamps=kindle(rt.gpu,rt.site,hearths.map(([a,b,c])=>({at:[a,b+.8,c],ink:0xff9a48,power:2,reach:14,flicker:1})))
  const [x,y,z]=hearths[0]
  const free=await Promise.all([backdrop(rt,1510,0x827881),smoke(rt,hearths.map(([a,b,c])=>[a,b+.7,c])),attachLife(rt,[
    {kind:'camel-driver',action:'talk',path:[[x+1.5,y,z+1.1]],yaw:-2.2},
    {kind:'merchant',action:'talk',path:[[x-.4,y,z+1.9]],yaw:2.9},
    {kind:'camel',action:'stand',path:[[x+5.4,y,z-3.4]],yaw:1.9},
  ])])
  return ()=>{ for(const f of free) f(); lamps.put(); flames.put() }
}
