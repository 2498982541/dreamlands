import { place,view,smooth } from '../_kit-middle/plan.ts'
export const course=[52,24,-4,-32,-60]
export const site=place('yeiroth',64,'stair-granite',97,[-114,-138,113,142],46,(x,z,b)=>{
  const grass=smooth((Math.abs(x)-8)/24)
  return [grass*(.23*Math.sin(.24*x+.076*z)+.1*b),Math.abs(x)<6?'stone':'meadow']
},[view([3.6,2,72],[0,20,-11]),view([83,72,44],[0,18,-5]),view([0,42.18,-67],[0,64,-360]),
   view([0,42,-64],[0,64,-360])],-1.75)
