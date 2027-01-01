import { drift,worn } from '../../terrain/grain.ts'
import { place,port,view,half,smooth } from '../_kit-middle/plan.ts'
export const pier=port('rinar',20,41)
export const riverfront=[
  [-18,22,half,2,1.24,1.33],[-17,9,half,1,1.42,1.09],[-17,-4,half,3,1.12,1],
  [-17.3,-16.5,half,2,1.26,1.18],[-14,-29,.24,2,1.24,1.17],
  [18,20,-half,3,1.18,1.33],[17,8,-half,2,1.02,1],[18,-5,-half,2,1.37,1.31],
  [17.3,-18,-half,1,1.11,1.12],[14,-31,-.44,2,1.37,1],
] as const
// The town stands on a headland between two coves. No two metres of its shore are alike.
const wander=(x:number,z:number)=>16*(drift(x,z,37)-.5)+7*(drift(x,z,12)-.5)
function cove(x:number,z:number) {
  const side=x<0?-1:1, out=Math.abs(x)+wander(x,z)
  const neck=35+9*Math.sin(z*.041+side*1.9)+(side>0?5:0)
  const far=side<0?92:80, head=side<0?-34:-14
  return smooth((out-neck)/(15+7*drift(x,z,29)))*(1-smooth((out-far)/30))*smooth((z-head+wander(z,x))/44)
}
const ground=worn([[0,-4,14],...riverfront.map(([x,z])=>[x,z,7] as const),[0,pier.end-7,11]],
  [[[0,-34],[0,30],[3,56],[-2,80],[0,pier.end]],[[0,-30],[4,-56],[-6,-82],[2,-120]],[[-10,34],[-24,46],[-29,66]]],2.5)
export const site=place('rinar',20,'arcades-onyx',119,[-116,-104,113,163],37,(x,z)=>{
  const h=pier.bank(x,z)-24*cove(x,z)*(1-smooth((z-70)/63))
  return [h,h<-16.2+3.4*drift(x,z,8)?'sand':h<-13.2+3*drift(x,z,6)?'stone':ground(x,z),h<-16?.7:0]
},[view([-.6,2,39],[0,8,2]),view([103,84,117],[0,1,34]),view([7,2,13],[17,4,2]),
   view([7,2,13],[17,4,2])],pier.yaw)
