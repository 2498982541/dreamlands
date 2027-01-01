import { Vector3, type Matrix4 } from 'three'
import { boulders, drop, pick, scatter, seat, slabs, stones, type Bed } from '../_kit-rock/rocks.ts'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { route } from '../../routes/koth/route.ts'
import { pose, Relief, tau } from '../pnath/relief.ts'

const {sin,cos,PI}=Math

// Splinters of the yard-high steps along both sides of the worn way.
export function rubble(ctx:BakeContext,prefix:string,places:Matrix4[]) {
  const bed:Bed={},rng=random(prefix)
  for(const {elements:m} of places) {
    const name=pick([...boulders,...slabs,...stones],rng)
    drop(bed,name,seat(name,m[12],m[13]-.02,m[14],Math.hypot(m[0],m[2])*1.1,rng))
  }
  scatter(ctx,bed,{prefix,cellSize:40,solid:99})
}

// Follow the last Hermite span in metres. Its pitch changes on the way up.
// The original travelling ramp remains the contact surface across the seam.
export function flight(ctx:BakeContext) {
  const span=route.segments[0].spans.at(-1)!
  const p=new Vector3(),forward=new Vector3()
  const at=(d:number)=>{
    span.at(d,p,forward)
    return p.sub(span.a).add(origin)
  }
  const origin=new Vector3(0,33.05,-36)
  const rng=random('great stair in the darkness')
  const ramp=new Relief(),shaft=new Relief()
  const tread=new Relief(),arch=new Relief()
  const length=span.length-24
  ramp.grid(13,536,(u,v)=>{
    const {y,z}=at(2+v*(length-2))
    const x=u*7.33-1.86
    const chip=Math.min(1,Math.max(0,Math.abs(x)-.97))
    return [x,y+.18*chip*sin(316*v+x)*cos(97*v-3*x),z]
  },.62)
  ramp.instances(ctx,'worn-rubble',[pose(0,0,0)],5)
  shaft.grid(32,242,(u,v)=>{
    const {y,z}=at(v*length)
    const a=(u-.125)*PI/.75,t=Math.max(0,Math.min(PI,a))
    const r=8.2+1.35*sin(39*v)**2+.43*sin(9*t+71*v)*sin(42*v)
    return [-2.52+r*cos(t),y+12+6.8*sin(t)-36*Math.abs(a-t),z]
  },.27)
  shaft.instances(ctx,'vault-basalt',[pose(0,0,0)],5)
  const treads=[],arches=[],talus=[]
  const n=Math.round((at(length).y-34.25)/.9)
  const pitch=(length-2)/n
  for(let i=0;i<n;i++){
    const d=2+i*pitch
    const {y,z}=at(d)
    const next=at(d+pitch)
    const chip=.49*rng()
    treads.push(pose(-1.86-chip,y,z,0,1+.24*rng(),next.y-y,z-next.z))
    if(!(i%11)) arches.push(pose(0,y,z))
    for(let k=0;k<3;k++){
      const x=k?4.9-rng()*1.6:-1.86+rng()*.51
      talus.push(pose(x,y,z,rng()*tau,.37+rng()*.41,.24+rng()*.66,.4+rng()*.51))
    }
  }
  tread.block(-4.96,-.61,-.53,10.04,1.61,1.09,.11,.52)
  tread.block(-4.96,.73,-.12,10.13,.24,.37,.078,.83)
  tread.instances(ctx,'giant-treads',treads,1,54)
  arch.tube(Array.from({length:30},(_,i)=>{
    const a=(i-1)*PI/27,t=Math.max(0,Math.min(PI,a))
    return [-2.52+8.13*cos(t),12+6.8*sin(t)-122*Math.abs(a-t),0] as const
  }),.62,9,.52)
  arch.instances(ctx,'arch-ribs',arches,1,68)
  rubble(ctx,'stair-scree-',talus)
}
