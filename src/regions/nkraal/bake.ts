import { CylinderGeometry,Matrix4 } from 'three'
import { build,pose,Shape,ramp, type Works,type P } from '../_kit-middle/model.ts'
import { pi,sides,tau } from '../_kit-middle/plan.ts'
import { outcrop,debris,tufts } from '../_kit-middle/stone.ts'
import { huts } from './site.ts'
import { inputs as kit } from '../_kit-middle/model.ts'
import { inputs as yard,furnish,landOf,strewn } from '../_kit-west/yard.ts'
export const inputs=[...kit,...yard]

const ochre=0xc67e4d, straw=0xd59c54, walnut=0x673d26
function hutBody(x:number,z:number,r:number) {
  return new CylinderGeometry(r*.94,r,4.62,16).translate(x,1.72,z)
}

function dogs(w:Works) {
  const f=new Shape('village dog'),c=0xba7042
  f.oval(c,-.08,.23,-.11,.61,.25,.29,12)
  f.oval(0xcf9654,-.38,.22,.03,.32,.25,.32,11)
  for(const k of sides) {
    f.oval(0xe6b77f,.19+.35*k,.077,.25,.31,.07,.09,9)
    f.oval(0xd69962,.05+.21*k,.072,.34,.117,.069,.079,8)
  }
  f.oval(c,.39,.265,.19,.227,.184,.209,12)
  f.oval(0xecc38d,.276,.206,.37,.135,.09,.17,10)
  f.oval(0x30202a,.229,.22,.496,.061,.051,.058,9)
  f.oval(0x422326,.431,.297,.387,.043,.013,.015)
  f.oval(0x533337,.556,.297,.254,.105,.143,.108,9)
  f.tube(c,[[-.58,.23,-.14],[-.78,.16,.03],[-.7,.109,.29],[-.45,.14,.46],[-.16,.11,.43]],t=>.088-.053*t)
  w.repeat('sleepers-fur',f,[pose(-5,0,6,.39),pose(7.3,0,-8,-.83,.81),pose(-9,0,-7,.9,.96),pose(7.96,0,-7.13,-.7,.66)])
}
export const bake=build(w=>{
  const p=new Shape('daub'),door=new Shape('cedar')
  const edge=.358
  function band(c:number,a:number,b:number,profile:number[][],n:number) {
    p.patch(c,n,profile.length-1,(u,v)=>{
      const t=a+(b-a)*u,[y,r]=profile[Math.round(v*(profile.length-1))]
      return [r*Math.sin(t),y,r*Math.cos(t)]
    })
  }
  band(0x986043,edge,tau-edge,[[-.69,3.73],[.53,3.73],[.65,3.59]],32)
  band(ochre,edge,tau-edge,[[.61,3.57],[1.13,3.57]],32)
  band(ochre,edge,tau-edge,[[2.26,3.57],[2.74,3.57]],32)
  p.turn(ochre,0,0,[[2.67,3.57],[3.13,3.51],[3.26,3.75]],32)
  for(const [a,b] of [[edge,.64],[.96,tau-.96],[tau-.64,tau-edge]])
    band(ochre,a,b,[[1.13,3.57],[2.26,3.57]],Math.ceil((b-a)*6))
  for(const k of sides) {
    door.block(walnut,k*1.23,-.22,3.21,.32,2.99,.61)
    const frame=pose(0,0,0,k*.8)
    p.at(frame,()=>{
      p.patch(0xda8c57,16,4,(u,v)=>{
        const x=Math.cos(u*tau),y=Math.sin(u*tau)
        const r=[.585/Math.max(Math.abs(x),Math.abs(y)),.55,.48,.398,.37][v*4]
        return [r*x,1.695+r*y,[3.514,3.63,3.69,3.62,3.12][v*4]]
      })
    })
    door.at(frame,()=>door.rod(0x39242b,[0,1.71,3.05],[0,1.71,3.12],.46,.005,16))
  }
  door.block(walnut,0,2.54,3.28,3.18,.32,.49)
  door.block(0x593728,0,-.1,2.95,2.4,2.79,.21)
  const placements=[]
  for(const {x,z,a,size} of huts) {
    placements.push(pose(x,0,z,a,size,1+.24*w.rand(),size))
    w.solids.push(hutBody(x,z,3.42*size))
    w.distant.turn(ochre,x,z,[[-1,3.71*size],[3.35,3.85*size],[6,0]],9)
  }
  w.repeat('huts-adobe',p,placements)
  const profiles=[
    [[3.11,3.35],[2.94,4.14],[3.23,4.19],[3.42,4.14],[5.51,1.01],[5.91,.36],[6.49,.2],[6.59,0]],
    [[3.08,3.32],[2.84,4.06],[3.22,4.08],[4.37,2.83],[4.69,2.06],[4.86,.94],[5.26,.88],[5.31,.62],[5.16,0]],
    [[3.08,3.32],[2.82,4.06],[3.09,4.22],[3.77,2.84],[3.86,3.32],[4.11,3.29],[6.88,.52],[7.36,.28],[7.52,0]],
  ]
  for(const [i,profile] of profiles.entries()) {
    const cap=new Shape('thatch')
    cap.turn([straw,0xba8442,0xeac078][i],0,0,profile,24)
    w.repeat('roof-thatch-'+i,cap,placements.filter((_,j)=>j%3===i))
  }
  w.repeat('doors-cedar',door,placements)
  const home=w.part('roof-adobe')
  home.turn(0xd58d5b,0,-3,[[-.15,4.51],[.49,4.54],[.61,4.32],[3.49,4.02],[3.64,4.14],[3.92,4.11],[4.02,3.86],
    [4.11,1.94],[4.35,1.87],[4.44,1.74],[4.39,1.42],[3.71,1.37]],28)
  w.solids.push(hutBody(0,-3,4.18))
  w.effect('open-door',m=>m.turn(0xffbf5a,0,-3,[[4.21,1.48],[4.21,0]],28))
  w.effect('lamp-shaft',m=>{
    for(let i=0;i<27;i++) {
      const x=1.07*Math.cos(i*2.4),z=1.07*Math.sin(i*2.4)-3
      m.rod(0xffb637,[x,4.22,z],[x*2.3,7.1+7*w.rand(),z],.21,.05)
    }
  })
  const wall=new Shape('wall')
  wall.block(ochre,0,-1,0,4.02,3.41,1.06,.17)
  wall.block(0xeba764,0,2.37,0,4.17,.41,1.21,.14)
  const panels=[]
  for(let i=1;i<39;i++) {
    const a=i*pi/20,x=25*Math.sin(a),z=25*Math.cos(a)
    panels.push(pose(x,0,z,a))
    w.solid(x,-.65,z,4,3.42,1,a)
  }
  w.repeat('wall-adobe',wall,panels)
  const rails=w.part('road-timber'),ties=new Shape('rungs'),road=[]
  ramp(w,'deck-timber',0x825533,[0,-17.95,76],[0,.18,31],5,.51)
  ties.block(0xcf965e,0,-.09,0,5.73,.18,.36)
  rails.block(0x825533,0,-.37,27.62,5,.55,6.84)
  w.solid(0,-.37,27.62,5,.55,6.84)
  ramp(w,'deck-timber',0x825533,[0,.18,24.23],[0,-.03,23.1],5,.32)
  for(let i=0;i<45;i++) {
    const z=31.3+i,y=.18-18.13*(z-31)/45
    road.push(pose(0,y,z).multiply(new Matrix4().makeRotationX(Math.atan(18.13/45))))
    if(i%6===0) for(const k of sides) {
      rails.rod(walnut,[k*2.52,-19,z],[k*2.52,y+.95,z],.24,.17)
      rails.rod(walnut,[k*2.52,y+.84,z],[k*2.52,y-1.41,z+6],.132)
    }
  }
  w.repeat('rungs-timber',ties,road)
  const level=landOf(w.ctx),ridge=[],plots:P[]=[]
  for(let i=2;i<31;i++) {
    const a=tau*i/32,x=33*Math.sin(a),z=33*Math.cos(a)
    ridge.push(pose(x,-15.2,z,a,4+w.rand()*3,11+w.rand()*3,5.4))
    for(let j=0;j<2;j++) plots.push([x*1.28+j,level(x*1.28+j,z*1.28),z*1.28])
  }
  outcrop(w,'rock-sandstone',0x9d6344,ridge)
  debris(w,0x966b4b,plots,2.21)
  tufts(w,'sedge',plots.map(p=>pose(...p,w.rand()*6,2.22)),([['thorn',-13,82,1],['thorn',17,71,1.1],['umbrella',-52,34,.8],['umbrella',49,-41,.9],
    ['thorn',56,20,1],['thorn',-44,-47,.9],['gorse',12,80,1],['gorse',-9,71,.9],['umbrella',-31,66,.7]] as const).map(([kind,x,z,size])=>[kind,x,level(x,z),z,size] as const))
  furnish(w.ctx,(x,z)=>Math.hypot(x,z)<27?0:level(x,z),[['cart',-7,80,.9],['sacks',-6,76.5,.4],['pots-3',4.2,20.6,2.6],['pots-3',-20.4,-5,1],['barrel',5.6,77],['crate',-8.4,12.8,.4]])
  strewn(w.ctx,level,w.rand,44,()=>{ const a=tau*w.rand(),r=43+34*w.rand()**1.6; return [r*Math.sin(a),r*Math.cos(a)] },x=>Math.abs(x)>4.5,.7)
  dogs(w)
})
