import { build, Piece, pi, pose, sides } from '../_kit-wayside/model.ts'
import { brass, chair, lamp, oak } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('chair-lights'),seat=new Piece('beach-chair'),places=[]
  chair(seat,0xbc7b46)
  for(const s of sides)for(let row=0;row<4;row++)for(let j=0;j<5;j++){
    const x=s*(1.48+j*1.18),z=-6.14+row*2.06+.063*x*x
    const a=pi+s*(.042*j+.09*w.rand()),m=pose(x,0,z,a,1.13)
    places.push(m)
    w.solid(x,-.12,z,.73,1.31,.74,a)
    w.distant.box(oak,x,0,z,.71,.59,.73)
    w.distant.box(oak,x,.49,z+.29,.71,.86,.14)
    if(row===3&&j===0&&s===1)f.at(m,()=>{
      f.of('wool',()=>{
        f.block(0x832a31,0,.48,0,.74,.085,.72)
        f.patch(0xc5403b,16,14,(u,v)=>[(u-.5)*.74,.555+.155*Math.sin(u*pi)**2*Math.sin(v*pi)**2
          -.155*Math.exp(-49*((u-.47)**2+(v-.5)**2)),(.5-v)*.72])
        for(const s of sides)f.rod(brass,[.31*s,.52,-.32],[.34*s,.31,-.36],.034,.052)
      })
    })
  }
  w.repeat('beach-chair',seat,places)
  w.actor('light',g=>{
    for(const s of sides){
      f.of('oak',()=>{
        f.block(oak,s*2.91,-.5,4.29,.19,4.25,.19)
        f.beam(oak,[s*2.91,2.58,4.29],[s*2.22,3.39,4.29],.13)
        f.block(oak,s*2.52,3.34,4.29,1.33,.14,.18)
      })
      w.solid(s*2.91,0,4.29,.24,3.77,.24)
      lamp(f,g,s*2.07,2.71,4.29,1.29)
    }
  })
})
