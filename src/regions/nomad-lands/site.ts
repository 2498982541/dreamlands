import { drift,worn } from '../../terrain/grain.ts'
import { place,view } from '../_kit-west/plan.ts'

export const camps=[[0,0],[75,-48],[-31,-89],[-94,19]]
export const wagons=[[-13,13,1.77],[16,11,-1.19],[11,-8,-1.7],[-14,-3,1.19],[-7,-22,.07],[7,-24,.21],
  [27,-13,-.77],[-29,5,2.6],[29,3,2.08]]
// From camp to camp, and away over the steppe.
const tracks=worn([],[[[0,0],[34,-30],[75,-48],[128,-40],[190,-66],[260,-60]],[[0,0],[-10,-46],[-31,-89],[-24,-140],[-40,-200],[-36,-260]],
  [[0,0],[-46,4],[-94,19],[-150,12],[-210,30],[-270,22]],[[0,0],[2,40],[-8,90],[6,150],[0,220],[8,280]]],1.5)
export const site=place('nomad-lands',36,'wagon-yard',228,68,(x,z)=>
  -.082*Math.max(0,Math.hypot(x,z)-126)*(1+.45*Math.sin(.027*z-.052*x)),(x,z)=>{
    // The ring of wheels and hooves round each hearth, older ones already greening over.
    for(const [i,[u,v]] of camps.entries()) {
      const n=.6*drift(x,z,7)+.4*drift(x,z,2.3),r=Math.hypot(x-u,.95*(z-v))+13*(n-.5)
      if(r<8 || r<27 && (i?n>.56:n>.4 || r>10 && r<13)) return n>.5?'road':'stone'
    }
    return tracks(x,z)
  },[
    view([-4,2,37],[0,5,0],39),view([18,88,68],[-22,0,-19],59),view([3,2.2,9],[12,5.3,-5],57),
  ])
