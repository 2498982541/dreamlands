import { attachGarden } from '../../render/extensions/flora.ts'
import { light, live } from '../_kit-rim/live.ts'
import { shade } from '../_kit-west/live.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { amber, fire, light as burn, together } from '../pnath/flames.ts'
import { plain } from '../../render/material.ts'
import { smooth } from '../../terrain/field.ts'

import { night, type Ink, type Lamp } from '../_kit-west/night/index.ts'

// The oil lights of the tombs give their stones a little of their flame.
const oil:Ink=[1.7,.92,.34], tombs:[x:number,z:number,yaw:number][]=[]
for(const s of [-1,1]) {
  for(const z of [-17,-4,13,26]) tombs.push([s*(z<0?12:6),z,-s*Math.PI/2])
  for(const x of [6,19]) tombs.push([s*x,-27,0])
  for(const z of [12,26]) tombs.push([25*s,z,-s*Math.PI/2])
}
const glows:Lamp[]=tombs.flatMap(([x,z,a],i)=>[-1,1].flatMap((s):Lamp[]=>{
  const u=1.65*s, d=1.05, c=Math.cos(a), b=Math.sin(a)
  return (i+1+s)%3 ? [] : [{at:[x+c*u+b*d,2.6,z-b*u+c*d],as:'glow',ink:oil,power:1.9,reach:7}]
}))
for(const s of [-1,1]) glows.push({at:[2.69*s,3.7,-2.9],as:'glow',ink:oil,power:2.8,reach:10})

export const attach=live([{kind:'raven',action:'perch',path:[[0,9.75,.5]]}],async rt=>{
  attachGarden(rt)
  const off=await light(rt,'oil-flames')
  // Oil burns in the two bowls beside the bier.
  const bowls=[-1.18,1.18]
  const flames=await burn(rt,together(...bowls.map(x=>fire(x,1.86,-5.21,.75,amber,'bier'))))
  const lamps=kindle(rt.gpu,rt.site,bowls.map(x=>({at:[x,2.4,-5.1],ink:0xffa550,power:1.3,reach:9,flicker:.7})))
  const door=rt.root.getObjectByName('evening-oak')!
  const remove=await shade(rt,door.name,plain)
  const dark=night(rt,{lamps:glows})
  const stop=rt.events.on('tick',({clock})=>{
    door.rotation.y=-1.65*(1-smooth((clock.hour-5.6)/.2)+smooth((clock.hour-17.7)/.2))
  })
  return ()=>{dark();stop();off();remove();lamps.put();flames.put()}
})
