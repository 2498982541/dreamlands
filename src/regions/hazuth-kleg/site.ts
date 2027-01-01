import type { Vec3 } from '../../core/frames.ts'
import { place,view,smooth,half,pi } from '../_kit-middle/plan.ts'
export const groves=[
  [-23,-20,.49,1,1.21,1.17],[-8,-24,0,2,1.25,1],[17,-22,-.34,1,1.78,1.13],
  [-24,-3,half,1,1.51,1],[22,-5,-half,2,1.23,1.1],[-22,19,half,2,1.1,1.11],
  [-7,22,pi,1,1.16,1.08],[21,17,-half,1,1.45,1],
] as const
export const apples=[[-9,-8],[-8,1],[-11,10],[10,-11],[10,-2],[10,7],[10,16]]
export const bridge:Vec3[]=[
  [.36,-.07,36],...Array.from({length:21},(_,i):Vec3=>[.36,.09-2.79*Math.sin(pi*i/20),38+i*2.74]),[.36,-.07,95],
]
export const sag=(p:number)=>5.44-3.2*Math.sin(p*pi)**2
export const site=place('hazuth-kleg',28,'fruit-gate-sandstone',106,[-121,-128,121,157],42,(x,z)=>{
  const radius=Math.hypot(x*x,z*z)**.5+.76*Math.sin(x*.19)*Math.sin(z*.23)
  const rim=Math.max(0,radius-37.91)
  const rise=Math.min(23*smooth(rim/12),.46*rim+23*smooth((rim-6)/7))
  const far=Math.max(0,92.8-z-4*Math.sin(x*.12))
  const low=Math.min(smooth(far/11),.44*far/23+smooth((far-5)/6))
  const road=smooth((-z-23)/12)*(1-smooth((Math.abs(x+z*.094)-5)/13))
  const cut=smooth((x-36)/16)*smooth((24-Math.abs(z-64))/16)
  const exit=1-smooth((x-52)/53)
  const floor=-rise*low*(1-road)*(1-cut+cut*exit)
  const fault=smooth((radius-43)/14)*(1-cut)*(1-road)*smooth((Math.abs(x)-9)/15)
  return [floor+fault*(4*Math.sin(x*.17-z*.13)+3*Math.sin(.063*z)),Math.abs(x+Math.min(z,0)*.094)<4?'road':radius>33?'stone':'meadow']
},[view([.36,2,103],[-5,6,32]),view([-89,77,93],[0,3,29]),view([-17,2,99],[-4,4,63]),view([1,2,13],[-11,3,-5])],Math.atan2(-224,128))
