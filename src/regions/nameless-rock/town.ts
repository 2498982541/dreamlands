import { Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import type { BakeContext } from '../../core/site.ts'
import { pose, sides, Stone, type Point } from '../sarkomand/masonry.ts'
import { hall, lookout, town } from './site.ts'

export const levels=[1.25,8.45,15.65,hall,46.75,72,96]
const townFloor='architecture-flagstones-ledge'
const dwelling=(k:number)=>k?town+'-'+k:town

function house(ctx:BakeContext,k:number,group:Matrix4[]) {
  const wall=new Stone(),trim=new Stone(),shut=new Stone()
  const w=4.67,d=4.17,h=5.68+k*.76,lintel=3.08+k*.15
  const row=(y:number,t:number):Vec3[]=>{
    const a=w+t,b=d+t
    return [[1.35,b],[a-.88,b],[a,b-.86],[a,-b+.9],[a-1,-b],
      [-a+1,-b],[-a,-b+.9],[-a,b-.86],[-a+.88,b],[-1.35,b]]
      .map(([x,z])=>[x,y,z])
  }
  const shape=[row(-.44,0),row(.52,.19),row(1.89,.32),row(lintel,.19)]
  wall.strip(shape,.76,false)
  wall.strip([shape[3],row(h-.55,-.11),row(h,-.21)],.79)
  for(const s of sides) {
    trim.block(s*3.13,-.32,0,3.86,.89,d*2+.86,.72,.149)
    trim.block(s*1.51,0,4.353,.55,lintel+.11,1.21,.86,.102)
    trim.block(s*1.52,0,4.58,.77,.5,1.03,.93,.084)
    trim.block(s*1.51,lintel-.25,4.471,.69,.32,1.29,.75,.071)
  }
  trim.block(0,-.146,4.01,3.93,.31,2.24,.7,.088)
  trim.block(0,lintel-.09,4.35,4.31,.49,1.36,.82,.09)
  trim.block(0,lintel+.36,4.32,4.73,.32,1.58,.97,.081)
  shut.block(0,.044,3.54,3.28,lintel+.19,.67,.026,.095)
  trim.block(0,h-.42,0,9.65,.58,8.73,.88,.163)
  trim.block(0,h+.109,0,10.21,.41,9.46,.76,.153)
  wall.block(0,h+.47,0,9.61,.54,8.62,.75,.138)
  const crown=k%2===0?.88:1.61
  wall.block(.19,h+.93,-.36,8.17,crown,6.93,.82,.19)
  trim.block(.19,h+crown+.8,-.36,8.53,.44,7.26,.76,.163)
  if(k!==1) wall.block(-.42,h+crown+1.17,-1.21,4.78,.79,3.61,.78,.117)
  wall.emit(ctx,dwelling(k),group,182)
  trim.emit(ctx,'architecture-trim-jambs-'+k,group,182)
  shut.emit(ctx,'architecture-soot-doors-'+k,group,182)
}

export function terraces(ctx:BakeContext,body:Stone,sky:Stone) {
  const floors=new Stone(),summit=new Stone(),ramp=new Stone(),rail=new Stone()
  const rng=random('blind cliff')
  const groups=Array.from({length:4},()=>[] as Matrix4[])
  function dwellingAt(x:number,y:number,z:number,yaw:number,scale=1) {
    const k=Math.floor(rng()*groups.length)
    const m=pose(x,y,z,yaw).scale(new Vector3(scale,scale*(.88+.28*rng()),scale))
    groups[k].push(m)
    body.frame=m
    body.block(0,-.34,0,9.86,7.26+k*.76,8.71)
    body.block(0,-.17,4.41,3.86,4.01,.76)
  }
  function bench(l:number,r:number,b:number,f:number,h:number,base=-7) {
    for(const g of [floors,body]){
      g.frame=new Matrix4()
      g.block((l+r)/2,base,(b+f)/2,r-l,h-base,f-b,.58,.106)
    }
  }
  function stair(x:number,y:number,z:number,a:number) {
    floors.frame=pose(x,y,z,a)
    floors.flight(body,7.82,7.2,18.4,40,-.51)
  }
  function ledge(x:number,z:number,w:number,a:number,y:number){
    const f=pose(x,0,z,a)
    for(const g of [rail,body]){
      g.frame=f
      g.block(0,y-.16,0,w,.43,.54,.64,.097)
      g.block(0,y+.86,0,w,.29,.48,.85,.077)
      g.block(0,y+.18,0,w-.23,.73,.28,.54,.06)
    }
    const n=Math.floor(w/3.51)
    for(let j=0;j<=n;j++) rail.block(w*(j/n-.5),y-.1,0,.53,1.41,.59,.84,.086)
  }
  // The existing pier continues below the high road, through a vaulted recess.
  bench(-75,75,10,64,levels[0])
  bench(-75,-5,8.95,39.6,levels[1],1.01)
  bench(5,75,8.95,39.6,levels[1],1.01)
  bench(-5.16,5.16,9,39.6,levels[1],6.36)
  floors.frame=pose(0,0,24.31)
  floors.arch(5,3.61,2.79,.69,30.65,.72)
  bench(-75,75,-25,9.6,levels[2])
  bench(-24.6,24.6,-24.78,9.6,hall,15.35)
  bench(24.52,74.91,-25,-11,hall,15.28)
  for(const s of sides) {
    stair(s*32,levels[0],58,0)
    stair(s*49,levels[1],28,0)
    stair(s*43,levels[2],4,s*Math.PI/2)
    for(const x of [12,23,42,53,64]) dwellingAt(s*x,levels[0],44.93,rng()*.058-.029,.91)
    for(const x of [8,19,30,41,59,70]) dwellingAt(s*x,levels[1],15.05,rng()*.08-.04,x===70?.89:1)
    for(const x of [51,63]) dwellingAt(s*x,levels[2],-5.32,0,.91)
    for(const x of [11,21]) dwellingAt(s*x,hall,-12.23,0,.88)
    ledge(s*14,39.17,24,0,levels[1])
    ledge(s*55,39.18,32,0,levels[1])
    ledge(s*34,9.12,19,0,levels[2])
    ledge(s*62.64,9.04,18,0,levels[2])
    ledge(s*16,9.16,14,0,hall)
  }
  // Large rises take three inclined roads, each returning at a broad landing.
  const high=(from:Point,to:Point,y:number,top:number)=>{
    const dx=from[0]-to[0],dz=from[1]-to[1]
    const length=Math.hypot(dx,dz)
    const m=pose(from[0],0,from[1],Math.atan2(dx,dz))
    for(const g of [ramp,body]){
      g.frame=m
      const a:Vec3[]=[[-5.7,y,0],[5.7,y,0],[5.7,top,-length],[-5.7,top,-length]]
      g.face(a,.61)
      g.strip([a.map(([x,,z]):Vec3=>[x,-3,z]),a],.72)
    }
    const slope=(top-y)/length
    for(const s of sides){
      const side=m.clone().multiply(pose(5.22*s,y,0))
      side.multiply(new Matrix4().makeRotationX(Math.atan(slope)))
      const d=Math.hypot(top-y,length)
      for(const g of [rail,body]){
        g.frame=side
        g.block(0,-.154,-d/2,.61,1.12,d,.75,.132)
      }
      rail.block(0,.89,-d/2,.78,.3,d,.94,.088)
    }
  }
  high([62,-25],[62,-90],hall,levels[4])
  bench(56.3,67.7,-103,-90,levels[4])
  high([56.3,-96],[-56.3,-96],levels[4],levels[5])
  bench(-68,-56.3,-103,-90,levels[5])
  high([-62,-90],[-62,-6],levels[5],96)
  for(const cut of [summit,body]){
    cut.frame=new Matrix4()
    cut.block(-23.9,89.4,0,88.1,6.6,12.1,.8,.28)
    cut.block(-23.9,88.6,0,88.7,1.4,12.67,.75,.27)
  }
  bench(-55,19,-18,-5.97,96,84)
  for(const x of [-49,-37,-25,-11,9]) dwellingAt(x,96,-11.6,0,1.07)
  ledge(-24,5.53,84,0,96)
  for(const s of sides) for(const j of [0,1,2]) {
    const z=-39-j*18
    sky.frame=pose(60*s,0,z)
    sky.turn([[9,-1],[8,18+j*9]],.81,5)
  }
  for(const [k,group] of groups.entries()) house(ctx,k,group)
  ctx.mesh({name:lookout,geometry:summit.geometry().translate(0,-96,0),position:[0,96,0],ink:0,tone:1})
  floors.emit(ctx,townFloor)
  ramp.emit(ctx,'architecture-basaltPaving')
  rail.emit(ctx,'architecture-trim-rail')
}
