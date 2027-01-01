import { build, Parts,pose,ramp } from '../_kit-west/model.ts'
import { town } from '../_kit-west/houses.ts'
import { sides } from '../_kit-west/plan.ts'
import { landing,roofs } from './site.ts'
export { inputs } from '../_kit-west/model.ts'

const navy=0x295580, white=0xfff6de, oak=0x936446
export const bake=build(b=>{
  town(b,{wall:white,roof:navy,beam:0x286579,trim:0x78b3b8,top:'flat'},roofs.map(h=>({...h,y:.4})))
  const stilts=new Parts(), feet=[]
  stilts.post(oak,0,-14,0,.38,14.62,.29,7)
  stilts.post(navy,0,-.29,0,.43,.57)
  stilts.rod(oak,[0,-3,0],[2.66,-.47,0],.17)
  stilts.rod(oak,[0,-2.97,0],[-2.66,-.47,0],.17)
  for(const z of [-31,-10,11,32]) {
    b.solid.box(oak,0,-.77,z,82,1.17,13)
    for(const k of sides) {
      b.box(oak,k*22.25,-.77,z,37.5,1.17,13)
      for(const side of sides) {
        b.box(navy,k*22.25,-.47,z+side*6.52,37.65,.78,.23)
        for(let i=0;i<6;i++) feet.push(pose(k*(5.36+6.91*i),0,z+side*6.2))
      }
    }
  }
  for(const k of sides) {
    b.floor(oak,k*23.5,-.72,.5,5,1.12,8)
    for(const z of [-20.5,21.5]) b.floor(oak,k*23.5,-.72,z,5,1.12,8)
  }
  const length=landing+42
  b.floor(0xaa7d51,0,-.72,landing-4-length/2,7,1.12,length)
  ramp(b,0xaa7d51,[0,.15,landing],[0,.4,landing-4],7,.79)
  for(let z=-44;z<landing;z+=7) for(const k of sides)
    feet.push(pose(k*3.36,0,z,Math.PI/2))
  b.repeat('piles',stilts,feet)
  function tower(p:Parts,x:number,z:number) {
    p.post(white,x,-13,z,3.32,28,2.31,8)
    p.post(navy,x,14,z,2.54,1.51,3.21,8)
    p.post(white,x,15.5,z,3.31,.59,3.35,8)
    for(let i=0;i<8;i++) p.post(white,x+2.49*Math.sin(i*.7854),16,z+2.49*Math.cos(i*.7854),.2,3.74)
    p.post(navy,x,19.57,z,3.71,6.25,.24,8)
    p.oval(0xe8b13d,x,25.91,z,.52,.72,.52)
  }
  tower(b,0,-46)
  b.solid.post(white,0,-13,-46,3.28,32,2.48)
  b.horizon.post(white,0,-10,-46,3.21,36,.92,7)
},[[oak,0xaa7d51],[white],[navy,0x286579],[0x78b3b8],[0xe8b13d],[0x231e24]])
