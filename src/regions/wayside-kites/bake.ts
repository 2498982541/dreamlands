import { build, pose, sides, type P } from '../_kit-wayside/model.ts'
import { brass, lamp, oak } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('windlasses')
  for(const s of sides){
    const x=s*4.76
    f.of('oak',()=>{
      for(const t of sides){
        f.block(oak,x+t*.91,-.5,0,.27,2.67,.3)
        f.beam(oak,[x+t*.91,.01,-1.21],[x+t*.91,1.62,0],.19)
        f.beam(oak,[x+t*.91,.01,1.21],[x+t*.91,1.62,0],.19)
        f.rod(oak,[x+t*.71,1.49,0],[x+t*.82,1.49,0],.69,.69,18)
      }
      f.rod(0xb48552,[x-1.32,1.49,0],[x+1.32,1.49,0],.4,.4,14)
    })
    f.of('bronze',()=>f.hoop(brass,x,1.48,.13,.61,.11,14))
    w.solid(x,-.22,0,2.25,2.34,.84)
    w.actor(s>0?'east':'west',g=>{
      for(let j=0;j<5;j++){
        const a=(j-2)*2.19-s*1.16,h=3.78+[1,6.1,3,8.21,.6][j],d=-.4-w.rand()*4.23
        const c=[0xb94931,0xdda744,0x4b917f,0xb86842,0x8f3946][s>0?j:4-j]
        g.of('canvas',()=>{
          g.tube(0xe1c295,[[0,0,0],[a*.35,h*.44,d*.58],[a,h,d]],()=>.033,5)
          g.at(pose(a,h,d,.09*a,1+.28*w.rand()),()=>{
            const keel:P=[0,0,.28]
            for(const t of sides){
              const corner:P=[t*1.09,0,0]
              g.face(c,[0,1.34,0],corner,keel)
              g.face(t<0?0xf5d894:c,corner,[0,-1.73,0],keel)
              g.rod(0xe9c785,corner,[0,0,0],.038)
            }
            g.rod(0xd0a978,[0,1.34,0],[0,-1.79,0],.047)
            g.patch(c,13,1,(u,v)=>[s*(1.94*u+.18*Math.sin(8*u)), -1.68-u*1.81+.19*v, .2*Math.sin(8*u)])
          })
        })
        w.distant.rod(0xd6ab70,[x,1.49,0],[x+a,h+1.49,d],.046)
        w.distant.face(c,[x+a,h+2.93,d],[x+a+1.19,h+1.49,d],[x+a,h-.2,d],[x+a-1.19,h+1.49,d])
      }
    },[x,1.49,0])
  }
  w.actor('light',g=>{for(const s of sides)lamp(f,g,s*3.85,2.55,0)})
})
