import { beforePlants } from '../../render/extensions/flora.ts'
import type { Attach } from '../../core/site.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { light, type Puff } from '../pnath/flames.ts'
import { range } from '../pnath/distance.ts'

export const attach:Attach=async rt=>{
  const {root,gpu,site}=rt
  range(root,'fruiting-bodies',0,48)
  // The young ones shine along the way and in the glades beside it, cold and warm by turns.
  const beds=Array.from({length:42},(_,i):[number,number,number]=>i<18 ?
    [(i%2?1:-1)*(5.2+1.7*Math.sin(i*3.1)),.5,(i-8.5)*8.4] : [70*Math.sin(i*2.4)*Math.sqrt((i-10)/32),.5,78*Math.cos(i*2.4)*Math.sqrt((i-10)/32)])
  const cool:Puff['ink']=[.26,.80,.66], warm:Puff['ink']=[.95,.66,.26]
  const ink=(i:number)=>i%3===2 ? warm : cool
  const flames=await light(rt,{
    halo:beds.flatMap(([x,y,z],i):Puff[]=>[{at:[x,y+.3,z],w:6.5,h:6,ink:ink(i)},{at:[x,y+3,z],w:15,h:11,ink:ink(i).map(c=>c*.22) as unknown as Puff['ink']}]),
    spore:beds.flatMap(([x,y,z],i)=>Array.from({length:7},(_,k):Puff=>({at:[x+3*Math.sin(k*2.4),y*.4,z+3*Math.cos(k*2.4)],w:.028,h:6+k,ink:ink(i)}))),
  })
  const lamps=kindle(gpu,site,beds.map(([x,y,z],i)=>({at:[x,y+.7,z],ink:i%3===2?0xffd68a:0x8ff2d6,power:3.1,reach:25,flicker:.15})))
  const off=beforePlants(gpu,({frame,eye,uniforms:u})=>{
    if(frame!=='underworld')return
    const d=Math.hypot(eye[0]-site.origin[0],eye[1]-site.origin[1],eye[2]-site.origin[2])
    if(d<113){
      u.uHazeDistance.value=74
      const game=window.dreamlands?.game
      if(game) game.terrain.root.getObjectByName('underworld')!.visible=false
    }
  })
  return ()=>{lamps.put();flames.put();off()}
}
