import { build,pose,Shape, type P } from '../_kit-middle/model.ts'
import { sides } from '../_kit-middle/plan.ts'
import { houses } from '../_kit-middle/houses.ts'
import { debris,tufts } from '../_kit-middle/stone.ts'
import { ribs,pier,lots } from './site.ts'
export {inputs} from '../_kit-middle/model.ts'

const bone=0xd6c39e
export const bake=build(w=>{
  houses(w,'lime',lots)
  const spine=w.part('keel-bone')
  const sockets=new Shape('joint'),feet=[]
  sockets.turn(bone,0,0,[[-1,2.25],[.82,2.43],[1.74,2.06],[2.21,1.68],[2.4,1.19]],12)
  for(const [i,{z,r,h}] of ribs.entries()) {
    const c=i%2?bone:0xe4d0ae
    for(const k of sides) {
      const path=Array.from({length:25},(_,j):P=>{
        const u=j/24,t=u*1.686
        return [k*(r*(.93+.21*Math.sin(t*1.7))*Math.cos(t)+1.7*u),1+h*Math.sin(t),z+u*(i-4)*.89+1.4*Math.sin(3*u)]
      })
      const f=w.part('ribs-bone')
      f.tube(c,path,t=>1.82-1.48*t+.23*Math.sin(3*t),11)
      const [x]=path[0]
      feet.push(pose(x,0,z))
      w.solid(x,-.7,z,3.74,4.7,3.76)
      w.distant.tube(c,path.filter((_,j)=>j%6===0),t=>2.12-1.56*t,5)
    }
    spine.oval(bone,0,-.07,z,2.58,.19,3.4,16)
  }
  w.solids.push(spine.geometry())
  w.repeat('joints-bone',sockets,feet)
  const plots:P[]=[]
  for(let i=0;i<118;i++) {
    const x=(w.rand()-.5)*89,z=w.rand()*86-43
    if(Math.abs(x)>24) plots.push([x,w.ctx.site.terrain!.sample(x,z,0).height,z])
  }
  debris(w,0xa88869,plots)
  tufts(w,'sedge',plots.map(p=>pose(...p,w.rand()*6,1.68)))
  const edgings=new Shape('tooth')
  edgings.turn(bone,0,0,[[-.9,.51],[.27,.65],[1.91,.42],[2.24,.17],[2.32,0]])
  w.repeat('teeth-bone',edgings,sides.flatMap(k=>Array.from({length:12},(_,i)=>{
    const z=52+i*7.9
    return pose(5.6*k,pier.grade(z),z,.1*i,1,1.62-i*.07,1)
  })))
})
