import { Matrix4 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { SiteDef } from '../../core/site.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'

export const mnar = {
  scene:16, frame:'surface', zone:'ground', yaw:0,
  realm:{id:'sublime',inks:[0xfff6e8,0xe5ebf4,0xf5ecce],paper:0xe0d6b8,shadowFloor:.039},
  light:{name:'Mnar',sky:true,sun:true,direct:0xffe4bc,ambient:0x91a4be,horizon:0xb1bfc0,
    hazeDistance:3200,time:{mode:'clock'}},
} as const

export const origin:Vec3=[-8000,41,4495.7632]
export const rock:Vec3=[-8480,43,4544.08]
export const ruins:Vec3=[-7808,41,4689.0304]
export const water=38.12
// The idol stands aslant, one corner of its base under the mud. Its front is +Z.
export const idol=new Matrix4().makeTranslation(-6.4,.06,2.25).multiply(new Matrix4().makeRotationY(Math.PI-.30))
  .multiply(new Matrix4().makeRotationZ(.085)).multiply(new Matrix4().makeRotationX(.045))
export const spit=[[0,0],[-8,17],[-24,32],[-25,54],[-31,69],[-42,80],[-43,90],[-55,96],[-70,96]]
export const east=[[0,0],[31,7],[63,21],[89,47],[124,57],[150,83],[158,123],[180,160],[192,193.2672]]
export const ford=[[0,0],[-39,-15],[-85,-23],[-138,-25],[-186,-40],[-310,-54],[-445,-63],[-474,-34],[-480,14],[-480,48.3168]]

function edge(x:number,z:number,path:number[][]) {
  let d=Infinity
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],dx=path[i][0]-a,dz=path[i][1]-b
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz))
    const r=x-a-t*dx,s=z-b-t*dz
    d=Math.min(d,r*r+s*s)
  }
  return Math.sqrt(d)
}

export function marsh(x:number,z:number,h:number) {
  const wind=.57*Math.sin(.21*x+.16*z)+.27*Math.cos(.39*z-.23*x)+.16*Math.sin(x*.96+z*.38)
  const cut=3*Math.cos(x*.074-z*.09)+2.7*wind
  const trail=edge(x,z,spit), bank=edge(x,z,east), wet=edge(x,z,ford)
  const head=Math.hypot(x+480,z-48.3168)
  const pin=Math.min(Math.hypot(x,z),Math.hypot(x-192,z-193.2672))
  // The road pins and the crest stay on their original broad, level foundations.
  const high=1-smooth((pin-10)/18)
  const ridge=1-smooth((head-12)/24)
  const shore=Math.min(z+6-x*.35,124-x+.38*Math.max(0,z-49))
  const islet=Math.min(trail-4.9,bank-5,wet-4,shore)
  const bed=-3.08+.47*wind+.48*Math.sin(x*.087+z*.13)-3.2*smooth((islet+cut-4)/24)
  const depth=mix(bed,h,smooth((islet-27)/25))
  const back=mix(-2.17,-.35,smooth((z-69)/25))
  const walkway=Math.max(mix(-7,back,1-smooth((trail+wind*1.7-2.8)/12)),
    mix(-7,-2.19,1-smooth((bank+wind*2-3.5)/12)),
    mix(-7,-2.73,1-smooth((wet+wind-2.8)/11)))
  const ground=mix(Math.max(depth,walkway)+.17*wind,0,high)
  const bankTop=mix(ground,h,smooth(Math.max((-z-18)/48,(x-201)/44)))
  const shoal=smooth((12-Math.hypot(Math.max(0,Math.abs(x+83)-12),z-96))/6)
  const road=Math.abs(x-.275*z)<3.5 && z<=0
  // Nothing tall grows before the face of the idol.
  const open=1-smooth((edge(x,z,[[-3.6,-9],[-5.6,-1]])-2.4)/2.2)
  const height=mix(Math.max(bankTop,mix(-7,-3.49+.13*wind,shoal)),2,ridge)
  return {height,ground:road&&z< -18?'road':islet<2?'stone':'silt',wetness:road?.31:.92-.45*open,excluded:false}
}

export const basin:SiteDef['terrain']={
  bounds:[-575,-124,272,284],priority:17,feather:48,sample:marsh,
}

// Half a day on either side of the full moon belongs to the full-moon night.
export function gibbous(hour:number,phase:number){
  const days=Math.abs(phase-.5)*28
  return smooth((days-.5)*3)*smooth((7-days)*3)*smooth((Math.abs(hour-12)-6)/.8)
}
