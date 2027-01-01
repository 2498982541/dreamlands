import type { Attach } from '../../core/site.ts'
import type { Group as Life } from '../../life/data.ts'
import { attachLife } from '../../life/index.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { floats } from '../_kit-ulthar/open.ts'
import { smoke } from '../_kit-ulthar/smoke.ts'
import { stream } from '../sunset-city/air.ts'
import { wide } from '../sunset-city/plan.ts'
import { evening, interior } from '../sunset-city/paint.ts'

const birds=(x:number,y:number,z:number,r:number,count:number,kind:'gull'|'raven',phase=0):Life=>({kind,action:'glide',count,phase,
  path:Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),y+5*Math.sin(i*1.9),z+r*.6*Math.sin(i*Math.PI/6)] as [number,number,number])})
export const attach:Attach=async rt=>{
  attachGarden(rt)
  const paint:MaterialFactory=ctx=>interior(ctx,plain(ctx))
  const day:MaterialFactory=ctx=>evening(ctx,plain(ctx))
  const [room,...land]=await Promise.all([rt.use('room',paint),rt.use('river',stream),rt.use('ground',day),rt.use('state-shore',day)])
  for(const g of land) g.scale.setScalar(wide)
  rt.root.add(room,...land)
  const list=floats(rt,'hearths'),hearths:number[][]=[]
  for(let i=0;i+3<list.length&&list[i+3];i+=4) hearths.push([list[i],list[i+1],list[i+2]])
  const off=await Promise.all([smoke(rt,hearths),attachLife(rt,[
    birds(-8,3,-46,19,5,'gull'),birds(26,7,-88,34,6,'gull',.4),birds(-30,-2,-120,40,6,'gull',.7),birds(6,-3,-30,11,3,'raven',.2)])])
  return ()=>{ off.forEach(stop=>stop()); for(const g of [room,...land]) g.removeFromParent() }
}
