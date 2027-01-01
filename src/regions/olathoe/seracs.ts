import type { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { Paint } from '../hatheg-kla/paint.ts'
import { pose, shade, shell, sides, Stone, tau, white } from './stone.ts'

export const inputs=['src/regions/olathoe/{seracs,stone}.ts','src/regions/celephais/kit/model.ts',
  'src/regions/hatheg-kla/{ground,paint}.ts','build/world-patches.json']

export function seracs(ctx:BakeContext,bed:(x:number,z:number)=>number,rift:(z:number)=>number,ice:boolean) {
  const rng=random(ctx.site.id+' rime')
  const proxy=new Paint(),mass=new Stone('talus'),mats:Matrix4[]=[]
  for(const s of sides) for(let j=0;j<54;j++) {
    const z=(j-27)*6.35
    const y=ice?1:1.37
    const distance=(j%3===0?36:11)+rng()*13
    const x=rift(z)+s*distance
    const height=y*(8+14*rng()+.43*distance+9*Math.sin(z*.044))
    const r=4+rng()*6
    const yaw=-s*Math.PI/2+(rng()-.5)*1.39
    const h=bed(x,z)
    const slab=pose(x,h,z,yaw,r,height,r*(.49+.61*rng()))
    slab.elements[4]=s*height*(.01+.22*rng())
    slab.elements[6]=height*(rng()-.5)*.37
    mats.push(slab)
    mass.at(x,h,z,yaw,()=>{
      mass.lathe([[-r*2,r*.93],[height*.74,r*.72],[height,r*.4],[height*.98,0]],8)
    })
    if(j%2===0) proxy.rod([x,h-14,z],[x,h+height,z],r,.39*r,ice?0xb7c7de:0x605969,5)
  }
  const stone=new Stone('striae')
  const ledges=[-1.6,.04,.16,.53,.69,.85,1]
  const widths=[1.21,1.14,.93,.82,.68,.61,.42]
  const pigments=ice?[0x34415a,0x657892,0x8f9eb8,0x617c9b,0x9eb4cd,0xdce1f1]:
    [0x303043,0x555165,0x797481,0x4f4e64,0x99939c,0xdddce2]
  for(let i=0;i<6;i++) {
    const n=ice?7:13
    const section=(j:number,a:number)=>{
      const r=(.93+.22*Math.cos(5*a+.36*j)+.147*Math.cos(3*a))*widths[j]
      return [r*Math.sin(a)-.31*ledges[j],ledges[j]*(1+.14*Math.cos(2*a)+.067*Math.sin(7*a)),
        r*Math.cos(a)+.26*ledges[j]] as const
    }
    for(let k=0;k<n;k++) {
      const a=tau*k/n,b=tau*(k+1)/n
      stone.face(section(i,a),section(i,b),section(i+1,b),section(i+1,a),pigments[i])
      if(i===5) stone.face(section(6,a),section(6,b),[-.34,1.097,.26],[-.34,1.097,.26],k%2?white:shell)
    }
  }
  const name=ctx.site.owns[ctx.site.id]
  ctx.mesh({name,geometry:stone.geometry(),position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:118})
  ctx.place(name,mats)
  ctx.collider('ice-cliffs',mass.geometry())
  ctx.silhouette(proxy.surface('chasm'))
}

export function splinters(ctx:BakeContext,bed:(x:number,z:number)=>number) {
  const rng=random(ctx.site.id+' needles')
  const shards=new Stone('shattered')
  shards.patch(shade,6,3,(u,v)=>{
    const a=tau*u,r=.63*(1-v)
    return [r*Math.sin(a)-.31*v,v*1.4-.52,r*Math.cos(a)]
  },0xb5bed1)
  const matrices=Array.from({length:380},()=>{
    const x=(rng()-.5)*156,z=(rng()-.5)*198
    return pose(x,bed(x,z),z,rng()*tau,.48*rng()+.12,.14+.23*rng(),.43)
  })
  ctx.mesh({name:'shards',geometry:shards.geometry(),position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:79})
  ctx.place('shards',matrices)
}
