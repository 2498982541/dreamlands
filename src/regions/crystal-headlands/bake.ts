import type { Bake } from '../../core/site.ts'
import { Form, horizon, pose, sides } from '../_kit-coast/form.ts'
import { crystal, shard } from '../_kit-coast/quartz.ts'
import { cape, reef } from './site.ts'

export const inputs=['src/regions/_kit-coast/*.ts']
export const bake:Bake=async ctx=>{
  const peaks=new Form('twin capes'), mass=new Form('shelves')
  crystal(ctx,'quartz',cape,0,m=>m.at(pose(-cape[0],-cape[1],-cape[2]),()=>{
    for(const s of sides) {
      for(let i=0;i<13;i++) {
        const x=146+95*m.rand(), z=56+144*m.rand(),h=58+m.rand()*61
        const dx=36*m.rand()-17
        shard(peaks,[s*x,-6,z],[s*(x+dx),h,z],28)
        shard(m,[s*x,-27,z],[s*(x+dx),h,z],26)
        shard(mass,[s*x,-27,z],[s*(x+dx),h,z],26)
      }
      for(let i=0;i<291;i++) {
        const a=m.rand()*6.28,r=30+95*m.rand()
        const x=s*(201+r*Math.cos(a)),z=133+r*Math.sin(a)
        const h=reef(x,z)
        if(h< -6) continue
        const l=7+(1-r/144)*m.rand()**2*99
        const dx=(m.rand()-.34)*l*.76,dz=(m.rand()-.5)*l*.8
        shard(m,[x,h-10,z],[x+s*dx,h+l,z+dz],l*.32)
      }
    }
    for(let i=0;i<25;i++) {
      const dx=m.rand()*17-9,z=cape[2]-13-m.rand()*13
      shard(m,[cape[0]+dx,1,z],[cape[0]+dx*1.53,11+16*m.rand(),z],3.4)
    }
  }))
  ctx.collider('promontories',mass.geometry())
  horizon(ctx,peaks)
}
