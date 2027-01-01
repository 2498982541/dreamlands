import type { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import type { Yield } from '../_kit-ulthar/house.ts'
import { prism } from '../_kit-ulthar/yard.ts'
import { part } from '../_kit-ulthar/parts.ts'
import { pose,type Body } from './stone.ts'

// Keep Ulthar's joinery sockets, roof hulls and material codes.
export function market(ctx:BakeContext,body:Body) {
  const places=new Map<string,Matrix4[]>()
  const out:Yield={
    put(name,m) {
      if(!places.has(name)) places.set(name,[])
      places.get(name)!.push(m)
    },
    solid:(m,x,y,z,w,h,d)=>body.box(x,y,z,w,h,d,m),
    roof:(m,x,y,z,half,rise,length,along)=>body.add(prism([x,y,z,along?0:Math.PI/2,half,rise,length,-.1]),m),
    perch(){},
  }
  function put(name:string,x:number,y:number,z:number,a=0) {
    out.put(name,pose(x,y,z,a))
  }
  function bake() {
    for(const [name,list] of places) {
      ctx.mesh({name,position:[0,0,0],geometry:part(name),ink:0,tone:1},{repeated:true,cellSize:99})
      ctx.place(name,list)
    }
  }
  return {out,put,bake}
}
