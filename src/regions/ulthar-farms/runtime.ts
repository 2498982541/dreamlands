import type { Attach } from '../../core/site.ts'
import { attachLife } from '../../life/index.ts'
import { attachGarden, beforePlants } from '../../render/extensions/flora.ts'
import { plain } from '../../render/material.ts'
import { castShadows } from '../../render/sunmap.ts'
import { hub } from '../_kit-ulthar/mill.ts'
import { floats, open } from '../_kit-ulthar/open.ts'
import { valley } from '../_kit-ulthar/paint.ts'
import { smoke } from '../_kit-ulthar/smoke.ts'
import { prism } from '../_kit-ulthar/yard.ts'

export const attach:Attach=async rt=>{
  attachGarden(rt)
  await open(rt)
  const spin:{rotation:{z:number}}[]=[], seats=floats(rt,'seats')
  for(let i=0;i<2;i++) {
    const wings=await rt.use('sails-'+i,ctx=>valley(ctx,plain(ctx))), yaw=seats[i*4+3]
    wings.position.set(seats[i*4]+hub[2]*Math.sin(yaw),seats[i*4+1]+hub[1],seats[i*4+2]+hub[2]*Math.cos(yaw))
    wings.rotation.set(0,yaw,0,'YXZ')
    rt.root.add(wings)
    spin.push(wings)
  }
  const shades=floats(rt,'shades'), blocks=[]
  for(let i=0;i+7<shades.length && shades[i+4];i+=8) blocks.push(prism(shades.subarray(i,i+8)))
  const stop=beforePlants(rt.gpu,f=>{ for(const [i,s] of spin.entries()) s.rotation.z=-f.uniforms.uTime.value/30*(.32+.07*i) })
  const stacks=floats(rt,'stacks'), chimneys=Array.from({length:stacks.length/3|0},(_,i)=>stacks.subarray(i*3,i*3+3) as unknown as number[]).filter(c=>c[1])
  const work=floats(rt,'work'), farmers=Array.from({length:6},(_,i)=>[work[i*3],work[i*3+1],work[i*3+2]] as [number,number,number])
  const done=await Promise.all([castShadows(rt,blocks),smoke(rt,chimneys),attachLife(rt,[
    ...farmers.map((p,i)=>({kind:i%3===2?'woman-with-jar' as const:'gardener' as const,action:i%2?'talk' as const:'sweep' as const,path:[p],yaw:i*1.3,awake:[6,19.5] as const})),
  ])])
  return ()=>{ stop(); for(const release of done) release() }
}
