import { bakedTerrain } from '../../../tools/world/runtime.ts'
import type { BakeContext } from '../../core/site.ts'

export function ground(ctx:BakeContext,span:number,n:number) {
  const {sample}=bakedTerrain('build/assets/world')
  const [a,b,c]=ctx.site.origin
  const sin=Math.sin(ctx.site.yaw),cos=Math.cos(ctx.site.yaw)
  const bed=(x:number,z:number)=>sample.height('surface',x*cos+z*sin+a,z*cos-x*sin+c)-b
  // Standalone views have no terrain rings.
  const data=new Float32Array(n*n)
  for(let j=0;j<n;j++) for(let i=0;i<n;i++)
    data[i+n*j]=bed(span*(2*i/(n-1)-1),span*(2*j/(n-1)-1))
  ctx.texture('relief',n,n,new Uint8Array(data.buffer))
  return bed
}
