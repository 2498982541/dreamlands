import { live } from '../_kit-west/live.ts'
import { ember, night, type Ink, type Lamp, type Pane } from '../_kit-west/night/index.ts'
import { place } from '../_kit-west/night/windows.ts'

// The watch is kept: a slit alight high in each tower, and beacons on the first and the third.
const cold:Ink=[1.5,1.15,.62], tops=[40,32,25,18,12]
const panes:Pane[]=tops.flatMap((h,i):Pane[]=>{
  const z=54-18*i
  return [{m:place(-5.19,h-2.76,z,-Math.PI/2,1.2,2.8),ink:cold,late:i===3?.6:0,bars:[1,3]},{m:place(0,h-2.76,z+4.3,0,1.06,2.8),ink:cold,late:.5,bars:[1,3]},{m:place(5.19,h-2.76,z,Math.PI/2,1.2,2.8),ink:cold,late:.2*i,bars:[1,3]}]
})
const lamps:Lamp[]=[0,2].map((i):Lamp=>({at:[0,tops[i]+2,54-18*i],as:'fire',ink:ember,foot:tops[i]+.56,size:2.4,power:9,reach:17}))
for(const k of [-1,1]) lamps.push({at:[4.6*k,2.5,59.8],foot:0,ink:cold,power:2.4,reach:10})

export const attach=live([
  {kind:'gull',action:'glide',count:8,path:[[16,31,-44],[7,44,68],[-33,27,-49]]},
  {kind:'sailor',action:'stand',path:[[17,0,-26]],yaw:1.54},
],rt=>Promise.resolve(night(rt,{panes,lamps})))
