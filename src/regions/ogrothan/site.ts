import { drift,worn } from '../../terrain/grain.ts'
import { half,place,port,view,smooth,mix } from '../_kit-middle/plan.ts'

export const pier=port('ogrothan',15,42)
export const blocks=[[-6,18],[-6,6],[-6,-6],[-6,-18],[6,12],[6,0],[6,-12],[6,-24]]
export const lots=[
  [-21,18,half,2,1.26,1.67],[-22,2,half,1,1.57,1.68],[-20,-16,half,2,1.7,1.47],
  [19,9,-half,1,1.79,1.26],[22,-9,-half,2,1.7,1.82],[22,-26,-half,1,1.28,1.4],
  [-10,-34,0,1,1.5,1.07],[8,-36,0,2,1.22,1.19],
] as const
const ground=worn([[0,-4,15],...lots.map(([x,z])=>[x,z,8] as const),[0,pier.end-6,9]],
  [[[0,-44],[0,30],[2,58],[-1,pier.end]],[[0,-40],[-5,-58],[3,-84],[-3,-120]],[[-14,30],[-15,-30]],[[14,30],[15,-34]],[[-32,2],[32,4]]],2.6)
// Below the last grass the bank is washed bare.
export const site=place('ogrothan',15,'market-onyx',105,[-102,-87,102,158],23,(x,z,base)=>
  [mix(pier.bank(x,z),base+1.8*drift(x,z,23),smooth((Math.abs(x)-33+9*(drift(x,z,31)-.5))/26)*(1-smooth((z-pier.end+34)/20)*(1-smooth((Math.abs(x)-46)/18)))),pier.bank(x,z)<-13.6+3*drift(x,z,7)?'sand':ground(x,z)],[
    view([-5,pier.grade(51)+2,51],[0,5,0]),view([77,55,61],[0,4,8]),view([2.45,2,13.64],[5,1.58,11.13]),
    view([-1.86,2,22.61],[-5,1.61,16.4])],pier.yaw)
