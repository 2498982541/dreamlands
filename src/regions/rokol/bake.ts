import { build, grid, Parts, pose } from '../_kit-west/model.ts'
import { tau, sides } from '../_kit-west/plan.ts'
import { places, angle } from './site.ts'
export { inputs } from '../_kit-west/model.ts'

const stone=0xeedec5, edge=0xcdb693
function pavilion(cloth:boolean) {
  const p=new Parts(), c=cloth?0xc95a32:stone, trim=cloth?0xffc164:edge
  const fold=(a:number)=>.21*Math.cos(a*12)
  for(let i=0;i<12;i++) {
    const a=tau*(i+.5)/12
    const panel=(u:number,v:number)=>{
      const t=a+tau*u/12
      const r=(5+fold(t))*(1-v)+.18*v
      return [Math.sin(t)*r,3.55+4*v*v+.31*Math.cos(t*12)*(1-v),Math.cos(t)*r] as const
    }
    const roof=grid(6,6,panel)
    p.add(i%3===0 && cloth?0xde8241:c,roof)
    const inner=grid(6,6,(u,v)=>{
      const [x,y,z]=panel(1-u,v)
      return [x,y-.15,z]
    })
    p.add(cloth?0xea973e:edge,inner)
    p.add(trim,grid(6,1,(u,v)=>{
      const [x,y,z]=panel(u,0)
      return [x,y-.44*(1-v),z]
    }))
    if(i!==5 && i!==11) {
      const wall=(u:number,v:number)=>{
        const t=angle(i)*(1-u)+angle(i+1)*u
        const r=4.37+.12*Math.cos(t*36)+.3*(1-v)**2
        return [Math.sin(t)*r,-.35+4.3*v,Math.cos(t)*r] as const
      }
      p.add(c,grid(10,3,wall))
      p.add(cloth?0xba5122:edge,grid(10,3,(u,v)=>{
        const [x,y,z]=wall(1-u,v)
        return [.966*x,y,.966*z]
      }))
    }
    const x=Math.sin(a),z=Math.cos(a)
    p.post(trim,4.25*Math.sin(angle(i)),-.3,4.25*Math.cos(angle(i)),.12,4.8)
    if(Math.abs(x)>.35) {
      p.rod(trim,[x*5,3.35,z*5],[x*7.6,.12,z*7.6],.068)
      p.post(trim,x*7.6,-.2,z*7.6,.14,.68)
    }
  }
  p.post(trim,0,7.27,0,.32,1.8,.05)
  p.oval(trim,0,7.85,0,.37,.52,.37)
  return p
}

export const bake=build(b=>{
  const marble=[]
  for(const [i,[x,z,s,a]] of places.entries()) {
    const m=pose(x,0,z,a,s)
    if(i) marble.push(m)
    const wall=new Parts()
    for(let j=0;j<12;j++) if(j%6!==5) {
      const t=(angle(j)+angle(j+1))/2
      wall.box(stone,4.3*Math.sin(t),-.4,4.3*Math.cos(t),8.6*Math.tan(t-angle(j)),4,.38,t)
    }
    b.solid.join(wall,m)
    b.horizon.post(i?stone:0xbc4926,x,-2,z,4.7*s,2+5*s,4.25*s,8)
    b.horizon.post(i?stone:0xda6731,x,3.5*s,z,5.1*s,4.6*s,.13,8)
  }
  b.repeat('marble',pavilion(false),marble)
  b.effect('canvas',pavilion(true))
  const lamps=new Parts()
  for(let i=0;i<7;i++) {
    const a=tau*i/7
    b.post(0x672f1d,.31*Math.sin(a),2.59,.31*Math.cos(a),.029,.5)
  }
  b.post(0x673d31,0,2.96,0,.055,4.52)
  b.turn(0xb16a2b,0,2.48,0,[[0,0],[.46,.1],[.25,.23],[.25,.57],[.46,.6],[.09,.81],[0,.85]])
  lamps.oval(0xef8432,0,2.88,0,.34,.36,.34,12)
  b.effect('wick',lamps)
  for(const s of sides) for(let i=0;i<4;i++) {
    const x=s*(2.55+b.rng()*.28), z=i*1.12-1.8
    b.oval(i%2?0x854532:0xb88a52,x,.41,z,.89,.47,.51,12)
    for(const d of sides) b.add(0xffd693,grid(1,10,(u,v)=>[x+d*.52+.068*u,.41+.402*Math.sin(tau*v),z+.436*Math.cos(tau*v)]))
  }
  b.box(0x973f30,0,.02,0,3.6,.045,7.5)
  for(const s of sides) b.box(0xd99545,1.52*s,.065,0,.19,.018,7.48)
})
