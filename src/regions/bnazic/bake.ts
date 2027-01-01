import { build, Parts,pose } from '../_kit-west/model.ts'
import { sides } from '../_kit-west/plan.ts'
export { inputs } from '../_kit-west/model.ts'

const bone=0xeaddb9, ivory=0xffefcd
export const bake=build(b=>{
  const rib=new Parts(), places=[]
  for(const s of sides) for(let i=0;i<7;i++) {
    const a=i*Math.PI/7
    const joint=(t:number)=>[s*1.1*Math.sin(t),1.59+1.63*Math.cos(t),0] as const
    rib.rod(i<3?ivory:bone,joint(a),joint(a+.45),.106,.083,5)
  }
  let tail:[number,number,number]=[0,0,0]
  for(let k=-4;k<=5;k++) {
    const x=-3+.99*Math.sin(k*1.13),z=-k*9,s=.81+.34*b.rng()
    const p=new Parts()
    for(let i=-4;i<=4;i++) {
      const scale=s*(1-.011*i*i)
      places.push(pose(x,0,z+i*.43,0,scale))
      p.oval(bone,0,3.19*(scale/s),i*.43/s,.22,.22,.34,6)
    }
    p.rod(bone,[0,2.12,-1.7],[0,2.92,-2.42],.17,.13)
    p.rod(bone,[0,2.92,-2.42],[0,4.24,-2.66],.14,.1)
    p.oval(ivory,0,4.26,-2.89,.29,.39,.53)
    p.rod(ivory,[0,4.24,-3],[0,4,-3.8],.31,.155)
    for(const side of sides) {
      p.oval(0x543825,side*.276,4.38,-2.93,.041,.142,.149,7)
      p.rod(bone,[side*.15,4.02,-3],[side*.07,3.81,-3.76],.08,.05)
    }
    b.join(p,pose(x,0,z,0,s))
    for(const j of sides) b.solid.box(bone,x+j*.89*s,-.1,z,.22,1.98*s,3.1)
    if(k!==-4) {
      const middle=[(tail[0]+x)/2,.8,z+3.8] as const
      const end=[x,2.2*s,z+1.7]
      const strand=(t:number)=>tail.map((n,k)=>n*(1-t)**2+2*middle[k]*t*(1-t)+end[k]*t*t) as [number,number,number]
      for(let j=0;j<6;j++) b.rod(0x73432a,strand(j/6),strand((j+1)/6),.05,.05,5)
    }
    tail=[x,4*s,z-3*s]
    b.horizon.oval(ivory,x,1.53,z,1.05,1.57,2.16,6)
    b.horizon.rod(ivory,[x,2,z-1],[x,4.46,z-3],.32)
  }
  b.repeat('ribs',rib,places)
})
