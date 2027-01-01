import { plain } from '../../render/material.ts'
import { shade } from '../_kit-west/live.ts'
import { light, live } from '../_kit-rim/live.ts'
import { every, struck } from '../../audio/scene.ts'
import { smooth } from '../../terrain/field.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { circle } from './site.ts'
import { spring } from './spring.ts'

import { night, type Ink, type Lamp, type Pane } from '../_kit-west/night/index.ts'
import { place } from '../_kit-west/night/windows.ts'

// The glass at the bottom lights the bowl blue. Round its rim the lava houses keep their old warmth.
const glass:Ink=[.12,.95,1.6], lava:Ink=[1.7,.38,.06]
const homes=[.42,1.04,1.31,1.94,2.3,2.83,3.48,3.86,4.27,5.1,5.44,5.79].map((a,i)=>({at:place(Math.sin(a)*(35+i%3*1.3),6.5,Math.cos(a)*(35+i%3*1.3),a+Math.PI),b:3.8+(i%3)*.55,d:7+i%4,i}))
const panes:Pane[]=homes.filter(h=>h.i%4!==2).flatMap(({at,b,d,i})=>[-1,1].map((s):Pane=>
  ({m:at.clone().multiply(place(s*(b-.12),1.84,-d/2,s*Math.PI/2,1.1,1.4)),ink:lava,late:((i*5+s)%7+1)/8})))
const porches:Lamp[]=homes.filter(h=>h.i%2===0).map(({at,i})=>{
  const e=at.clone().multiply(place(1.7,2.5,1.1)).elements
  return {at:[e[12],e[13],e[14]],hung:e[13]+.8,ink:lava,power:3,reach:11,size:1.2,late:i%4?.55:0}
})
porches.push({at:[0,3.2,0],as:'glow',ink:glass,power:4,reach:19})

export const attach=live(circle.map(([x,z,yaw])=>({
  kind:'merchant',action:'stand',path:[[x,0,z]],yaw,awake:[12.08,11.97],
})),async rt=>{
  const lamps=await light(rt,'resonance-glass')
  const water=await shade(rt,'spring',spring)
  const glow=kindle(rt.gpu,rt.site,[{at:[0,.7,0],ink:0x3cc4f0,power:1.3,reach:6.5,flicker:.15}])
  const group=rt.root.getObjectByName('listeners-wool')!
  const noon=await shade(rt,'listeners-wool',plain)
  group.visible=false
  const stop=rt.events.on('tick',({clock})=>{group.visible=clock.hour>=11.97 && clock.hour<12.08})
  const dark=night(rt,{panes,lamps:porches})
  const off=struck(rt,'noon-glass',({x,z,hour,t})=>
    [{beat:every(t,4),gain:group.visible?smooth(1-Math.hypot(x,z)/109)*smooth((12.08-hour)*40):0}])
  return ()=>{dark();off();stop();lamps();noon();water();glow.put()}
})
