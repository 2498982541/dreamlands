import { place,view,smooth,mix,pi } from '../_kit-middle/plan.ts'
import { along,worn } from '../../terrain/grain.ts'

export const huts=Array.from({length:10},(_,i)=>{
  const a=(i+.58)*pi*.197,r=17+2.23*Math.sin(19*a)
  return {x:r*Math.sin(a),z:r*Math.cos(a),a:a+pi+.22*Math.sin(11*a),size:.79+.34*Math.sin(i*3.86)**2}
})
const lane=[[0,72],[2,88],[-7,108],[4,140]] as const
const ground=worn([[0,0,39],[0,74,2]],[lane])
// The rock alone is the place. Around it lies the land as it is.
export const site=place('nkraal',76,'roof-adobe',89,[-90,-90,90,130],20,(x,z,base)=>{
  const a=Math.atan2(x,z),r=Math.hypot(x,z)
  const foot=Math.min(r-46,along([[0,40],[0,79]],x,z).d-7)
  return [r<46?-18*smooth((r-29-1.92*Math.sin(a*6))/9):mix(-18,base,smooth(foot/24)),r<28?'sand':ground(x,z)]
},[view([2,-16,78],[0,2,11]),view([48,53,69],[0,1,0]),view([1,2,10],[0,3,-4]),view([8,2,4],[-4,.98,2])])
