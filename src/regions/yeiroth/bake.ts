import { build,body,pose,ramp,Shape,type P } from '../_kit-middle/model.ts'
import { Matrix4 } from 'three'
import { sides,tau } from '../_kit-middle/plan.ts'
import { debris,outcrop,tufts } from '../_kit-middle/stone.ts'
import { course } from './site.ts'
export {inputs} from '../_kit-middle/model.ts'

const stone=0xcdb998,dark=0x766956
export const bake=build(w=>{
  const stair=w.part('stair-granite'),f=w.part('piers-limestone')
  const step=new Shape('risers')
  step.block(stone,0,-.37,0,7.62,.37,.74)
  function stairBed(y:number,z:number,rise:number,run:number) {
    const m=pose(0,y+rise/2,z-run/2).multiply(new Matrix4().makeRotationX(Math.atan(rise/run)))
    w.solids.push(body(0,-.62,0,7.58,.62,Math.hypot(run,rise)).applyMatrix4(m))
    stair.at(m,()=>stair.block(dark,0,-1.22,0,7.24,1.09,Math.hypot(run,rise)))
  }
  const steps=[]
  for(let j=0;j<4;j++) {
    const y=10*j,z=course[j]
    const start:P=[0,y+.9,z-3.5],end:P=[0,y+9.1,z-23.5]
    ramp(w,'ramp-granite',stone,start,end,7.62,1.42)
    for(const k of sides) {
      const x=k*3.66
      stair.rod(dark,[x,y-.92,z],[x,y+8.87,z-28],.51,.57,8)
      w.distant.rod(stone,[x*.56,y-1,z],[x*.56,y+9,z-28],2.47,2.44,5)
      for(let i=0;i<4;i++) {
        if((i+3*j+k)%5===1||k<0&&j===2) continue
        const h=y+1.31+i*1.97,a=z-4.72-i*4.8
        const rise=.72+.53*Math.cos(i+j*3)
        f.block(dark,x,h-.63,a,.78,1.03,.86)
        f.turn(stone,x,a,[[h+.21,.51],[h+.39,.48],[h+.48,.32],[h+.52+rise,.27],[h+.64+rise,.19],[h+.68+rise,0]],7)
        w.solid(x,h-.53,a,.72,1.13+rise,.74)
      }
      const r=4.27+2*w.rand()
      for(let i=0;i<=j;i++) {
        const h=9.94*i-.98
        f.block(i%2?0xb4997d:0xaa9078,x,h,z-26.5,2.21,10.12,r,.19)
        f.block(dark,x,h+9.32,z-26.5,2.79,.68,r+.44)
      }
      f.block(stone,x,y+8.94,z-26.5,2.41,k===1&&j!==2?4.7:2.61,3.52)
      w.solid(x,-1,z-26.5,2.24,y+12.6,r)
      w.distant.box(dark,x,-1,z-26.5,2.6,y+13,r)
    }
    stairBed(y,z,.9,3.5)
    stairBed(y+9.1,z-23.5,.9,3.5)
    for(const start of [0,1]) for(let i=0;i<5;i++) {
      const zz=z-start*23.5-(i+.5)*.7,yy=y+start*9.1+(i+1)*.18
      steps.push(pose(0,yy,zz))
    }
    stair.block(stone,0,y+8.89,z-27.5,7.6,1.11,1)
    w.solid(0,y+8.89,z-27.5,7.6,1.11,1)
    f.arch(dark,0,y+4.8,z-26.5,2.66,2.7,1.61,3.49)
    w.solid(0,y+7.48,z-26.5,5.2,1.44,3.46)
  }
  w.repeat('steps-granite',step,steps)
  stair.block(stone,0,38.89,-63.24,7.62,1.11,6.52)
  w.solid(0,38.89,-63.24,7.62,1.11,6.52)
  stair.block(stone,0,39.56,-67.21,7.54,.62,1.56)
  stairBed(40,-66.28,.18,.74)
  w.solid(0,39.56,-67.48,7.54,.62,.98)
  for(const k of sides) {
    stair.turn(stone,k*3,-64,[[39.88,.74],[40.35,.74],[40.45,.58],[40.53,.46],[k>0?44.6:41.5,.41],[k>0?44.7:41.6,0]])
    w.solid(k*3,40,-64,1,k>0?4.66:1.57,1)
  }
  const far=w.part('mirage-limestone'),keep=new Shape('keep'),towers=[]
  keep.block(0xeec79c,0,-150,0,20,150,20,1.06)
  keep.block(0xefc892,0,-3.6,0,22.4,2.4,22.4,.6)
  for(const k of sides) keep.ink(1,()=>{
    const u=k*3.6,v=-9.6
    keep.face(0x604e66,[u-1.73,v-9,10.4],[u+1.73,v-9,10.4],[u+1.73,v,10.4],[u-1.73,v,10.4])
    keep.face(0x604e66,[u-1.73,v,10.4],[u+1.73,v,10.4],[u,v+3.4,10.4])
  })
  for(let i=0;i<112;i++) {
    const x=(w.rand()-.5)*372,z=-584+w.rand()*103,h=38+62*Math.cos(x*.008)**4+45*w.rand()
    const r=7+w.rand()*7
    towers.push(pose(x,h,z,0,r/10,(h+54)/150,r/10))
    if(i%4===0) far.turn(0xffe6ab,x,z,[[h-1,r],[h+5,r],[h+10,.81*r],[h+14,.41*r],[h+16,0]],8)
    else far.turn(i%2?0xb67854:0x689898,x,z,[[h-1,r],[h+.6,r*1.17],[h+6,r*.62],[h+11+30*w.rand(),0]],7)
  }
  // The spires and the keep have to rise around the same pivot on the top tread.
  w.ctx.mesh({name:'mirage-wall-limestone',geometry:keep.geometry(),ink:0,tone:1,position:[0,0,0]},
    {repeated:true,cellSize:640})
  w.ctx.place('mirage-wall-limestone',towers)
  const rubble=[],plots:P[]=[]
  for(let i=0;i<42;i++) {
    const x=sides[i%2]*(6+w.rand()*12),z=58-w.rand()*141,s=.52+w.rand()*2.71
    rubble.push(pose(x,-.23,z,i,s,s*.56,s*1.28))
    plots.push([x,0,z+2.4])
  }
  outcrop(w,'rock-sandstone',0x9e8864,rubble)
  debris(w,0xb5946d,plots,1.21)
  tufts(w,'sedge',Array.from({length:519},(_,i)=>{
    const x=sides[i%2]*(5.5+w.rand()*31),z=70-w.rand()*148
    return pose(x,w.ctx.site.terrain!.sample(x,z,0).height,z,w.rand()*tau,2.78)
  }))
})
