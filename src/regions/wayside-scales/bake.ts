import { build, pose, sides, tau } from '../_kit-wayside/model.ts'
import { brass, lamp, post, stone, table } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('weigh-house')
  f.of('granite',()=>post(f,0,0,0,6.5,.72,0x9b7866))
  f.of('bronze',()=>{
    f.turn(brass,0,0,[[6.45,1.13],[6.72,.85],[7,.67],[7.79,.28],[8.1,.4],[8.88,0]],14)
    f.rod(0xc68d52,[0,6.36,-.8],[0,6.36,1.69],.27,.27,12)
    f.hoop(0xb17539,0,6.36,1.58,.71,.14)
  })
  w.solid(0,-.22,0,1.82,7,1.78)
  w.actor('beam',g=>g.of('bronze',()=>{
    for(const s of sides) {
      g.beam(brass,[0,.2,0],[s*4.64,-.16,0],.33,.29)
      g.tube(0x9e6a36,[[0,-.46,0],[s*1.26,-.71,0],[s*3.6,-.58,0],[s*4.65,-.16,0],[s*5.13,.56,0],[s*5.33,1.29,0]],t=>.17-.14*t,10)
      g.hoop(brass,4.65*s,-.16,0,.32,.09)
    }
    g.turn(brass,0,0,[[-.16,.28],[1.6,.1],[2.1,0]],10)
  }),[0,6.36,1.2])
  for(const s of sides){
    w.actor(s===1?'full':'empty',g=>{
      g.of('bronze',()=>{
        g.turn(brass,0,0,[[-3.62,0],[-3.57,.58],[-3.3,1.15],[-2.98,1.64],[-2.85,1.67],[-2.83,1.56],[-3.21,.96],[-3.43,.42],[-3.43,0]],28)
        for(let j=0;j<3;j++)g.at(pose(0,0,0,tau*j/3),()=>g.rod(0xb07c46,[0,-2.92,1.61],[0,0,0],.047))
      })
      if(s>0)g.of('granite',()=>g.turn(0x6f7474,0,0,[[-3.46,.45],[-3.29,.75],[-2.48,.69],[-2.24,.46],[-2.2,0]],10))
    },[s*4.65,6.2,1.2])
    w.distant.rod(brass,[s*4.65,6,1.2],[s*4.65,3,1.2],.05,1.51,8)
  }
  f.at(pose(0,0,-3.71),()=>table(f,4.45,1.46))
  w.solid(0,-.08,-3.71,4.45,1.03,1.46)
  for(let j=0;j<7;j++){
    const r=.13+.035*j,x=1.45-j*.49
    f.of('granite',()=>f.turn(stone,x,-3.59,[[.93,r],[1+r,r*.81],[1.09+r,r*.54],[1.12+r,0]],9))
    f.of('bronze',()=>f.hoop(brass,x,1.14+r,-3.59,.09,.034,9))
  }
  w.actor('light',g=>{for(const s of sides)lamp(f,g,s*1.9,1.34,-3.63)})
  w.distant.turn(stone,0,0,[[-1,1.12],[6.4,.73],[8.62,0]],10)
  w.distant.box(brass,0,5.82,1.2,10.5,.69,.5)
})
