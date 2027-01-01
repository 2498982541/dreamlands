import type { Bake } from '../../core/site.ts'
import { Form, pose, sides, emit, repeat, horizon, type P } from '../_kit-coast/form.ts'
import { grove } from '../_kit-coast/grove.ts'
import { level, gardens, flights } from './site.ts'

export const inputs=['src/regions/_kit-coast/*.ts']
const milk=0xfff8ee,sun=0xffdfad,blue=0x8287a9,pearl=0xe5dbe2

function temple() {
  const hall=new Form('trident'), detail=new Form('veins'), body=new Form('columns')
  hall.box(0xbaaeb4,0,-1.6,0,32,1.69,23)
  body.box(0,0,-1.6,0,32,1.69,23)
  for(const x of [-13.5,-4.5,4.5,13.5]) for(const z of [-9,0,9]) {
    if(!z && Math.abs(x)<10) continue
    hall.turn(pearl,x,z,[[.07,1.22],[.7,1.22],[1.1,.91],[2,.74],[9,.65],[10,.74]],9)
    body.rod(0,[x,0,z],[x,13.8,z],.95,.65,8)
    body.box(0,x,.09,z,2.62,.21,2.62)
    body.turn(0,x,z,[[.09,1.34],[1.02,1.34],[1.21,.95]],12)
    for(const s of sides) {
      const arch=(d:number):P[]=>Array.from({length:8},(_,i)=>{
        const t=i/7
        return [x+s*(d+2.32*(1-(1-t)**1.9)),8.54+t*5.04,z]
      })
      hall.tube(milk,arch(0),t=>.64-.21*Math.sin(t*3.14),7)
      detail.tube(sun,arch(.67),t=>.075+t*.054,6)
      detail.rod(pearl,[x,z===0?9:9.2,z],[x,13.74,z+s*2.56],.47,.3)
      detail.box(milk,x+s*2.28,13.23,z,1.69,.41,1.7)
    }
    detail.turn(sun,x,z,[[.6,1.29],[.78,1.29],[.98,1.05],[1.08,1.09],[1.21,.84]],12)
    detail.turn(milk,x,z,[[7.9,.71],[8.46,.91],[8.69,.86],[8.93,.74]],12)
    detail.box(blue,x,.09,z,2.62,.21,2.62)
  }
  hall.box(blue,0,13.54,0,30,1.7,20)
  body.box(0,0,13.54,0,32,2.7,22)
  hall.box(sun,0,13.75,0,30.51,.4,20.51)
  hall.box(milk,0,14.14,0,31.13,.88,21.13)
  hall.box(pearl,0,15.1,0,33,.55,23)
  for(const s of sides) {
    hall.face(milk,[-16.5*s,15.65,11.5*s],[16.5*s,15.65,11.5*s],[5*s,20,0],[-5*s,20,0])
    hall.face(milk,[16.5*s,15.65,11.5*s],[16.5*s,15.65,-11.5*s],[5*s,20,0])
    for(let i=-15;i<=15;i++) detail.box(sun,i,14.24,10.58*s,.29,.6,.23)
    for(let i=-10;i<=10;i++) detail.box(sun,15.58*s,14.24,i,.23,.6,.29)
    for(const k of sides) {
      detail.rod(milk,[5*s,20,0],[16.76*s,15.66,k*11.78],.24,.31)
      detail.turn(milk,15.55*s,k*10.54,[[15.65,.42],[16.32,.64],[17.2,.27],[18,.04]],8)
    }
    detail.turn(sun,5*s,0,[[19.85,.44],[20.63,.58],[21.28,.36],[22.76,.03]],9)
  }
  detail.box(milk,0,19.78,0,10.16,.46,.97)
  for(let i=-3;i<=3;i++) detail.box(0xc7b9b5,4*i,.09,0,.108,.017,22.99)
  return {hall,detail,body}
}

