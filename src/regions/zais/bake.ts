import { build,Parts,pose } from '../_kit-west/model.ts'
import { sides } from '../_kit-west/plan.ts'
import { inputs as kit } from '../_kit-west/model.ts'
import { boulders,drop,pick,scatter,seat,stones,type Bed } from '../_kit-rock/rocks.ts'
import { drift } from '../../terrain/grain.ts'
import { headland } from './site.ts'
export const inputs=[...kit,'src/regions/_kit-rock/rocks.ts']

const stone=0xb5b1a3,cap=0x59606a,dark=0x33333a
export const bake=build(b=>{
  const lookout=new Parts(),crowns=[]
  lookout.box(cap,0,0,0,11.27,.56,10.7)
  for(const s of sides) {
    lookout.box(stone,5.28*s,.48,0,.53,.94,10.61)
    lookout.box(stone,0,.48,s*4.98,10.16,.94,.53)
    for(let j=-2;j<=2;j++) {
      lookout.box(stone,s*5.28,1.42,j*2.2,.54,.85,1.29)
      lookout.box(stone,j*2.2,1.42,s*4.98,1.29,.85,.54)
    }
  }
  for(const [i,h] of [40,32,25,18,12,7].entries()) {
    const z=54-i*18
    for(const k of sides) {
      b.floor(stone,k*3.96,-2,z,2.54,7.89,9.3)
      b.box(cap,k*4.23,-1,z,3.11,2.16,10.22)
      b.box(stone,k*3.56,4.2,z,2.11,1.01,9.41)
      b.box(stone,k*3.08,5.13,z,2.28,.76,9.43)
      b.box(cap,k*2.77,3.8,z,.62,.49,9.72)
      b.horizon.box(stone,k*3.91,-1,z,2.62,7,9)
      if(h>7) {
        b.box(cap,4.99*k,5.87,z,.34,h-5.87,9.05)
        for(const j of sides) {
          b.box(stone,j*2.83,5.79,z+4.35*k,4.55,h-5.79,.72)
          b.box(stone,k*4.67,5.81,z+2.83*j,1.28,h-5.81,4.41)
        }
        b.box(stone,k*5.01,5.8,z,.69,h-10,1.4)
        b.box(stone,0,5.8,z+4.36*k,1.24,h-10,.72)
      }
    }
    b.floor(stone,0,5.76,z,10.38,1.14,9.42)
    if(h>7) {
      b.box(dark,0,h-4.59,z,9.25,4.6,8.52)
      b.box(stone,0,h-1.32,z,10.41,1.4,9.48)
      for(let y=8.2;y<h-5;y+=6.71) b.box(0x979283,0,y,z,10.67,.36,9.65)
    }
    crowns.push(pose(0,h,z))
    b.horizon.box(stone,0,5.76,z,10,h-3.95,9.3)
  }
  b.repeat('watch',lookout,crowns)
  for(const k of sides) {
    b.floor(cap,k*3.26,-5,-54,.64,5.27,22.36)
    b.floor(stone,k*2.51,-4.77,-54,1.1,4.74,1.36)
    b.box(0x84858a,k*2.12,-4.5,-54,.38,3.95,1.58)
  }
  b.floor(stone,0,-.69,-59.37,5.96,.84,12.66)
  b.floor(cap,0,-4.84,-64.62,6.44,4.66,1.16)
  b.box(dark,0,-4.54,-63.99,3.82,3.94,.19)
  // The sea has broken the edge of the headland: ledges at the lip, blocks on the slope,
  // the largest at the foot with their chips in the surf.
  const cliff:Bed={}, fall=(x:number,z:number)=>headland(x,z)
  for(const k of sides) for(let z=-70;z<66;z+=1.6) {
    const edge=29+.067*z+6*Math.cos(z*.095), gather=drift(k*40,z,17)
    // The large ones are few and carry the picture, small ones fill the gaps between them.
    for(const [from,to,small,large,rare,kinds] of [[-1,3,.9,2.1,.27,stones],[3,12,1.5,3.6,.41,stones],[9,19,3.2,6.6,.21,boulders],[14,25,.7,1.8,.18,stones]] as const) {
      if(b.rng()>rare*(.5+gather)) continue
      const x=k*(edge+from+(to-from)*b.rng()), half=small+(large-small)*b.rng()**2, y=fall(x,z)
      // On the landward side the edge runs out into the meadow, and nothing breaks there.
      if(y<-25.8 && from<14 || (from<3 ? fall(x+k*8,z)>-5 : y>-1.5 || y>-20 && fall(x+k*7,z)>y-2.5)) continue
      const name=pick(kinds,b.rng)
      const normal=[fall(x-1,z)-fall(x+1,z),2,fall(x,z-1)-fall(x,z+1)], long=Math.hypot(...normal)
      drop(cliff,name,seat(name,x,y-.12*half,z,half,b.rng,normal.map(v=>v/long)))
    }
  }
  scatter(b.ctx,cliff,{prefix:'cliff-',cellSize:64,solid:1.2,tint:.86})
})
