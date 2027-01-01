import { build,Parts,pose } from '../_kit-west/model.ts'
import { town } from '../_kit-west/houses.ts'
import { sides } from '../_kit-west/plan.ts'
import { site,street } from './site.ts'
import { furnish,landOf,paved,planted,strewn,wall } from '../_kit-west/yard.ts'
export { inputs } from '../_kit-west/yard.ts'
const earth=0xb36236, wood=0x74412a
export const bake=build(b=>{
  town(b,{wall:0xf6c283,beam:wood,roof:earth,trim:0xffdda2,top:'hip'},street)
  const bench=new Parts(), seats=[]
  bench.box(wood,0,.34,0,3.02,.11,.66)
  bench.box(0xa9552a,0,.65,-.3,3.02,.17,.09)
  for(const k of sides) {
    bench.box(wood,k*1.16,-.26,0,.17,.6,.46)
    bench.box(wood,k*1.16,.44,-.31,.12,.49,.12)
  }
  const shutter=new Parts(),shutters=[]
  for(let j=-2;j<=2;j++) shutter.box(j%2?wood:earth,0,1.52+.265*(j+2),0,.84,.244,.116)
  for(const k of sides) shutter.box(wood,k*.386,1.43,0,.095,1.36,.19)
  for(const {x,y,z,type} of street) {
    const d=type===1?5:4
    for(const k of sides) {
      const u=type===2?3.28:2.74
      if(type!==4) {
        seats.push(pose(x+k*u,y,z+d+.63))
      }
      const side=x+k*(type===2?5.49:4.49)
      seats.push(pose(side,y,z,k*Math.PI/2))
      for(const sign of sides) shutters.push(pose(side-.19*k,y,z+1.45*sign,k*Math.PI/2+.53*sign*k))
      seats.push(pose(x+k*u,y,z-d-.47,Math.PI))
    }
    for(const k of sides) b.box(earth,x+3.82*k,y-.44,z+d+.17,.27,.74,.29)
  }
  b.repeat('shutters',shutter,shutters)
  b.repeat('benches',bench,seats)
  const level=landOf(b.ctx),slope=(x:number,z:number)=>site.terrain!.sample(x,z,0).height
  paved(b.ctx,'paving-sun',slope,[[0,54],[-.5,30],[.5,4],[-.3,-20],[0,-32]],3.8,0xe0c29a)
  furnish(b.ctx,level,[['well',-5.6,1.4],['cart',22.5,48.4,1.9],['pots-3',4.4,6.2,1.57,1.2],['pots-3',-4.6,-23.6,1.57,1.1],['tub',-5.3,-9.2],['tub',5.2,20.6],['tub',-16.2,-32.4],['tub',29.8,-9],['tub',-29.6,20.4],
    ['barrel',16,43.8],['crate',-17,-9.6,.5],['stall',30,-3.6,0],...wall([-31.5,-44],[-31.5,-33]),...wall([31.5,7],[31.5,19]),...wall([-31.5,31],[-31.5,43])])
  planted(b.ctx,level,[['orange',-17.4,-26.4,1],['orange',17.6,-27,1.05],['orange',-17.6,20,1],['apple',33.6,-15,1],['olive',35,28,1],['olive',37,36,.9],['cypress',-5,-45,.9],['cypress',5,-45.4,1],['poplar',37,-36,.8],
    ['umbrella',-12,1.5,.62],['rosebush',-6,30.4,.8],['rosebush',6.2,-9,.8],['rosebush',-6,10,.7],['lavender',4.6,31],['lavender',-28.8,-28],['poppy',7,54],['meadow',-8,53],['hawthorn',34,-3,1],['hawthorn',34.4,-5,1]])
  strewn(b.ctx,level,b.rng,16,()=>{ const a=6.283*b.rng(),r=50+30*b.rng(); return [r*Math.sin(a),r*Math.cos(a)] },x=>x>-22&&Math.abs(x)>4,.4)
},[[0xf6c283],[earth],[wood,0xa9552a],[0xffdda2]])
