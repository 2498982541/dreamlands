import { place,view,smooth,pi } from '../_kit-middle/plan.ts'

export const halls=[
  [-17,20,1.73,12],[-20,5,1.59,20],[-21,-13,1.38,15],[-10,-24,.26,24],
  [7,-24,.05,14],[21,-16,-.96,18],[18,1,-1.33,11],[16,18,-1.86,23],[2,5,pi,32],
]
export const site=place('mfunhoo',71,'hive-adobe',56,[-110,-111,114,114],45,
  (x,z)=>[smooth((Math.hypot(x,z)-54)/30)*(2.3*Math.cos(.15*x+.2*z)-5),Math.abs(x)<7||Math.hypot(x,z)<29?'road':'sand'],
  [view([0,2,48],[0,12,0]),view([56,64,72],[0,7,1]),view([-6,2,21],[2,7,5]),
    view([-4,2,-11],[1,14,7])],1.21)
