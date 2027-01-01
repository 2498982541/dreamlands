import { random } from '../../core/random.ts'

export const warrens=[[0,-22,0],[46,-76,-.63],[-58,-6,.9],[98,-46,-1.55],[-35,-110,1.1],[146,-5,1.57]]
export const circles=[[-12,2,7,4],[18,-17,5,9],[-15,-53,12,7],[38,-50,9,6]]
const rng=random('slate and granite')
export const plain=Array.from({length:586},(_,i)=>{
  const x=rng()*254-108,z=28-rng()*174
  return {x,z,yaw:rng()*6.28,scale:.68+rng()*.56,rock:i%6===0,i}
}).filter(({x,z})=>
  Math.abs(x)>5 && Math.abs(z)>4 && Math.abs(z+91)>5 &&
  warrens.every(([a,b])=>Math.hypot(a-x,b-z)>18) &&
  circles.every(([a,b,w,d])=>Math.hypot((a-x)/(w+3),(b-z)/(d+3))>1))

for(const [x,z,yaw] of [[-6,27,.46],[-7.6,25.2,.09],[3.9,24,-.38],[5.71,26,-.68],
    [7.62,26.1,-.25],[13,20.7,.42],[12.7,18,.13],[-9.4,16.5,1.2],[-8,18,.71],
    [4.21,10.34,-1.39],[6.7,8,-1.1],[14.2,7,.91],[-6.65,11,.34],[-9,10,.62]])
  plain.push({x,z,yaw,scale:.95+rng()*.23,rock:false,i:plain.length})