export const bake:Bake=async ctx=>{
  const {hall,detail,body}=temple()
  const roofs=new Form('roofline'), walks=new Form('grape walks')
  const plants=grove(ctx,level)
  const lantern=new Form('clerestory')
  lantern.turn(milk,0,0,[[18.1,4.7],[19.8,4.7],[20.3,5.14],[20.7,4.64]],16)
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6
    lantern.rod(pearl,[4.17*Math.sin(a),20.6,4.17*Math.cos(a)],[3.87*Math.sin(a),24,3.87*Math.cos(a)],.32,.27)
  }
  lantern.turn(u=>u<.24?sun:milk,0,0,[[23.85,3.64],[24,5.11],[24.4,5.02],[25.7,2.33],[27.7,.45],[28.8,.043]],16)
  repeat(ctx,'clerestories',lantern,gardens.filter(([x,,y])=>y>=10 && Math.abs(x)>36 && x<100).map(([x,z,y,w])=>pose(x,y,z,0,w)))
  const poses=gardens.map(([x,z,y,w])=>{
    roofs.box(milk,x,y+13*w,z,33*w,4*w,23*w)
    for(const s of sides) roofs.box(pearl,x+s*12*w,y-2,z,2*w,16*w,12*w)
    return pose(x,y,z,0,w)
  })
  repeat(ctx,'white-roofs',hall,gardens.map(([x,z,y,w])=>pose(x,y-32,z,0,w)),106,[0,32,0])
  repeat(ctx,'capitals',detail,poses,80)
  const solid=body.geometry()
  for(const m of poses) ctx.collider('peristyle',solid.clone().applyMatrix4(m))
  const lane=new Form('bed of marble')
  for(const [a,b,lo,hi] of flights) {
    for(const [f,r,y,h] of [[a+2,a,lo,lo],[a,b,lo,hi],[b,b-2,hi,hi]])
      lane.face(0,[-5,y+.1,f],[5,y+.1,f],[5,h+.1,r],[-5,h+.1,r])
    const n=Math.round((hi-lo)/.54), h=(hi-lo)/n, d=(a-b)/n
    for(let i=0;i<n;i++) {
      const y=lo+i*h, z=a-i*d
      walks.face(i%2?0xc8b9ab:0xcabbaa,[-5,y+.1,z],[5,y+.1,z],[5,y+h+.1,z-d],[-5,y+h+.1,z-d])
      for(const s of sides) walks.box(pearl,s*5.42,y-.66,z-d*.5,.84,h+1.2,d)
    }
    for(const s of sides) for(let x=9;x<144;x+=9) {
      const z=a-2-walks.rand()*(a-b-4)
      if(walks.rand()<.69) plants.plant('pine',s*x,z,.76+walks.rand()*.68,x)
      for(let j=0;j<4;j++) plants.plant(j%4?'hedge':'roses',s*x+walks.rand()*8,a+1.8+walks.rand()*3,.67+walks.rand()*.48,j)
    }
  }
  for(const [x,z,y,s] of gardens) for(const sign of sides) {
    const u=x+sign*(16*s+3)
    for(let j=0;j<3;j++) plants.plant(j===2?'elm':'pine',u+sign*walks.rand()*5,z+8-j*9,1.2+walks.rand()*.68,j)
    for(let j=0;j<12;j++) plants.plant(j%3?'roses':'hedge',x+sign*s*(5+j),z+s*11+2,1.17,j)
    walks.box(sun,x+sign*14*s,y-.22,z,4*s,.22+.09*s+.027,23.66*s)
  }
  for(let i=0;i<260;i++) {
    const x=(walks.rand()-.5)*451,z=213-walks.rand()*403
    if(Math.abs(x)<12 || gardens.some(([a,b,,s])=>Math.abs(a-x)<17*s+4 && Math.abs(b-z)<12*s+5)) continue
    plants.plant(i%3?'elm':'pine',x,z,.75+1.6*walks.rand(),i)
  }
  for(let i=0;i<103;i++) {
    const x=walks.rand()*430-215
    if(Math.abs(x)>15) plants.plant('rock',x,226+10*Math.sin(x*.057)+6*Math.sin(x*.13)+3*walks.rand(),.98+3.36*walks.rand(),x)
  }
  plants.bake()
  emit(ctx,'procession',walks)
  ctx.collider('avenue',lane.geometry())
  horizon(ctx,roofs)
}
