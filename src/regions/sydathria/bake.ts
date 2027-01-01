import { garden } from '../../flora/index.ts'
import { build,grid } from '../_kit-west/model.ts'
import { polar,tau } from '../_kit-west/plan.ts'
import { BufferGeometry, Float32BufferAttribute, Matrix4 } from 'three'
export { inputs } from '../_kit-west/model.ts'

import { breadth, reach } from './shade.ts'

const rust=0xa44924, bark=0x68422d, stone=0xd5af70
export const bake=build(b=>{
  const trees=garden(b.ctx), noon:[x:number,z:number,size:number,seed:number][]=[]
  for(let j=0;j<5;j++) {
    const n=10+5*j
    for(let i=0;i<n;i++) {
      const a=(i+.5)*tau/n+.018*b.rng()
      const r=15+j*9+b.rng()*1.6
      const [x,,z]=polar(r,a)
      if(Math.abs(x)<3.7 || Math.abs(z)<3.3) continue
      const size=.79+b.rng()*.57
      trees.add(j%2?'spice':'nut',x,-.05,z,b.rng()*tau,size)
      noon.push([x,z,size,b.rng()])
      if(j%2===0 && i%2) b.horizon.oval(rust,x,3.85*size,z,2.56,3.2,2.47,5)
    }
  }
  trees.bake()
  // The second shadow of every tree lies towards the well. The chart runs across it and along it.
  const at:number[]=[], chart:number[]=[], own:number[]=[], way:number[]=[], index:number[]=[]
  for(const [x,z,size,seed] of noon) {
    const r=Math.hypot(x,z), u=-x/r, v=-z/r, k=at.length/3
    for(const [side,along] of [[-1,0],[1,0],[1,1],[-1,1]]) {
      at.push(x+size*(u*along*reach+v*side*breadth),.05,z+size*(v*along*reach-u*side*breadth))
      chart.push(side,along)
      own.push(size,seed)
      way.push(u,0,v,0)
    }
    index.push(k,k+2,k+1,k,k+3,k+2)
  }
  const shade=new BufferGeometry().setIndex(index)
  for(const [name,data,n] of [['position',at,3],['strokeUv',chart,2],['uv',own,2],['flow',way,4],['normal',at.map((_,i)=>i%3===1 ? 1 : 0),3]] as const)
    shade.setAttribute(name,new Float32BufferAttribute(data,n))
  b.ctx.mesh({name:'noon-shade',geometry:shade,position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true})
  b.ctx.place('noon-shade',[new Matrix4()])
  const well=b.turn(stone,0,0,0,[[2,-.31],[2,.2],[1.89,.3],[1.89,.93],[2,1.03],[2,1.21],[1.37,1.21],[1.37,.09]],24)
  b.solid.add(stone,well.clone())
  b.post(0x284644,0,.045,0,1.43,.11,1.43,24)
  for(let j=0;j<8;j++) {
    const [x,,z]=polar(5.23,(j+.5)*tau/8)
    b.turn(bark,x,0,z,[[.59,-.23],[.59,.39],[.36,.45],[.24,4.61],[.61,5.06],[.62,5.35]],8)
    b.solid.post(bark,x,0,z,.37,5)
  }
  for(const [y,r,h] of [[5,7,4.7],[8,4,4.1],[11,2.4,4.4]]) {
    b.add(rust,grid(48,5,(u,v)=>{
      const a=tau*u
      return polar(r*(1-v)+.23*v,a,y+h*v*v+.37*Math.cos(a*8)*(1-v))
    }))
    b.post(rust,0,y,0,1.73,h,.17,12)
    b.post(bark,0,y-.23,0,r-.25,.49,r,16)
    b.ring(0xe8af56,0,y+.26,0,r-.13,.166,32)
  }
  b.rod(bark,[-4,4.44,0],[4,4.44,0],.19)
  b.post(bark,.66,1,0,.046,3.4)
  b.post(0x995335,.66,.6,0,.34,.68,.46)
  b.horizon.post(rust,0,2,0,6.5,13,.32,7)
},[[stone],[rust],[bark,0x995335],[0xe8af56],[0x284644]])
