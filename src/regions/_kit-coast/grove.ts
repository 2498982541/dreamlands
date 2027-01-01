import type { BakeContext } from '../../core/site.ts'
import { garden } from '../../flora/index.ts'
import { random } from '../../core/random.ts'
import { boulders, drop, pick, scatter, seat, type Bed } from '../_kit-rock/rocks.ts'
import { Form, pose, tau } from './form.ts'

export function flower(m:Form,x:number,y:number,z:number,r:number,c:number) {
  const n=5
  for(let i=0;i<n;i++) m.at(pose(x,y,z,i*tau/n+r*13,r),()=>{
    m.patch(u=>u===0?0x6b3546:c,4,2,(u,v)=>{
      const w=(2*v-1)*(.08+.47*Math.sin(u*2.91))
      return [w,.09+u*.32+Math.abs(w)*.47+.18*Math.sin(u*3),.08+u*(1-.73*w*w)]
    },.82)
  })
  m.oval(0xffb54c,x,y+r*.33,z,r*.32,r*.18,r*.32,6)
}

export function grove(ctx:BakeContext,level:(x:number,z:number)=>number) {
  const plants=garden(ctx), bed:Bed={}, rng=random('shore/'+ctx.site.id)
  function plant(kind:'pine'|'elm'|'peach'|'hedge'|'roses'|'withered'|'rock',x:number,z:number,size:number,yaw:number) {
    const y=level(x,z)
    if(kind==='elm') plants.add(size>1.1?'umbrella':'elm',x,y,z,yaw,size*.62)
    else if(kind==='pine') plants.add('cypress',x,y,z,yaw,size*1.25)
    else if(kind==='hedge') plants.add('hawthorn',x,y,z,yaw,size)
    else if(kind==='roses') plants.add('rosebush',x,y,z,yaw,size)
    else if(kind==='rock') {
      const name=pick(boulders,rng)
      drop(bed,name,seat(name,x,y,z,size*1.25,rng))
    } else plants.add(kind,x,y,z,yaw,size)
  }
  function bake() {
    plants.bake()
    scatter(ctx,bed,{prefix:'shore-',cellSize:120,tint:.86})
  }
  return {plant,add:plants.add,bake}
}
