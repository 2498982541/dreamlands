import { Matrix4 } from 'three'
import { build,pose,Shape,type P } from '../_kit-middle/model.ts'
import { houses,goods } from '../_kit-middle/houses.ts'
import { sides,tau } from '../_kit-middle/plan.ts'
import { arcade,ledge,debris } from '../_kit-middle/stone.ts'
import { housesByWater } from './site.ts'
export {inputs} from '../_kit-middle/model.ts'
const oak=0x845336,cord=0xa98052
function hull(f:Shape,c:number) {
  for(const k of sides) {
    const point=(u:number,v:number,inset:number):P=>{
      const z=(u*2-1)*3.86,beam=1.24-.3*(1-v)**2-inset
      return [k*(beam*Math.sin(Math.PI*u)**.67+.037),.89*v+.84*(2*u-1)**4,z]
    }
    f.patch(c,20,5,(u,v)=>point(k>0?1-u:u,v,0))
    f.patch(0xc18f55,20,5,(u,v)=>point(k>0?u:1-u,v,.11))
    for(const v of [0,1])
      f.tube(0xf6c887,Array.from({length:21},(_,i)=>point(i/20,v,.054)),()=>.106,6)
    f.rod(0xb77e43,[0,.74,k*3.8],[0,2.17,k*4.12],.21,.082)
    f.rod(oak,[k*.79,1.21,-2.78],[k*.73,1.31,2.63],.072)
    for(const j of sides) f.ink(1,()=>f.rod(cord,[k*.94,1.01,2*j],[0,1.91,2*j],.061))
  }
  f.oval(oak,0,.16,0,.92,.225,3.42,12)
  for(let i=-2;i<=2;i++) f.block(0xd39759,0,.58,i*1.21,2.3-.16*i*i,.15,.46)
}

export const bake=build(w=>{
  houses(w,'wave',housesByWater)
  arcade(w,0x93775a,'arch-granite',6,9.8,6.6,3.13,5.3)
  const gear=w.part('winch-teak'),wheel=new Shape('drum'),hoists=[]
  for(let i=0;i<8;i++) {
    const a=i*tau/8
    wheel.rod(0xb58249,[0,0,0],[0,1.27*Math.cos(a),1.27*Math.sin(a)],.108)
  }
  wheel.at(new Matrix4().makeRotationZ(Math.PI/2),()=>{
    wheel.turn(oak,0,0,[[-1.39,.21],[-.32,.21],[-.31,.52],[.27,.52],[.29,.21],[1.36,.21]],12)
    wheel.turn(0x644331,0,0,[[-.19,.91],[-.14,1.07],[.14,1.07],[.19,.91],[-.19,.91]],20)
  })
  for(const k of sides) {
    gear.block(0x794227,k*3.6,-19.4,31,1.08,19.68,35,.16)
    gear.block(0xc9a679,k*3.6,.21,31,1.32,.21,35.4)
    w.solid(3.6*k,-19,31,1.21,19.42,35.32)

    for(const j of sides) {
      const z=2+j*2
      gear.rod(oak,[k*5.4,7.21,z],[k*.6,11,z],.25)
    }
    hoists.push(pose(4.47*k,11.89,1))
    for(const z of [k<0?25:24,38]) {
      const x=k*10.2
      for(const j of sides) {
        gear.block(oak,k*14.5,8.08,z+2*j,12.25,.41,.49)
        gear.rod(oak,[k*19.8,4.16,z+2*j],[x,8.11,z+2*j],.19)
        gear.block(oak,k*15.5,3.51,z+2*j,10.51,.28,.4)
        gear.rod(oak,[k*19.8,2.82,z+2*j],[k*12.27,3.52,z+2*j],.16)
        w.distant.rod(oak,[k*19,4,z+2*j],[x,8,z+2*j],.34)
      }
      gear.ink(1,()=>gear.block(0x427577,k*14.54,8.48,z,12.29,.34,7.12))
      hoists.push(pose(k*12.7,6.87,z))
      w.distant.box(0x41716a,k*14.5,8.22,z,12,.54,7.18)
      const t=pose(x,0,z)
      const boats=w.part('boats-cedar')
      boats.at(t,()=>hull(boats,k>0?0x327579:0x944938))
      for(const j of sides) w.part('ropes-hemp').rod(cord,[x,-1,2*j+z],[x,0,2*j+z],.061)
    }
  }
  gear.block(oak,0,10.89,2,13.67,.71,6)
  w.repeat('wheels-teak',wheel,hoists)
  hull(w.part('skiff-cedar'),0xd96837)
  for(const k of sides) w.part('wrong-hemp').rod(cord,[0,-1,2*k],[0,0,2*k],.067)
  const scree:P[]=[]
  for(let j=0;j<3;j++) {
    const cliff=new Shape('gneiss'+j),banks=[]
    for(const k of [-1,0,1])
      cliff.at(pose(.34*Math.sin(k*6+j),0,k*.89,k+j,1,.78+w.rand()*.34,1),()=>ledge(cliff,0x806f73,12+j))
    for(const k of sides) for(let i=0;i<3;i++) {
      const z=8+(j+3*i)*8+w.rand()*3,x=k*(39.3+w.rand()*3)
      const h=w.ctx.site.terrain!.sample(x,z,0).height
      banks.push(pose(x,-2,z,w.rand()*.37,7+w.rand()*2,h+7+w.rand()*9,6.61))
      if(z<43) for(const d of [-3,0,3]) scree.push([k*27,0,z+d])
    }
    w.repeat('rock-gneiss-'+j,cliff,banks,238)
    const shape=cliff.geometry()
    for(const m of banks) w.solids.push(shape.clone().applyMatrix4(m))
  }
  debris(w,0x806f73,scree)
  goods(w,'barrel',sides.flatMap(k=>[6,17,32,43].map(z=>pose(14.23*k,0,z,.1*z,1.53))))
})
