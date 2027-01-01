import { Vector3 } from 'three'
import type { Attach } from '../../core/site.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { light, type Puff } from '../pnath/flames.ts'
import { marker, range } from '../pnath/distance.ts'

export const attach:Attach=async rt=>{
  const {site,root,events}=rt
  const cover=marker(rt,'leng-well-exit')
  const base=new Vector3(...site.origin)
  const eyes=[0,1,2].map(i=>root.getObjectByName('ghast-eyes-'+i)!)
  // A gleam falls down the cliff, and rotten light comes and goes far down the throat.
  const crusts:[number,number,number,number][]=[[-13.5,.6,-11,1.1],[12.8,1.1,-14,1.4],[-9,.8,-40,1.2],[4,.5,-58,1.0],[-21,1.2,4,1.0],[24,.7,2,1.2]]
  const flames=await light(rt,{
    flame:crusts.flatMap(([x,y,z,h])=>[0,1,2].map((k):Puff=>({at:[x+h*(.9*Math.sin(k*2.3+x)),y+h*.35*Math.abs(Math.sin(k*4+z)),z+.3*k],w:h*(.35+.2*Math.abs(Math.sin(k+x))),h:h*(.45+.5*Math.abs(Math.sin(k*2+z))),ink:[.62,.72,.38]}))),
    halo:[...crusts.map(([x,y,z,h]):Puff=>({at:[x,y+.5,z],w:h*9,h:h*9,ink:[.42,.50,.24]})),{at:[-6,9,-82],w:46,h:36,ink:[.30,.36,.20]}],
    spore:crusts.flatMap(([x,y,z],i)=>[0,1,2,3].map((k):Puff=>({at:[x+k-1.5,y,z+(i%2)],w:.02,h:4,ink:[.6,.7,.4]}))),
  })
  const lamps=kindle(rt.gpu,site,[...crusts.map(([x,y,z,h])=>({at:[x*.93,y+2.2,z+1.4] as [number,number,number],ink:0xdbe69c,power:2.6,reach:22+7*h,flicker:.4})),
    {at:[-6,8,-74],ink:0xc4d090,power:3,reach:44},{at:[-60,96,90],ink:0xc9d2dc,power:2.0,reach:330}])
  range(root,'scree',0,77)
  let seconds=0,count=0
  const off=events.on('tick',tick=>{
    const app=window.dreamlands,sim=app?.game?.sim
    if(sim && sim.frame!=='underworld') return
    const near=!sim || sim.position.distanceToSquared(base)<69**2
    seconds=near?seconds+tick.seconds:0
    if(!near) count=0
    for(const [i,p] of eyes.entries()){
      const t=sim?seconds-i*2.28:2
      if(t>0 && count===i){
        count++
        events.emit('event',{site:site.id,name:i?'more-eyes':'eyes'})
      }
      p.visible=near && t>=0 && t%6.13<5.92 && (!sim || sim.position.z-base.z>p.position.z+7)
      if(!p.visible) continue
      p.rotation.y=.4*Math.sin(t*.87)
      p.position.y=1.86+i*.12+.062*Math.sin(t*3+i)
    }
  })
  return ()=>{lamps.put();flames.put();cover();off()}
}
