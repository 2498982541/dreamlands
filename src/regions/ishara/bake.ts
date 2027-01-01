import { at, build, Form, matrix, pose, type P } from '../_kit-rim/model.ts'
import { sides } from '../_kit-rim/plan.ts'
import { hull, inverted, vessel } from '../_kit-rim/ships.ts'
import { inputs as kit } from '../_kit-rim/model.ts'
import { inputs as yard,blanket,landOf } from '../_kit-west/yard.ts'
import { boulders,drop,pick,scatter,seat,stones,type Bed } from '../_kit-rock/rocks.ts'
import { shore,snowed } from './site.ts'
import { pack } from './ice.ts'
export const inputs=[...kit,...yard]

export const bake=build(w=>{
  const lamps=new Form(),green=new Form(),snow=w.part('ice-snow'),rim=w.part('ice-strata'),level=landOf(w.ctx)
  const fleet=[[-21,-13,1.27,1.03],[-47,-17,1.93,1.14],[-22,14,.88,.91],[-52,13,2.14,1.19],[-62,-4,.48,.82]]
  for(const [x,z,a,size] of fleet) {
    const f=at(x,0,z,a)
    vessel(w,(u,y,v)=>f(u*size,y*size,v*size),lamps,true)
    const below=inverted(x,z*.32,a+.18,size*.84)
    w.put('architecture-hull-timber',matrix(below),hull)
    for(const s of sides) lamps.lathe(0xe89e57,0,s*7.51,[[3.39,.38],[4.24,.37]],8,below)
  }
  w.effect('lantern-light',lamps)
  pack(w,fleet)
  const a:P=[-92,-.05,52],b:P=[8,-.05,52],c:P=[8,-.05,-52],d:P=[-92,-.05,-52]
  green.quad(0x2f5f62,a,b,c,d)
  w.body.quad(a,b,c,d)
  w.effect('clear-ice',green)
  for(const s of sides) {
    for(let j=0;j<4;j++) {
      const x=4-7*j,z=3.18*s
      w.floor('architecture-jetty-timber',0x382d2c,x,-1.72,z,.69,5.69,.74)
      rim.block(0xb4cece,x,3.97,z,.71,.35,.78)
      w.sky.box(0x382d2c,x,-1,z,.78,4.91,.76)
      if(s===1) {
        w.part('architecture-jetty-timber').block(0x573835,x,3.29,0,.86,.49,7.75)
        snow.block(0xcedad9,x,3.78,0,.9,.21,7.82)
      }
    }
  }
  for(let i=1;i<11;i++) w.put('architecture-jetty-oak',pose(4-i*1.47,0,0),p=>p.block(0x53403a,0,-.51,0,1.47,.67,6.1))
  w.body.quad([-11.435,.16,3],[3.265,.16,3],[3.265,.16,-3],[-11.435,.16,-3])
  for(const s of sides) {
    const u=s===1?3.265:-11.435,v=u+1.47*s
    const height=s===1?0:-.03
    w.body.quad([u,.16,3],[v,height,3],[v,height,-3],[u,.16,-3])
    w.part('architecture-jetty-timber').block(0x53403a,0,-.51,0,1.47,.67,6.1,
      (x,y,z)=>[u+s*(x+.735),y+(height-.16)*(x+.735)/1.47,z*s])
  }
  blanket(w.ctx,'drift-snow',level,snowed,[-138,-112,135.8,112],3.7,0xdfe9ee)
  // Rock stands out of the snow where the wind keeps it bare.
  const bed:Bed={}
  for(let i=0;i<27;i++) {
    const t=6.283*w.rng(),r=56+66*w.rng(),x=r*Math.sin(t)-20,z=r*.86*Math.cos(t),big=w.rng()**3,far=i%3>0
    if(shore(x,z)<9 || x>-4 && Math.abs(z)<9) continue
    for(let j=0;j<3;j++) {
      const u=x+(j&&1)*(w.rng()-.5)*7,v=z+(j&&1)*(w.rng()-.5)*7,name=pick(j||far?stones:boulders,w.rng)
      drop(bed,name,seat(name,u,level(u,v)-.12,v,(j?.35:.7+2.1*big)*(.7+.6*w.rng()),w.rng))
    }
  }
  scatter(w.ctx,bed,{prefix:'granite-',tint:.7})
})
