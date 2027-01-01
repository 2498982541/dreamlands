import { random } from '../../core/random.ts'
import { half,sides,place,port,view,smooth,mix } from '../_kit-middle/plan.ts'
export const pier=port('andahad',12,46)
export const ribs=Array.from({length:9},(_,i)=>({z:39-i*9.6,r:16+7*Math.sin((i+1)*.375),h:18+11*Math.sin((i+1)*.39)}))
export const site=place('andahad',12,'keel-bone',145,[-125,-102,125,192],27,(x,z,b)=>{
  const inlet=15*smooth((Math.abs(x)-32+Math.cos(z*.08)*5)/19)*smooth((z+38)/77)*(1-smooth((z-73)/76))
  const sand=2.6*Math.sin(.114*x+.043*z)*smooth((Math.abs(x)-5)/18)*smooth((z-40)/63)
  return [mix(pier.bank(x,z)+sand-inlet,b,smooth((-z-46)/53)),Math.abs(x)<3.8?'road':'sand']
},[view([2,pier.grade(81)+2,81],[0,12,3]),view([-88,67,73],[0,8,1]),view([3.5,2,25],[-9,8,-8]),view([-3.74,2,-34],[0,17,5])],pier.yaw)

const rand=random('andahad')
export const lots=sides.flatMap(k=>[0,1,2,4,5,6,7].map((j,i)=>
    [k*(10.92+1.27*Math.sin(.86*j+k)),34-j*9.6,-k*half+(rand()-.5)*.17,
      (i+k+1)%3===0?2:1,.87+.11*rand(),.84+.33*rand()] as const))
