import { live, light } from '../_kit-rim/live.ts'
import { night, type Lamp } from '../_kit-west/night/index.ts'

// The bowls on the bollards of the ramp, as far as they stand above the water.
const sea=-108
const lamps:Lamp[]=[246,258,270,282].flatMap(x=>[-1,1].map((s):Lamp=>
  ({at:[x,-106.02-.073*(x-246)+1.05,s*4.31],as:'glow',ink:[1.9,1.15,.42],power:2.4,reach:7,water:sea})))

export const attach=live([{kind:'gull',action:'glide',count:4,
  path:[[213,-75,-18],[254,-93,13],[289,-97,-10],[245,-92,-60]]}],async rt=>{
  const dark=night(rt,{lamps}), bowls=await light(rt,'submerged-light')
  return ()=>{dark();bowls()}
})
