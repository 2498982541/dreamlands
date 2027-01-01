import { build,Parts,grid,pose } from '../_kit-west/model.ts'
import { sides,tau } from '../_kit-west/plan.ts'
import type { Vec3 } from '../../core/frames.ts'
import { Mass, Talus, inputs as rocks } from '../_kit-rock/mass.ts'
import { inputs as west } from '../_kit-west/model.ts'
export const inputs=[...west,...rocks]

const brass=0xae7533,dark=0x483736
export const bake=build(b=>{
  const range=new Mass()
  const scree=new Talus(b.rng,(x,z)=>b.ctx.site.terrain!.sample(x,z,0).height)
  const links=[],iron=new Parts()
  iron.ring(dark,0,0,0,1.13,.29,10).scale(1.52,1,1)
  iron.ring(0x694b34,0,0,0,1.13,.29,10).scale(1.52,1,1).rotateX(Math.PI/2).translate(2.5,0,0)
  for(const side of sides) {
    for(let j=0;j<5;j++) {
      const h=(side<0?[137,76,111,83,62]:[128,103,61,89,69])[j]
      const x=side*(48+j*38),z=j?19*Math.sin(j*3.8)-x*.12:0
      const foot=j?40:33
      const phase=side+j*2.37
      const shape=(u:number,t:number):Vec3=>{
        const a=u*tau, k=1-t
        const blade=Math.abs(Math.sin(3*a+.37*t+phase))+.53*Math.abs(Math.cos(7*a-.8*t+phase))
        const lip=.052*Math.sin(31*t+.9*Math.sin(3*a))+.041*Math.sin(16*a+5*t+phase)
        const r=(foot*k**.76+2.4)*(.66+.32*blade+lip)
        return [x+r*Math.sin(a)-side*(14*t+3*Math.sin(t*6)*k),
          h*t-16*k+(1.5+3*k)*Math.sin(4*a+5*t+phase)+1.8*Math.cos(7*a+phase),
          z+1.54*r*Math.cos(a)+7*Math.sin(7*t+phase)*k]
      }
      range.patch(38,20,shape)
      range.patch(38,1,(u,t)=>t?[x-side*15,h+5,z]:shape(u,1))
      b.solid.add(0,grid(20,10,shape))
      b.horizon.add(0x988b79,grid(7,3,shape))
      for(let i=0;i<3;i++) {
        const dx=side*(i-1)*.36*foot
        const dz=(i%2?-1:1)*(24+b.rng()*13)
        const w=6+6*b.rng()
        range.spur(x+dx,9,z+dz,w,h*(.3+.42*b.rng()),w*1.19,-side*.46,phase+i)
      }
    }
    const chain=(k:number):Vec3=>[side*35*k,34+ (side<0?96:88)*(.85*k+.15*k*k),0]
    const n=side<0?20:19
    for(let i=0;i<n;i++) {
      const a=chain(i/n),d=chain((i+1)/n)
      const m=pose(...a)
      m.makeRotationZ(Math.atan2(d[1]-a[1],d[0]-a[0])).setPosition(...a)
      links.push(m)
    }
    b.horizon.rod(dark,chain(0),chain(1),1.17)
    const [x,y,z]=chain(1)
    b.ring(0x473431,0,0,0,2.3,.52,14).rotateX(Math.PI/2).translate(x,y,z)
    for(let j=0;j<14;j++) {
      const z=(b.rng()-.5)*128,x=side*(10+b.rng()*9),y=scree.ground(x,z)
      range.spur(x,y,z,1.8+b.rng(),2+b.rng()*9,2.8,-side*.33,j+side,10)
      b.solid.post(0,x,y-2,z,2,6,.7,6)
    }
    for(let i=0;i<94;i++) {
      const z=(b.rng()-.5)*177
      scree.stone(side*(4+b.rng()*11),z,.083+.96*b.rng()**5)
    }
  }
  range.emit(b.ctx,'escarpment')
  scree.emit(b.ctx)
  b.repeat('links',iron,links)
  const bell=new Parts()
  bell.ring(dark,0,0,0,2.21,.58,12).rotateX(Math.PI/2)
  bell.turn(brass,0,0,0,[[9.8,-20],[10,-19.4],[8.55,-18.2],[7,-15.34],[6.2,-8],[5.72,-5.61],
    [4.41,-3.64],[2.42,-2.7],[.4,-2.61],[.4,-4.11],[4.53,-6.5],[5.4,-15],[8.6,-20],[9.8,-20]],32)
  for(const [r,y] of [[8.5,-18],[7.24,-16],[6.33,-8],[5.48,-5]]) bell.ring(0xe2a546,0,y,0,r,.29,32)
  bell.rod(dark,[0,-3,0],[0,-21,0],.47)
  bell.oval(dark,0,-21,0,1.59,2,1.59)
  b.effect('bell',bell,[0,34,0])
  b.horizon.post(brass,0,14,0,10,17,4,8)
},[[brass,0xe2a546],[dark]])
