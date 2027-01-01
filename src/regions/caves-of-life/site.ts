import { place,smooth,view } from '../_kit-middle/plan.ts'
export const grottoes=[[-21,10,7],[0,16,9],[23,12,8]]
export const site=place('caves-of-life',6,'vault-chalk',81,[-163,-143,157,212],46,(x,z)=>{
  const cliff=smooth((-z-17+1.3*Math.sin(x*.34))/12)
  const shoulders=smooth((Math.abs(x)-35)/15)*smooth((17-z+4*Math.sin(x*.31))/21)
  const height=37+7*Math.sin(x*.15)+4*Math.cos(z*.24)
  const shore=smooth((z-41)/105)
  return [height*Math.max(cliff,shoulders)-12.4*shore,z>32?'sand':'stone',z<18?.44:.66]
},[view([6,2,39],[0,8,1]),view([-61,69,89],[0,9,0]),
   view([-3,2,4],[.5,1.47,-7]),view([19,2,19],[23,2,-1])])

site.matter={vault:'strata',pool:'lichenMarble','debris-':'granite',horizon:'strata',chrysalis:'plain'}
site.climate={damp:.72,moss:.31,dust:.06,soot:.1}
