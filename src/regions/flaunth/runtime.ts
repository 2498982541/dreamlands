import type { Attach } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { cliffs } from '../_kit-rock/cliff.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { fire, light, red, together, type Puff } from '../pnath/flames.ts'
import { range } from '../pnath/distance.ts'
import { seats } from './plan.ts'

export const attach:Attach=async rt=>{
  const {root,events,site}=rt
  const rim=await cliffs(rt,'rim')
  const jet=root.getObjectByName('fountain')!
  range(root,'basalt-breaks',0,295)
  range(root,'bomb',0,240)
  const game=window.dreamlands?.game
  const height=(x:number,z:number)=>game ? game.terrain.sample('underworld',x+site.origin[0],z+site.origin[2]).height-site.origin[1] : 0
  const cracks=seats.map(([x,z]):Vec3=>[x,height(x,z),z])
  const smoke=(k:number):Puff=>({at:[6*Math.sin(k*2.4),36,6*Math.cos(k*2.4)],w:62+9*(k%4),h:128,ink:[.105,.052,.040]})
  const flames=await light(rt,together(
    fire(0,15,0,13,red,'throat'),
    {
      flame:[0,1,2,3,4,5].map((k):Puff=>({at:[5*Math.sin(k*2.4),17,5*Math.cos(k*2.4)],w:7,h:20+9*(k%3),ink:red})),
      halo:[{at:[0,44,0],w:230,h:230,ink:[.85,.13,.025]},{at:[0,120,0],w:800,h:640,ink:[.17,.028,.010]},...cracks.map((at):Puff=>({at:[at[0],at[1]+3,at[2]],w:30,h:20,ink:[.7,.10,.016]}))],
      clot:Array.from({length:150},(_,i):Puff=>({at:[2.5*Math.sin(i*2.4),17+(i%7)*.3,2.5*Math.cos(i*2.4)],w:.55+2.1*Math.abs(Math.sin(i*1.7))**3,h:38+38*Math.abs(Math.sin(i*.9)),ink:red})),
      spark:Array.from({length:240},(_,i):Puff=>({at:[7*Math.sin(i*2.4),20,7*Math.cos(i*2.4)],w:.22,h:46+34*Math.abs(Math.sin(i*1.1)),ink:[3.2,.85,.14]})),
      smoke:Array.from({length:13},(_,k)=>smoke(k)),
    },
  ))
  const lamps=kindle(rt.gpu,site,[
    {at:[0,34,0],ink:0xff6428,power:4.6,reach:165,flicker:.8},
    // The lit column of smoke is what one sees by on the flanks.
    {at:[0,330,0],ink:0xff8a55,power:2.5,reach:1700,flicker:.35},
    ...cracks.map(([x,y,z])=>({at:[x,y+7,z] as Vec3,ink:0xff5a24,power:3.0,reach:52,flicker:.25})),
  ])
  let time=0
  const off=events.on('tick',({seconds})=>{
    time+=seconds
    const pulse=Math.sin(2.9*time)+.51*Math.sin(time*7)
    jet.scale.y=1+.13*pulse
    jet.scale.x=jet.scale.z=1-.06*pulse
  })
  return ()=>{rim();lamps.put();flames.put();off()}
}
