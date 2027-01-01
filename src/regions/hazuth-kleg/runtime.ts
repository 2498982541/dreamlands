import { attachGarden } from '../../render/extensions/flora.ts'
import { scenery } from '../../render/realms/scenery.ts'
import { live,effect } from '../_kit-middle/live.ts'
import { smooth } from '../_kit-middle/plan.ts'
import { sag } from './site.ts'
import { ember, night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { awake, middle } from '../_kit-west/night/windows.ts'
import { bridge, groves } from './site.ts'

// Lamps mark the hanging bridge over the dark, one side and the other, and two fires the fruit gate.
const peach:Ink=[1.9,.78,.26]
const lamps:Lamp[]=[2,6,10,14,18].map((i,j):Lamp=>{
  const [x,y,z]=bridge[i]
  return {at:[x+(j%2?-2.25:2.25),y+2.1,z],foot:y,ink:peach,power:2.2,reach:9,late:j===3?.6:0}
})
for(const k of [-1,1]) lamps.push({at:[k*7.3,1.1,35.4],as:'fire',ink:ember,foot:0,power:4.4,reach:15})
for(const z of [39.9,93.1]) lamps.push({at:[-8,4.2,z],hung:5.4,ink:peach,power:2.4,reach:9})

export const attach=live([
  {kind:'gardener',action:'sweep',path:[[7,0,5]],yaw:1.68},
  {kind:'merchant',action:'carry',path:[[-4,0,-9],[-4,0,12],[1,0,19],[2,0,-7]]},
  {kind:'noblewoman',action:'talk',path:[[-13,0,8]],count:2},
],async rt=>{
  attachGarden(rt)
  const arrivals=await effect(rt,'arrival-cedar',scenery),departures=await effect(rt,'departure-cedar',scenery)
  const dark=night(rt,{lamps,panes:awake(middle('hazuth-kleg',groves),'hazuth-kleg',{ink:peach,share:.8,rooms:.6})})
  const off=rt.events.on('tick',({clock})=>{
    const time=clock.hours*120,leg=time%21,reverse=Math.floor(time/21)%2
    const a=smooth(leg/8.7),b=smooth((leg-11)/8.7)
    for(const [car,u] of [[arrivals,a],[departures,b]] as const) {
      const t=reverse?1-u:u
      car.position.set(-8,sag(t),39+55*t)
      car.rotation.x=.16*Math.sin(2*Math.PI*t)
    }
    departures.visible=a-b>.008
  })
  return ()=>{dark();off();arrivals.removeFromParent();departures.removeFromParent()}
})
