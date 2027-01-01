import { Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { cottage } from '../_kit-ulthar/cottage.ts'
import { bridge } from '../_kit-ulthar/bridge.ts'
import { ink, Shell } from '../_kit-ulthar/shell.ts'
import { horizon,tau } from '../_kit-coast/form.ts'
import { gardenLands } from '../_kit-oukranos/garden.ts'
import { Body, Stone, pi, pose, seat, sides } from '../_kit-oukranos/stone.ts'
import { market } from '../_kit-oukranos/market.ts'
export { inputs } from '../_kit-oukranos/stone.ts'

export const bake:Bake=async ctx=>{
  const body=new Body(),garden=gardenLands(ctx),outline=new Stone('crossroads')
  const masonry=new Shell('three garden bridges'),banks=new Shell('the cottages'),trim=market(ctx,body)
  const foot=new Stone('bank seats'),rng=random('thousand flowers')
  for(const [x,z,a,len,end,spans] of [
    [6,-1.2,Math.atan(.2),132,61.08,[32,34,34]],
    [0,6,-pi/2,29,65.68,[21]],
    [0,-6,pi/2,36,66.83,[27]],
  ] as const) {
    const place=pose(x,0,z,a)
    const deck=(d:number)=>65.63+(end-65.63)*d/len+Math.sin(pi*d/len)*(len>80?3:.72)
    masonry.stand(place,()=>{},()=>{
      bridge(masonry,{length:len,spans,pier:5,half:3.54,wall:.48,spring:56,deck,foot:()=>39},
        corners=>body.face(corners.map(p=>new Vector3(...p).applyMatrix4(place).toArray())))
    })
    foot.at(place,()=>{
      for(const d of [0,len]) {
        const y=deck(d)
        foot.slab(0xbcaf97,d,54,0,.52,y-54-.02,7.56)
        for(const side of sides) {
          const z=side*3.78
          foot.slab(0xb2a393,d,54,z,.87,y-52.83,.83)
          foot.slab(0xe4d2b9,d,y+1.15,z,1.01,.24,.97)
          body.box(d,54,z,.88,y-52.6,.94,place)
          const root=new Vector3(d,0,z+side*.84).applyMatrix4(place)
          const soil=garden.height(root.x,root.z)
          garden.add('rose',root.x,soil-.08,root.z,rng()*tau,1.47)
        }
      }
    })
    outline.at(place,()=>outline.box(0xcebb94,len/2,54,0,len,11,8))
  }
  // The three bridges meet over the river, on a pier the water parts round.
  // Coursed like the bridges, with a cap and a cutwater against the stream on two faces.
  masonry.box(0,54,0,12,11.2,12,ink.stone,'ashlar','fblr')
  masonry.box(0,65.2,0,12.5,.3,12.5,ink.pale,'ashlar')
  for(const s of sides) {
    const nose:Vec3=[0,62,s*9.4]
    masonry.poly(s>0 ? [[-6,54,6],[0,54,9.4],nose,[-6,62,6]] : [[6,54,-6],[0,54,-9.4],nose,[6,62,-6]],ink.stone,'ashlar')
    masonry.poly(s>0 ? [[0,54,9.4],[6,54,6],[6,62,6],nose] : [[0,54,-9.4],[-6,54,-6],[-6,62,-6],nose],ink.stone,'ashlar')
    masonry.poly(s>0 ? [[-6,62,6],nose,[6,62,6],[0,64.4,6]] : [[6,62,-6],nose,[-6,62,-6],[0,64.4,-6]],ink.pale,'ashlar')
  }
  body.box(0,54,0,12,11.5,12)
  seat(ctx,'jamb-limestone',foot,[0,65,0])
  const passage=masonry.geometry().translate(0,-65.5,0)
  ctx.mesh({name:'bridge-limestone',geometry:passage,position:[0,65.5,0],ink:0,tone:1})
  for(const [x,z,a] of [[-27,60,pi],[-48,45,pi*.76],[56,35,pi],[152,-9,-pi*.81]]) {
    const y=garden.height(x,z)
    cottage(banks,{x,y,z,yaw:a,w:10.4+rng()*4,d:6.6,tint:0xf7e7ce,roof:0xbb8751,drop:4},trim.out)
    outline.box(0xd8b486,x,y-2,z,10,8,9)
  }
  ctx.mesh({name:'cottages-thatch',position:[0,0,0],geometry:banks.geometry(),ink:0,tone:1})
  trim.bake()
  for(let j=0;j<101;j++) {
    const x=305*rng()-129,z=176*rng()-104
    if(Math.abs(z+x*.2)<11||Math.abs(x)<9||!garden.soil(x,z)) continue
    if(z>20&&Math.abs(x)<70 || x>133&&z> -24) continue
    const y=garden.height(x,z)
    garden.add(j%4?'birch':'magnolia-tree',x,y-.13,z,tau*rng(),.82+rng()*.83)
  }
  for(let i=0;i<252;i++) {
    const x=rng()*265-88,z=rng()*160-83
    if(!garden.soil(x,z)||Math.abs(z+x*.2)<6||Math.abs(x)<6) continue
    garden.add(i%2?'poppy':'iris',x,garden.height(x,z)-.035,z,tau*rng(),.85+rng()*.7)
  }
  for(const s of sides) {
    for(let j=0;j<21;j++) {
      const a=(rng()-.5)*2.4,r=4.5+2.3*rng()
      const x=-r*Math.cos(a),z=r*Math.sin(a)
      garden.add(j%4?'iris':'rose',x,garden.height(x,z)-.06,z,rng()*tau,.76+.56*rng())
    }
    const x=5.9,z=4.8*s-1
    garden.add('iris',x,garden.height(x,z),z,.4,1.27)
  }
  garden.bake()
  horizon(ctx,outline)
  body.bake(ctx)
}
