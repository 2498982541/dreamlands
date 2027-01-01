import { clamp,place,view } from '../_kit-west/plan.ts'
import { harbour } from '../_kit-west/coast.ts'

export const port=harbour('theelys')
export const landing=port.distance-51
export const roofs=[-31,-10,11,32].flatMap((z,i)=>[-1,1].flatMap((k,j)=>[
  {x:k*14,z,y:0,a:-k*Math.PI/2,type:i===1&&j===1?4:(j+i)%3},
  {x:k*33,z,y:0,a:-k*Math.PI/2,type:(j+2*i)%3},
]))
export const site=place('theelys',7.75,'sea-street',241,57,(x,z)=>{
  const r=Math.hypot(x,z)
  return -11.5*clamp((r-12)/16)**1.6-4*clamp((z-110)/60)+22*clamp((r-118+17*Math.sin(.05*x+.04*z))/68)*clamp((147-z)/91)
},'sand',[
  view([23,-4.66,118],[17,-3.8,0],42),view([71,64,91],[0,-2,-2],52),
  view([1,2.23,36],[-3,3,0],51),view([55,-4.95,131],[37,-10,33],44),
],port.yaw)

const planks=['oak','limewash','shingles','trim','bronze','plain'] as const
site.matter={'sea-street':planks,'house-':planks,piles:planks}
