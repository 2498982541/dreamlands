import { Shape,pose,ramp,type P,type Works } from './model.ts'
import { sides } from './plan.ts'

// Follow the rope through the lowest part of the crossing. Each timber bay has its own walkable grade.
export function crossing(w:Works,paths:P[][],width:number) {
  const edge=width/2-.05,hemp=0xb79564,oak=0x855235
  const rails=w.part('handline-hemp')
  const posts=new Shape('lashings'),knots=[]
  posts.tube(hemp,[[0,-.14,0],[-.11,.29,0],[0,1.22,0]],t=>.087-.026*t)
  posts.oval(oak,0,1.19,0,.112,.127,.15,7)
  for(const path of paths) {
    for(const [i,[x,y,z]] of path.entries()) {
      if(i) ramp(w,'bridge-oak',oak,path[i-1],[x,y,z],width,.35)
      for(const k of sides) {
        knots.push(pose(x+k*edge,y,z))
        if(!i||i===path.length-1) {
          rails.rod(oak,[x+k*edge,y-3,z],[x+k*edge,y+2,z],.31,.19)
          w.solid(x+k*edge,y-2,z,.45,4,.45)
        }
      }
    }
    for(const k of sides) {
      for(const h of [-.29,1.2]) {
        const line=path.map(([x,y,z]):P=>[x+k*edge,y+h,z])
        rails.tube(hemp,line,()=>h<0?.157:.088,7)
        if(h<0) w.distant.tube(oak,line,()=>.67,4)
      }
    }
  }
  w.repeat('knots-hemp',posts,knots)
}
