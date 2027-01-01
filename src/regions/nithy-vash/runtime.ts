import { live,watch } from '../_kit-middle/live.ts'
import { smooth } from '../_kit-middle/plan.ts'

import { night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { awake, middle } from '../_kit-west/night/windows.ts'
import { housesByWater } from './site.ts'

// Lanterns swing under the boat roofs above the black slips, and one at the great winch.
const tar:Ink=[1.85,.74,.16]
const lamps:Lamp[]=[[-15,25],[-15,38],[15,24],[15,38]].map(([x,z],i):Lamp=>({at:[x,6.3,z],hung:8.1,ink:tar,power:3.4,reach:14,size:1.4,late:i===2?.6:0}))
lamps.push({at:[0,9.7,2],hung:10.9,ink:tar,power:3.4,reach:14,size:1.6})

export const attach=live([
  {kind:'sailor',action:'stand',path:[[14,0,21]],yaw:-1.45},
  {kind:'merchant',action:'walk',path:[[-17.51,0,29],[-17.51,0,14],[-17.51,0,4],[-17.51,0,18]]},
  {kind:'gull',action:'glide',path:[[-9,8,11],[0,14,57],[11,16,33],[7,12,6]],count:4},
],async rt=>{
  const get=(name:string)=>rt.root.getObjectByName(name)!
  const boats=get('boats-cedar'),ropes=get('ropes-hemp'),skiff=get('skiff-cedar'),line=get('wrong-hemp')
  const dark=night(rt,{lamps,panes:awake(middle('nithy-vash',housesByWater),'nithy-vash',{ink:tar,share:.8,rooms:.55})})
  const off=watch(rt,(_,y,z,h)=>{
    const t=smooth((Math.abs(h-12)-5.56)/.81)
    boats.position.y=-16.33+20.37*t
    ropes.position.y=8.31
    ropes.scale.y=6.4-boats.position.y
    skiff.position.set(0,8.74-5.29*t,2)
    line.position.set(0,11.32,2)
    line.scale.y=9.42-skiff.position.y
    skiff.rotation.z=.018*Math.sin(y*.03+z*.06)
  })
  return ()=>{dark();off()}
})
