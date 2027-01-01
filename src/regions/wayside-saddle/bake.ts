import { build, sides, type P } from '../_kit-wayside/model.ts'
import { brass, iron, lamp, oak, stone } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('water-stop')
  f.of('dryStone',()=>{
    f.block(0x94816f,0,-.56,-.77,10,1.85,.71)
    f.block(stone,0,1.21,-.77,10.13,.21,.86)
    for(const s of sides) {
      f.block(0xa1948a,s*4.64,-.31,-.77,1.06,2.46,1.11)
      f.block(stone,s*4.64,2.02,-.77,1.25,.26,1.35)
    }
    for(const s of sides) {
      f.block(0x9d8579,-4.86+1.42*s,-.36,2.13,.19,1.25,1.51)
      f.block(0xac9e8f,-4.86,-.36,2.13+.67*s,2.79,1.25,.18)
    }
    f.block(0x5f9486,-4.86,.43,2.13,2.76,.28,1.24)
  })
  w.solid(0,-.2,-.77,10.1,1.59,.83)
  w.solid(-4.86,-.21,2.13,3.04,1.1,1.51)
  const seat=(u:number,v:number):P=>[(u-.5)*2.34,2.08+.44*(2*u-1)**4-.62*v*v,-.77+v*.83]
  f.of('leather',()=>{
    f.patch(0x934733,18,14,(u,v)=>seat(1-u,2*v-1))
    for(const s of sides){
      f.tube(0x693526,Array.from({length:15},(_,j)=>seat(j/14,s)),()=>.094,9)
      f.tube(0xbc7243,Array.from({length:17},(_,j)=>seat(s>0?1:0,j/8-1)),()=>.16,9)
      f.block(0x82422d,.26,.72,-.77+s*.71,.73,.97,.13)
    }
    f.turn(oak,.97,-.77,[[2.28,.17],[2.89,.1],[2.97,.21],[3.06,.21],[3.08,0]],10)
  })
  f.of('wool',()=>{
    for(const s of sides)for(let j=0;j<15;j++) {
      const x=(j-7)*.2
      f.patch(j%2?0x343035:0xe1ca9e,2,6,(u,v)=>[x+u*.2+.13*Math.sin(v*5),.32+1.14*v,-.77+s*(.63+.082*Math.sin(v*6)+.042*Math.sin(x*8))])
      f.rod(0x9f503a,[x+.1,.34,-.77+s*.63],[x+.09,.14,-.77+s*.63],.047)
    }
  })
  for(const s of sides)f.of('oak',()=>{
    f.block(oak,3.17*s,-.4,-1,.32,4.88,.32)
    f.beam(0x975f39,[s*3.17,2.91,-1],[s*1.89,4.37,-1],.17)
    f.rod(iron,[s*2.53,4.32,-1],[s*2.53,3.76,-1],.06)
  })
  f.of('oak',()=>f.block(oak,0,4.28,-1,7.63,.33,.37))
  w.actor('light',g=>{for(const s of sides)lamp(f,g,s*2.53,3.21,-1,1.19)})
  w.actor('stirrups',g=>{
    for(const s of sides) {
      g.of('leather',()=>g.block(0x5f3627,.31,-.89,s*.94,.17,1,.12))
      g.of('bronze',()=>{
        g.hoop(brass,.31,-1.14,s*.94,.28,.062,16)
        g.block(brass,.31,-1.46,s*.94,.51,.085,.23)
      })
    }
  },[0,1.83,-.77])
  w.distant.box(stone,0,-1,-.77,10,2.42,.76)
  for(const s of sides)w.distant.box(oak,3.17*s,1,-1,.37,3.3,.37)
  w.distant.box(oak,0,4.28,-1,7.64,.42,.45)
  w.distant.oval(0x934733,0,1.84,-.77,1.27,.63,.87,10)
})
