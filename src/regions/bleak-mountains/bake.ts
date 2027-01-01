import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { build,grid,Parts } from '../_kit-west/model.ts'
import { giants,rise } from './site.ts'
import { sides } from '../_kit-west/plan.ts'
import { Mass, Talus, inputs as rocks } from '../_kit-rock/mass.ts'
import { inputs as west } from '../_kit-west/model.ts'
export const inputs=[...west,...rocks]

export const bake=build(b=>{
  const shadows=new Parts(),ridge=new Mass(),talus=new Talus(b.rng,rise)
  for(const [x,h,s] of giants) {
    for(let i=0;i<10;i++) {
      const u=x+57*(b.rng()-.5), z=-36-i*9.46+b.rng()*8, y=rise(u,z)
      const r=7+10*b.rng(), height=(.16+.29*b.rng())*h*(i<2?.62:1)
      ridge.spur(u,y-4,z,r,height,r*1.27,s*.44,u)
      b.solid.post(0,u,y-9,z,r*.91,height+6,r*.56,7)
      if(i%2===0) b.horizon.post(0x776d61,u,y-11,z,r,11+height,r*.56,6)
    }
    for(let i=0;i<42;i++) {
      const u=x+68*(b.rng()-.5),z=-4-b.rng()*32
      if(Math.abs(u)>5) talus.stone(u,z,.09+1.67*b.rng()**3)
    }
    const shade=(u:number,v:number)=>[x+u*68-34+s*v*9,.072,-14+v*(h+21)] as const
    shadows.add(0x353b4b,grid(1,1,shade))
  }
  ridge.emit(b.ctx,'escarpment')
  talus.emit(b.ctx)
  b.effect('stride',shadows)
  const breath=new Parts()
  breath.oval(0xb1d6e4,0,0,0,.17,.115,.27,7)
  breath.oval(0xd2e8ed,.056,.083,.24,.14,.11,.18,7)
  b.effect('cold',breath)
  const lintel=(x:number,y:number,w:number,h:number,d:number,angle:number)=>{
    b.add(0x817969,new RoundedBoxGeometry(w,h,d,1,.19).rotateY(angle).translate(x,y+h*.5,0))
    b.solid.box(0,x,y,0,w,h,d,angle)
  }
  for(const k of sides) {
    for(let i=0;i<4;i++) {
      const x=k*(5.3-.45*i)
      lintel(x,2*i-.56,3.36,2.62,4.3,.084*i*k)
    }
    b.horizon.box(0x79705e,k*4.48,-.5,0,3,8,4)
  }
  lintel(0,7.57,13.2,2.02,5.33,.072)
  b.horizon.box(0x665e52,0,7.57,0,13,2,5)
})
