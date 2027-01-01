import { garden } from '../../flora/index.ts'
import { pose, Shape, type Works, type P } from './model.ts'
import { tau } from './plan.ts'

export function forest(w:Works,positions:P[],dark=false) {
  // The wood of Parg stands in the terraced trees that grow only there.
  const grown=garden(w.ctx)
  const branches=new Shape('wet-bark')
  const bark=dark?0x605978:0x9a8079
  branches.tube(bark,[[0,-3,0],[-.3,.8,0],[.28,4,0],[-.45,11,.67],[.36,17,-.7],[.27,24,1.15]],t=>1.44-1.24*t**.62,9)
  const {rand}=branches
  for(let i=0;i<6;i++) {
    const a=i*2.4,x=Math.cos(a),z=Math.sin(a)
    branches.tube(bark,[[0,2.6,0],[1.51*x,.28,1.51*z],[3.06*x,-.47,3.06*z]],t=>.68-.55*t,5)
    const r=7.8-.73*i,y=15+i*1.59
    branches.tube(bark,[[0,y-5,0],[x*r*.79,y-1.8,z*r*.6],[r*x,y,z*r]],t=>.51-.39*t,6)
    branches.rod(bark,[x*r*.7,y-2,z*r*.6],[x*r-2*z,y+.4,z*r+x*2],.31,.05)
    if(dark) {
      branches.tube(0x756281,[[x*r,y,z*r],[x*r+1,y+2.24,z*r+1],[x*r+2,y+3.6,z*r]],t=>.17-.14*t,4)
    }
  }
  const placements=positions.map(([x,y,z],i)=>{
    const s=.76+rand()*.73,m=pose(x,y,z,rand()*tau,s)
    w.solid(x,y-2,z,s*1.54,7*s,s*1.54)
    if(i<23) w.distant.at(m,()=>{
      w.distant.rod(bark,[0,-6,0],[0,23,0],1.88,.76,5)
      for(let j=0;j<3;j++) {
        const a=j*2.4
        w.distant.rod(dark?bark:0x548669,[0,14+j*2,0],[9*Math.sin(a),20+j*2,9*Math.cos(a)],dark?1:3.7,dark?.2:1,4)
      }
    })
    return m
  })
  if(dark) return w.repeat('trunk-ebony',branches,placements)
  for(const [i,m] of placements.entries()) {
    const [a,b,c]=m.elements, size=Math.hypot(a,b,c)
    grown.add(i%5?'parasol':'elm',m.elements[12],m.elements[13],m.elements[14],i*2.4,size*1.7)
  }
  grown.bake()
}
