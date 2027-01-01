import { build, Piece, pose, sides } from '../_kit-wayside/model.ts'
import { brass, lamp } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

const ash=0x62535a
export const bake=build(w=>{
  const head=new Piece('lava-faces'),f=w.part('votives')
  head.of('granite',()=>{
    head.at(pose(0,0,0,0,1,1,.76),()=>head.turn(ash,0,0,[[-.52,1.77],[.46,1.71],[.91,1.37],[1.04,.86],[1.69,.74],
      [1.92,.89],[2.6,1.21],[3.27,1.46],[4.13,1.49],[4.84,1.31],[5.2,.74],[5.26,0]],20))
    head.tube(0x816f6c,[[0,3.94,.76],[0,3.32,1.19],[0,2.89,1.6],[0,2.73,1.57],[0,2.77,1.01]],t=>.19+.15*t,9)
    for(const s of sides){
      head.beam(ash,[0,3.77,1.21],[s*1.35,3.98,.74],.31,.59)
      head.oval(0x382c34,s*.65,3.44,1.01,.48,.18,.17,12)
      head.oval(ash,s*1.39,2.92,.23,.28,.92,.42,11)
      head.beam(ash,[s*.36,2.43,.82],[s*1.21,3.17,.74],.48,.41)
    }
    for(const y of [2.08,2.29])head.oval(0x907a71,0,y,.85,.64,.098,.28,12)
    head.turn(0x49404b,0,0,[[4.26,1.51],[4.46,1.56],[4.53,1.39],[4.85,1.4],[4.91,1.31]],18)
  })
  head.of('bronze',()=>{
    for(const s of sides){
      head.hoop(brass,1.45*s,1.97,.37,.36,.086,15)
      head.oval(brass,.61*s,3.48,1.146,.31,.058,.09,9)
    }
  })
  const crowd=[]
  for(const [x,z,k] of [[0,-3,1.57],[-4.37,-3.61,1.08],[4.44,-3.68,.98],[6.79,1.33,.69],[-6.49,2.16,.81],[3.88,1.31,.52],[-3.68,.74,.56]]) {
    // Every brow follows the same summit, even on the far side of the procession.
    const a=Math.atan2(1200-w.ctx.site.origin[0],9185-w.ctx.site.origin[2])-w.ctx.site.yaw
    crowd.push(pose(x,0,z,a,k))
    w.solid(x,-.3,z,2.66*k,5*k,2.19*k,a)
    w.distant.turn(ash,x,z,[[-.4,1.52*k],[4.61*k,1.39*k],[5.1*k,.32*k]],9)
  }
  w.repeat('lava-faces',head,crowd)
  w.actor('light',g=>{
    for(const s of sides) {
      f.of('granite',()=>f.turn(ash,1.97*s,1.83,[[-.41,.43],[.27,.51],[.93,.34],[1,.44],[1.14,.46],[1.14,0]],8))
      lamp(f,g,1.97*s,1.55,1.83)
      w.solid(1.97*s,-.28,1.83,.89,1.41,.89)
    }
  })
})
