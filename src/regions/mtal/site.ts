import { drift } from '../../terrain/grain.ts'
import { place,smooth,view } from '../_kit-middle/plan.ts'
export const racks=[
  [-6.78,0,.07],[5,0,-.12],[-16,-4,.37],[-24,-1,-.22],[16,1,.18],[21,-5,-.26],[34,2,.41],
]
// The waterline goes in and out in small bays, deeper ones between the racks and the points.
export const bay=(x:number)=>7.5*Math.sin(x*.029+.7)+5.5*Math.sin(x*.067+2.1)+2.6*Math.sin(x*.151)+1.1*Math.sin(x*.37+1)
export function beach(x:number,z:number) {
  const drift=4.7*Math.sin(x*.12)
  const bar=smooth((-z-12+drift)/19)*(1-smooth((-z-56)/39))
  const crest=6.1+4.3*Math.sin(.07*x+z*.09)+1.8*Math.cos(.24*x-.06*z)
  return bar*(crest+4.7*Math.cos(.15*z-.1*x)**4)-7.8*smooth((z-12-bay(x))/67)
}
export const site=place('mtal',1.5,'racks-driftwood',121,[-178,-124,177,129],38,
  (x,z)=>{
    const n=.6*drift(x,z,14)+.4*drift(x,z,4.2)
    return [beach(x,z),z<-54+30*(n-.5)?'meadow':'sand',.62*smooth((z-17-bay(x)+7*(n-.5))/12)]
  },[
    view([-34,2,-6],[0,3,1]),view([61,51,59],[0,1,0]),
    view([4,2+beach(4,24),24],[-4,-.54,36]),view([1.6,2,2.1],[5,1.75,-.73])])
