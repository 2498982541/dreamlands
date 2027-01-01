import { place,view,half,pi } from '../_kit-middle/plan.ts'
export const lots=[
  [-16,12,half,1,1.09,1.25],[-16,-5.8,half-.1,2,.89,1],[-15,-17,.77,1],
  [-2,-18,0,1,1.19,1],[12,-18,-.21,1],[17,-6,-half,1],[16,9,-half,2],[5,15,pi,1,.9,1],
] as const
export const site=place('parg',97,'river-gate-oak',81,[-95,-106,96,103],41,
  (x,z)=>[0,Math.hypot(x,z)<59||Math.abs(x)<4||Math.abs(z)<4?'silt':'forest',.92],
  [view([-3,2,39],[0,5,25]),view([29,74,31],[0,5,0]),view([-6,2,15],[0,3,25]),view([31,2,.15],[10,4,0])],2.09)
site.matter={'palisade-timber':['oak',1.5],'rails-timber':'oak','river-gate-oak':'oak','nails-iron':'iron','tusks-ivory':'bone','wall-timber':'timber','roof-thatch':'thatch','frames-oak':'timber','base-stone':'dryStone'}
site.climate={damp:.6,moss:.3,soot:.55}
