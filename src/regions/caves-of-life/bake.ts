import { build,pose,type P } from '../_kit-middle/model.ts'
import { sides,pi } from '../_kit-middle/plan.ts'
import { Mass,Talus,inputs as rocks } from '../_kit-rock/mass.ts'
import { grottoes } from './site.ts'
import {inputs as middle} from '../_kit-middle/model.ts'
export const inputs=[...middle,...rocks]
const white=0xede5d8,pearl=0xd9f3cd
export const bake=build(w=>{
  const vault=new Mass(),collider=new Mass(),shingle=new Talus(w.rand,()=>0)
  for(const [x,h,r] of grottoes) {
    const wall=(u:number,v:number,d:number):P=>{
      const a=pi*u,s=Math.sin(a),c=Math.cos(a)
      const ledge=.36*Math.sin(7*a+.49*Math.sin(9*v)+x)+.15*Math.cos(17*a+5*v)
      const flute=.62*Math.abs(Math.sin(8*v+1.7*c+x))+.28*Math.sin(17*v+6*a)
      const reach=1.16*Math.cos(5*a+v*6)+.55*Math.cos(a*13-x)
      return [x+(r+ledge+flute+d)*c+.49*Math.sin(7*v),
        -2.1+(h+ledge+2.6+1.11*d)*s**.74-.54*flute,9-29*v+reach+1.3*Math.sin(d*.8)]
    }
    vault.patch(50,22,(u,v)=>wall(u,v,0))
    vault.patch(50,11,(u,v)=>wall(1-u,v,3.84))
    vault.patch(50,6,(u,v)=>wall(1-u,0,3.84*v))
    collider.patch(20,9,(u,v)=>wall(u,v,0))
    const back=(u:number,v:number):P=>[x+(u-.5)*(r*2+2),v*(h+4)-2,
      -16+.8*Math.sin(u*16+v*3)+.25*Math.cos(u*31-v*4)+.13*Math.sin(v*41+u*13)]
    vault.patch(24,15,back)
    collider.patch(12,5,back)
    const pool=w.part('pool-onyx')
    pool.patch(0x70857d,5,47,(u,v)=>{
      const a=v*pi*2
      const [y,d]=[[-.36,4.58],[.07,4.26],[.16,4.13],[.17,4.01],[.14,3.96],[.02,3.79]][Math.round(u*5)]
      const r=d+.14*Math.sin(5*a+x)+.09*Math.sin(13*a)
      return [x+r*Math.sin(a),y+.038*Math.sin(9*a),-6-r*Math.cos(a)]
    })
    w.distant.at(pose(x,0,0),()=>w.distant.turn(white,0,-12,[[-1,r+4],[h,r+4],[h+15,r],[h+16,0]],9))
  }
  for(let i=0;i<10;i++) {
    const x=-49+i*10.85,z=-15+w.rand()*9
    const [,h]=grottoes.reduce((l,r)=>Math.abs(l[0]-x)<Math.abs(r[0]-x)?l:r)
    const y=h+11, height=13+7*w.rand()
    vault.spur(x,y,z,6+4*w.rand(),height,9,.36*Math.sin(x),x,14)
  }
  for(const x of [-35,-11,12,35]) for(let i=0;i<2;i++) {
    const z=9.2-i*11.1, h=17+w.rand()*13
    vault.spur(x,1,z,2.4+w.rand()*.86,h,5.24,.47*Math.sin(x),z)
    w.solid(x,-1,z,4,h,5)
    for(let j=0;j<3;j++) shingle.stone(x+3*w.rand()-1.5,z+3.91+w.rand(),.16+.78*w.rand())
  }
  vault.emit(w.ctx,'vault-chalk',2)
  w.ctx.collider('vault',collider.geometry())
  shingle.emit(w.ctx)
  w.effect('spring-water',f=>{
    for(const [x] of grottoes) {
      f.turn(0x72c9a8,x,-6,[[.087,4.32],[.09,2.37],[.092,0]],52)
      for(let i=0;i<6;i++) {
        const a=i*2.4,r=2.74+.87*w.rand()
        f.oval(0xb3ffd1,x+r*Math.sin(a),.115,-6+r*Math.cos(a),.26,.021,.19,7)
      }
    }
  })
  w.effect('chrysalis',f=>{
    f.oval(0x8bcfb5,0,.47,0,1.39,.71,.87,20)
    f.oval(pearl,.91,.66,.34,.57,.47,.51,18)
    for(let i=0;i<8;i++) {
      const x=-1.11+i*.21
      f.tube(i%2?0xb5dfba:pearl,[[x+.17,.26,-.8],[x-.15,.86,-.61],[x,1.18,.03],[x+.26,.86,.64],[x+.84,.31,.77]],t=>.16-.071*t,8)
    }
    for(const k of sides) f.tube(pearl,[[1.19,.83,.14],[1.41,.71,.67],[1.18,.54,.92],[.64,.44,.94],[.22,.32,.87*k]],t=>.122-.087*t)
  })
  w.effect('warm-mist',m=>{
    for(let i=0;i<26;i++) {
      const x=grottoes[i%3][0]+w.rand()*7-3.5,z=w.rand()*24-11,a=i*1.73
      const height=.72+w.rand()*1.24
      m.patch((u,v)=>Math.round(255*Math.sin(pi*u)*Math.sin(pi*v))*0x010101,12,5,(u,v)=>{
        const d=12*u-6,b=1.37*Math.sin(d+z)-.64*v
        return [x+d*Math.cos(a)-b*Math.sin(a),height*v*(.81+.19*Math.sin(11*u+z))-.24,
          z+d*Math.sin(a)+b*Math.cos(a)]
      })
    }
  })
  w.effect('fronds',m=>{
    for(let j=0;j<9;j++) {
      const a=2.4*j,h=1.7+w.rand()*1.68
      const point=(t:number,d=0):P=>[1.86*t*Math.sin(a)+d*Math.cos(a),h*(1.73*t-1.04*t*t)-.06,1.86*t*Math.cos(a)-d*Math.sin(a)]
      m.tube(0x729539,Array.from({length:11},(_,j)=>point(j*.1)),t=>.047-.026*t,5)
      for(let i=1;i<11;i++) for(const k of sides)
        m.patch(i%2?0x4a8a51:0x7da746,2,1,(u,v)=>point(.084*i+.11*u+v*.056*(1-u),k*.42*u*(1.26-i*.083)))
    }
  })
})
