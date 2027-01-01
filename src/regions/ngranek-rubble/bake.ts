import { BufferGeometry, Float32BufferAttribute, Matrix4 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import { grid } from '../_kit-west/model.ts'
import { boulders, drop, pick, scatter, seat, slabs, stones, type Bed } from '../_kit-rock/rocks.ts'

export const inputs=['src/regions/_kit-west/model.ts','src/regions/_kit-rock/rocks.ts','build/world-patches.json']
const zero: Vec3=[0,0,0]

export const bake: Bake = async ctx => {
  const rng=random('fallen from Ngranek'), [ox,oy,oz]=ctx.site.origin
  const {sample}=bakedTerrain('build/assets/world')
  const bed=(x: number,z: number) => sample.height('underworld',x+ox,z+oz)-oy
  // A cone with its lee side worn down, so that one can climb it.
  const heap=(x: number,z: number) => {
    const r=Math.hypot(x+9,z+8), a=Math.atan2(z,x)
    return Math.max(0,19-r*(.46+.09*Math.sin(a*3+1)+.05*Math.sin(a*7)))
  }
  const height=(x:number,z:number)=>bed(x,z)+heap(x,z)-.15+.14*Math.sin(2.6*x+.4*z)*Math.cos(1.72*z)
  const mound=(n:number)=>grid(n,n,(u,v)=>{
    const x=110*(u-.5)-9,z=110*(.5-v)-8
    return [x,height(x,z)-Math.max(0,.9-heap(x,z)),z]
  })
  const body=mound(100)
  ctx.mesh({name:'heap',geometry:body,position:zero,ink:0,tone:.91})
  ctx.collider('heap',body)
  ctx.silhouette({name:'far-heap',geometry:mound(24),position:zero,ink:0,tone:.75})
  const fragments:Bed={}
  for(let i=0;i<1420;i++) {
    const a=rng()*6.283,r=7+52*rng()**1.23,x=r*Math.cos(a)-9,z=r*Math.sin(a)-8
    const w=.12+(r<35?2.5:.85)*rng()**5
    if(Math.abs(x-z)<2+w && x> -9 || Math.hypot(x,z)<3+w) continue
    const name=pick(w<.6?stones:rng()<.48?slabs:boulders,rng)
    drop(fragments,name,seat(name,x,height(x,z)-.12*w,z,w,rng))
  }
  scatter(ctx,fragments,{prefix:'fallen-',cellSize:37,solid:.75,tint:.88})
  // Veils of dust: tall sheets through one axis, moved and dissolved in the shader. They
  // part a little on the way down and spread where they strike the heap.
  const veil: BufferGeometry[]=[]
  for (let k=0; k<16; k++) {
    const a=k/16*3.1416+.2*rng(), off=2.6*(rng()-.5), c=Math.cos(a), s=Math.sin(a), w=3.2+5.5*rng(), seed=rng()
    const y=bed(-9,-8)+heap(-9,-8)-1.5, top=y+118+60*rng()
    const g=grid(4,12,(u,v)=>{
      const half=w*(.42+.58*(1-v)**.6)+3.6*Math.exp(-v*26)
      return [-9+(u*2-1)*half*c-off*s,y+(top-y)*v,-8+(u*2-1)*half*s+off*c]
    })
    const n=g.attributes.position.count
    g.setAttribute('uv',new Float32BufferAttribute(Array.from({length:n},(_,i)=>[(i%5)/4,Math.floor(i/5)/12]).flat(),2))
    g.setAttribute('color',new Float32BufferAttribute(Array.from({length:n},()=>[seed,.5,.5]).flat(),3))
    veil.push(g)
  }
  ctx.mesh({name:'dust',geometry:mergeGeometries(veil),position:zero,ink:1,tone:1},{repeated:true,authored:true})
  ctx.place('dust',[new Matrix4()])
}
