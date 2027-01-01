import { body, build, pose, sides, type P } from '../_kit-wayside/model.ts'
import { arch, brass, lamp, post, stone } from '../_kit-wayside/joinery.ts'
import { grove } from '../_kit-wayside/growth.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('flight')
  for(let j=0;j<11;j++){
    const z=3.5-.72*j,y=.18*(j+1),width=4.3+.017*(j-6)**2
    f.of('flagstones',()=>f.block(0xeed4b1,0,y-.34,z,width,.34,.75,.04))
    if(j%2===0) {
      for(const s of sides)post(f,s*1.96,y,z,1.06,.137)
      w.distant.box(stone,0,y-.42,z,width,.4,1.44)
    }
  }
  const ramp=pose(0,.98,-.1).multiply(pose(0,0,0).makeRotationX(Math.atan(.25)))
  w.solids.push(body(0,-.38,0,4.31,.38,8.22).applyMatrix4(ramp))
  for(const s of sides){
    f.of('trim',()=>{
      const path=(lift:number):P[]=>[0,1,2,4,6,8,10].map(i=>[s*(1.96+.035*Math.max(0,2-i)**2),.18*i+lift,3.5-.72*i])
      f.tube(stone,path(1.24),()=>.128,10)
      f.beam(stone,[s*1.78,-.36,3.96],[s*1.78,1.68,-4.01],.56,.57)
      post(f,s*2.05,0,-3.76,5.61,.35)
      f.turn(stone,s*1.96,3.5,[[1.28,.23],[1.4,.34],[1.66,.21],[1.77,0]],10)
    })
    w.solid(s*2,.05,-3.76,.62,5.55,.65)
    w.solids.push(body(s*1.96,-.13,0,.27,1.27,7.4).applyMatrix4(ramp))
    w.distant.box(stone,s*2,-.35,-3.75,.64,6,.64)
  }
  f.of('bronze',()=>{
    arch(f,0,5.53,-3.76,2.03,2.4,.18,brass)
    arch(f,0,5.59,-3.76,1.68,1.96,.074,brass)
    f.hoop(brass,0,6.2,-3.76,.89,.075)
  })
  w.actor('light',g=>{
    f.rod(brass,[0,7.1,-3.76],[0,6.64,-3.76],.036)
    lamp(f,g,0,6.12,-3.76,1.16)
  })
  w.actor('glass',g=>{
    for(let i=0;i<14;i++){
      const u=i/13
      g.oval(0xf5feff,4*u-2,.3*g.rand(),g.rand()-.5,.52+g.rand()*.44,.17+g.rand()*.33,.39+g.rand()*.51,12)
    }
  },[0,2.24,-5.21])
  grove(w,[['cypress',-5.6,-4,1.04],['apple',6,-2,.93],['rose',-2.9,1.4,1.22],['rose',2.8,.98,1.8]])
})
