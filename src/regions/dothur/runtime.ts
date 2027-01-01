import { attachGarden } from '../../render/extensions/flora.ts'
import { live } from '../_kit-west/live.ts'
import { floats } from '../_kit-ulthar/open.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { light, together, type Puff } from '../pnath/flames.ts'
import { basins } from './site.ts'

const oil:Puff['ink']=[1.9,.5,.05]
export const attach=live([{kind:'merchant',action:'stand',path:[[14,6,-29]]}],async rt=>{
  attachGarden(rt)
  const wicks=floats(rt,'wicks')
  const flames=await light(rt,together(...Array.from({length:wicks.length/4},(_,i)=>{
    const [x,y,z,h]=wicks.slice(4*i,4*i+4), w=Math.abs(h)*.7
    return {
      flame:[{at:[x,y,z],w,h,ink:oil},{at:[x,y,z],w:w*.6,h:h*.62,ink:oil}] as Puff[],
      halo:[{at:[x,y+h*.4,z],w:2.4,h:2.4,ink:[1.4,.5,.08]}] as Puff[],
    }
  })))
  // One light for each basin: twelve are all the frame counts.
  const lamps=kindle(rt.gpu,rt.site,basins.map(([x,z,r,y])=>({at:[x,y+3.6,z],ink:0xff8a34,power:1.7,reach:r+9,flicker:.7})))
  return ()=>{lamps.put();flames.put()}
})
