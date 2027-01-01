import { CylinderGeometry } from 'three'
import { build, pose, sides, tau } from '../_kit-wayside/model.ts'
import { brass, iron, oak, slate, stone } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('unlit-tower')
  f.of('limestone',()=>f.turn(0xdccbb4,0,-2.21,[[-.64,3],[.7,3],[.91,2.68],[5.68,2.35],[6.12,2.54],[6.28,2.54],[6.31,2.32],
    [10.3,1.85],[10.47,2.11],[10.82,2.36],[11,2.79],[11.32,2.81],[11.4,2.69],[11.4,0]],24))
  f.of('brick',()=>f.turn(0xa8644a,0,-2.21,[[6.38,2.35],[7.93,2.19]],24))
  f.of('slate',()=>f.turn(slate,0,-2.21,[[14.27,0],[14.27,2.55],[14.51,2.51],[15.36,1.31],[16.77,.16],[17.26,0]],12))
  f.of('iron',()=>{
    f.turn(iron,0,-2.21,[[11.32,1.96],[11.79,1.99],[11.91,1.8],[11.91,0]],16)
    for(let j=0;j<12;j++) f.at(pose(0,0,-2.21,tau*j/12),()=>{
      f.rod(iron,[0,11.43,1.82],[0,14.27,1.82],.1)
      f.rod(iron,[0,11.34,2.63],[0,12.32,2.63],.06)
      f.rod(iron,[0,12.32,2.63],[1.315,12.32,2.28],.058)
    })
  })
  for(let j=0;j<5;j++)f.at(pose(0,0,-2.21,1.64*j),()=>{
    const y=j?2.86+j*1.3:.02,r=j?2.76-y*.09:2.62,k=j?.56:1
    f.at(pose(0,y,r,0,k),()=>{
      f.of('oak',()=>f.block(j?0x382630:oak,0,-.04,0,1.64,2.62,.31))
      f.of('trim',()=>{
        f.arch(stone,0,2.31,0,.79,.69,.26,.76)
        for(const s of sides)f.block(stone,.9*s,0,0,.26,2.33,.77)
        f.block(stone,0,-.16,0,2.29,.24,.91)
      })
    })
  })
  w.solids.push(new CylinderGeometry(2.54,2.96,6.7,24).translate(0,2.76,-2.21))
  f.of('granite',()=>f.turn(slate,0,3.4,[[-.64,1.55],[.42,1.46],[.71,1.11],[1.31,.84],[1.39,1.31],[1.54,1.29],[1.54,0]],18))
  w.solid(0,-.31,3.4,2.38,2.53,2.31)
  w.actor('lens',g=>g.of('bronze',()=>{
    g.turn(brass,0,0,[[1.48,1.25],[1.71,1.31],[1.71,0]],18)
    for(const y of [1.84,3.41])g.turn(brass,0,0,[[y,1.04],[y+.11,1.09]],18)
    for(const s of sides){
      g.hoop(brass,0,2.66,s*.91,.83,.105)
      g.rod(brass,[s*1.08,1.64,0],[s*1.08,3.63,0],.094)
      g.patch(0xa26435,12,4,(u,v)=>[s*1.06*Math.cos(1.61*u-.81),1.85+v*1.66,1.06*Math.sin(1.61*u-.81)])
    }
    g.turn(brass,0,0,[[3.43,1.13],[3.62,1.31],[3.72,1.29],[4.31,.22],[4.54,0]],14)
  }),[0,0,3.4])
  w.actor('light',g=>{
    g.oval(0xffc362,0,2.68,3.4,.86,.86,.86,18)
    for(const s of sides)g.oval(0xffdc8a,0,2.68,3.4+s*.86,.71,.71,.19,16)
  })
  w.distant.turn(stone,0,-2.21,[[-1,3],[11.8,1.93],[14.23,1.86],[16.91,0]],14)
  w.distant.turn(brass,0,3.4,[[-1,1.36],[3.63,1.31],[4.42,0]],10)
})
