import { live } from '../_kit-west/live.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { murmur } from '../../audio/scene.ts'
import { ember, gold, night, type Lamp } from '../_kit-west/night/index.ts'
import { awake, west } from '../_kit-west/night/windows.ts'

// One house in a dark valley: the hearth shines through the passage, a lantern waits at the porch.
const lamps:Lamp[]=[{at:[0,.35,-2.75],as:'fire',ink:ember,size:.8,power:4,reach:12,walls:3.9},{at:[-1.5,2.55,4.55],hung:3.2,ink:gold,power:3,reach:13}]
const panes=awake(west([{x:0,y:0,z:0,a:0,type:4}],'gable'),'narthos',{ink:gold,share:1,rooms:1,until:0}).map((p,i)=>({...p,late:i?.8:0}))

export const attach=live([{kind:'cat-grey',action:'sit',path:[[2.71,0,5.23]]}],
  async rt=>{ attachGarden(rt)
    const dark=night(rt,{lamps,panes}), song=await murmur(rt,'narthos-song',(x,z)=>.44*Math.max(0,1-Math.hypot(x,z)/37))
    return ()=>{dark();song()} })
