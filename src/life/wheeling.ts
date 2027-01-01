import type { SiteDef } from '../core/site.ts'
import { beforePlants } from '../render/extensions/flora.ts'
import type { Resources } from '../render/resources.ts'
import type { Simulation } from '../travel/simulation.ts'
import { load } from './animation.ts'
import { actor } from './motion.ts'
import { roadsides } from './roads.ts'
import { travellers } from './travellers.ts'

const flock=7
export const circles=[
  {kind:'gull',hour:15.13,x:-2963.6,z:9082.77,yaw:.47},
  {kind:'raven',hour:10.46,...roadsides.selarn.at(394)},
] as const

export async function wheeling(gpu:Resources,site:SiteDef,sim:Simulation) {
  const groups=await Promise.all(circles.map(async place=>{
    const kind=place.kind, book=await load(gpu,site,kind,flock)
    const birds=Array.from({length:flock},()=>actor(book.models[kind],kind))
    return {place,book,birds}
  }))
  const batch=travellers(...groups.map(g=>g.book))
  batch.root.name='road-flocks'
  const off=beforePlants(gpu,f=>{
    if(!batch.start(f)) return
    const t=f.uniforms.uTime.value/30, [ex,ey,ez]=f.eye
    for(const {place,book,birds} of groups) {
      const {x,z,yaw,hour}=place
      if(Math.hypot(ex-x,ez-z)>385) continue
      const c=Math.cos(yaw),s=Math.sin(yaw)
      for(const [i,b] of birds.entries()) {
        const a=(t-hour*120)*.32-.068*i, arm=18+3.17*(i%3)
        const side=arm*Math.sin(a), d=17-arm*Math.cos(a)
        b.x=x+c*side+s*d
        b.z=z-s*side+c*d
        const g=sim.world.contact.terrain.sample('surface',b.x,b.z)
        b.y=Math.max(0,g.height)+2.8+.71*i+7*(1-Math.cos(a))+.29*Math.sin(1.7*t+i)
        b.yaw=yaw+Math.PI*.5-a
        b.bank=-.33+.24*Math.sin(i+t*1.63)
        b.pitch=-.28*Math.sin(a)
        b.action=Math.sin(i*6.88+t*1.17)<.18?'glide':'flap'
        b.seconds=t+i*.57
        b.size=1.16+.16*Math.sin(i*8)
        const r=Math.hypot(b.x-ex,b.y-ey,b.z-ez)
        if(r<340) batch.draw(f,b,book,r<20?0:r<46?1:r<99?2:3)
      }
    }
  })
  return ()=>{off();batch.dispose()}
}
