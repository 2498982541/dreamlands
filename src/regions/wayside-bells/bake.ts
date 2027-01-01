import { build, pose, sides, type Piece } from '../_kit-wayside/model.ts'
import { arch, brass, lamp, slate, stone } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

function bell(f:Piece,x:number,y:number,z:number,k:number) {
  f.of('bronze',()=>f.at(pose(x,y,z,0,k),()=>{
    f.turn(0xb27845,0,0,[[.64,.89],[.64,1.06],[.78,1.03],[.96,.81],[1.31,.68],[1.84,.64],[2.09,.42],[2.18,.15],[2.18,0]],18)
    f.turn(brass,0,0,[[1.52,.69],[1.64,.69]],18)
    f.rod(0x663a23,[0,.22,0],[0,2.36,0],.089)
    f.oval(brass,0,.31,0,.18,.18,.18,10)
  }))
}
export const bake=build(w=>{
  const f=w.part('submerged-belfry')
  for(const s of sides) {
    for(const t of sides) {
      f.of('granite',()=>{
        f.block(0x989898,s*1.79,-.72,-2+t*1.79,.74,4.81,.74)
        f.turn(stone,s*1.79,-2+t*1.79,[[3.88,.62],[4.71,.48],[5.41,.32],[6.43,0]],6)
      })
      w.solid(s*1.79,-.62,-2+t*1.79,.82,5,.82)
    }
    for(const a of [0,1.571])f.at(pose(0,0,-2,a),()=>{
      arch(f,0,2.18,s*1.79,1.71,1.88,.28,stone)
      arch(f,0,2.21,s*1.79,1.4,1.51,.11,0xa8acaa)
      f.block(stone,0,3.91,s*1.79,4.37,.51,.88)
    })
  }
  f.of('slate',()=>f.turn(slate,0,-2,[[4.27,0],[4.27,3.21],[4.51,3.21],[4.84,2.71],[6.54,1.34],[9.58,.25],[10.26,.12]],8))
  f.of('bronze',()=>{
    f.rod(brass,[0,9.61,-2],[0,11.72,-2],.112,.054)
    f.hoop(brass,0,10.61,-2,.47,.09)
  })
  w.actor('great-bell',g=>bell(g,0,-2.21,0,.99),[0,4.29,-2])
  // The buoy feet all mark the same impossible tide.
  for(const [name,x,z,k] of [['ebb',-5.12,1.7,1.16],['flood',5.82,-2.1,.93],['swell',-3.48,5.62,.78]] as const) {
    w.actor(name,g=>{
      g.of('copper',()=>g.turn(0x648683,0,0,[[-1.31,.18],[-.58,.74],[-.23,1.1],[.15,1.03],[.26,.49],[.26,0]],14))
      for(const s of sides)g.of('iron',()=>g.beam(0x544642,[s*.91,.11,0],[s*.21,2.18*k,0],.096))
      bell(g,0,0,0,k*.86)
      g.of('bronze',()=>g.hoop(brass,0,2.11*k,0,.19,.052))
    },[x,2.33,z])
    f.of('iron',()=>f.rod(0x756758,[x,-.4,z],[x,1.73,z],.09))
    w.solid(x,-.5,z,.75,2.5,.75)
    w.distant.turn(0x648683,x,z,[[.99,.11],[2.31,1.06],[3.71,.31]])
  }
  w.actor('light',g=>{for(const s of sides)lamp(f,g,s*1.79,2.07,.34)})
  w.distant.turn(slate,0,-2,[[4.28,3.12],[10.38,.1]],8)
  for(const s of sides)w.distant.box(stone,s*1.79,-.62,-.23,.86,5,.86)
})
