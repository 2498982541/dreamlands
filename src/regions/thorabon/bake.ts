import { kit } from '../celephais/kit/index.ts'
import { build,pose,inputs as common } from '../_kit-middle/model.ts'
import { sides } from '../_kit-middle/plan.ts'
import { goods,houses } from '../_kit-middle/houses.ts'
import { town } from './site.ts'
export const inputs=[...common,'src/regions/celephais/kit/*.ts']
export const bake=build(w=>{
  houses(w,'brick',town)
  const frames=w.part('tavern-oak'),cloth=w.part('cloth-sail'),ink=w.part('coast-ink')
  const oak=0x71412d
  for(const k of sides) {
    frames.block(oak,4.2*k,-.56,-8,.58,6,.58)
    w.solid(k*4.2,-.5,-8,.58,6,.58)
    frames.rod(oak,[k*4.2,3,-8],[k*2.53,4.64,-8],.17)
    for(const z of [-5,-11]) {
      frames.block(oak,k*5,-.61,z,.39,6,.45)
      w.solid(k*5,-.42,z,.43,5.44,.45)
    }
  }
  frames.block(oak,0,4.59,-8,10,.53,.63)
  frames.block(oak,0,5.05,-8,11.49,.53,7.48)
  w.solid(0,5,-8,11.49,.56,7.48)
  const z=(x:number,y:number)=>-7.69+.141*Math.sin(x*2.23)+.087*Math.cos(y*3.2)
  cloth.patch(0xe7c390,60,17,(u,v)=>{
    const x=(u-.5)*6.4,y=.62+3.71*v
    return [x,y,z(x,y)]
  })
  for(const y of [.65,4.35]) frames.rod(oak,[-3.43,y,-7.62],[3.43,y,-7.62],.138,.138,10)
  for(const x of [-2.81,2.81]) frames.rod(oak,[x,4.3,-7.61],[x,4.91,-8],.064)
  w.solid(0,.49,-7.65,6.31,3.96,.22)
  const line=(x:number,y:number,u:number,v:number,c:number,r:number)=>
    ink.rod(c,[x,y,z(x,y)+.057],[u,v,z(u,v)+.057],r,r,6)
  for(let i=0;i<51;i++) {
    if(i>=25&&i<=36) continue
    const mark=(j:number)=>.91+.28*Math.sin(j*.51)+.16*Math.cos(j*.91)+.022*j
    const x=i*.113-2.91
    line(x,mark(i)+1.03,x+.113,mark(i+1)+1.03,0x3e4354,.052)
    if(i%4===1) line(x,mark(i)+.78,x+.17,mark(i)+.78,0x326f80,.037)
  }
  for(let j=0;j<14;j++) {
    const x=-2.85+j*.391,y=3.13+.24*Math.cos(j*.53),h=y+.36+.42*w.rand()
    if(j===8||j===9) continue
    line(x,y,x+.17,h,0x984832,.044)
    line(x+.17,h,x+.36,y,0x984832,.044)
  }
  for(let j=0;j<13;j++) {
    const x=-.04+j*.099,y=2.27+w.rand()*.32
    line(x,y,x+.37,y+.47+w.rand()*.29,j%2?0xffefc3:0x946d44,.053)
  }
  for(const {material,geometry} of kit.crane.build('thorabon')) {
    const name='crane-'+material
    w.ctx.mesh({name,geometry,position:[0,0,0],ink:0,tone:1},{repeated:true})
    w.ctx.place(name,[-29,-10,11,28].map((x,i)=>pose(x,0,39,i%2?.21:-.21,1.39,1.51+i*.16,1.37)))
  }
  const apron=w.part('quay-basalt')
  apron.block(0x86756b,0,-9,40,84,9.13,6.61,.12)
  w.solid(0,-9,40,84,9.13,6.61)
  for(const x of [-29,-10,11,28]) {
    w.solid(x,-.31,36.38,4.91,1.59,4.71)
    w.distant.box(oak,x,-1,36,1.41,15,1.77)
    w.distant.rod(oak,[x,11,36],[x,17,45],.61,.44,6)
  }
  const bollard=w.part('posts-iron')
  for(let i=-4;i<=4;i++) {
    const x=9.41*i+2
    bollard.turn(0x573a3b,x,42.42,[[.1,.51],[.28,.48],[.34,.29],[1.02,.23],[1.1,.36],[1.23,.34],[1.26,0]])
    w.solid(x,.1,42.42,.61,1.16,.63)
    if(i<4) bollard.ink(1,()=>bollard.tube(0xa0784e,[[x,1.03,42.42],[x+2,.62,42.42],[x+5,.39,42.42],[x+7.46,.6,42.42],[x+9.41,1.03,42.42]],()=>.075))
  }
  goods(w,'barrel',[-7,-6,-4,4,5,6,7].map((x,i)=>pose(x,0,-11.8+i%2,i,1.55)))
  goods(w,'crate',Array.from({length:10},(_,i)=>pose(sides[i%2]*(18+i%3*1.63),0,28.81+(i%4)*1.13,i*.1,1.43)))
  goods(w,'bench',[pose(-6,0,-8),pose(7,0,-8)])
})
