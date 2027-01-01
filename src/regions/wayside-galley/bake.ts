import { build, pose, sides, type P } from '../_kit-wayside/model.ts'
import { brass, lamp, oak } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

const pitch=0x473136
function rail(u:number,s:number):P {
  const t=2*u-1
  return [8.17*t,2.64+1.5*t**4,s*(.14+2.1*(1-t*t))]
}
export const bake=build(w=>{
  const f=w.part('black-galley')
  for(const s of sides){
    const edge=Array.from({length:19},(_,i)=>rail(i/18,s))
    f.of('timber',()=>{
      f.patch(pitch,18,5,(u,v)=>{
        const [x,y,z]=rail(s>0?u:1-u,s)
        return [x*(.87+.13*v),y-3.4*(1-v),z*(1-(1-v)**2.34)]
      })
      f.tube(0x8b5538,edge,()=>.16,7)
      f.tube(pitch,[[s*6.39,-.91,0],[s*7.79,1.85,0],[s*8.27,4.21,0],[s*8.63,5.42,0],[s*8.39,6.62,0],[s*7.76,7.11,0],[s*7.1,6.78,0],[s*7.09,6.13,0]],t=>.37-.19*t,10)
    })
    f.of('bronze',()=>{
      f.tube(brass,edge.map(([x,y,z])=>[x*.986,y-.41,z*.994]),()=>.073)
      f.hoop(brass,s*7.86,5.99,0,.75,.12,16)
      for(let i=0;i<8;i++){
        const [x,y,z]=rail((i+3)/13,s)
        f.rod(brass,[x,y-.23,z-.1*s],[x,y-.23,z+.1*s],.21,.21,7)
      }
    })
    w.actor(s>0?'port':'starboard',g=>g.of('oak',()=>{
      for(let j=-3;j<=3;j++) {
        const x=1.32*j
        g.rod(oak,[x,.57,-s*1.61],[x,-1.19,2.36*s],.1,.088,8)
        g.beam(0xc69357,[x,-1.16,2.25*s],[x,-1.97,4.14*s],.39,.146)
      }
    }),[0,2.41,2.05*s])
    w.distant.tube(oak,edge,()=>.42,5)
  }
  f.of('oak',()=>{
    f.patch(0x74503b,18,1,(u,v)=>rail(u,1-2*v))
    f.rod(0x71442b,[0,2.62,0],[0,12.64,0],.26,.11,12)
    f.rod(0x613521,[-4.76,10,-1.38],[4.76,10,1.48],.141)
    for(const s of sides) {
      f.rod(0x754832,[s*7.68,4.06,0],[0,12.27,0],.053)
      f.rod(0x754832,[s*4.62,10,s*1.43],[0,12.41,0],.053)
    }
  })
  const cloth=(u:number,v:number):P=>{
    const x=8.49*(.5-u)
    return [x*(1-.13*v),-v*(4.11-.6*Math.sin(Math.PI*u)+.23*Math.sin(27*u)),
      x*.305+.19*v*Math.sin(28*u)+1.04*Math.sin(Math.PI*v)]
  }
  // A free foot lets the wind lift the canvas without moving the yard.
  w.actor('sail',g=>g.of('canvas',()=>{
    g.patch(0xa45941,20,7,cloth)
    g.tube(0xd59960,Array.from({length:21},(_,j)=>cloth(j/20,1)),()=>.062,5)
  }),[0,10,0])
  w.actor('light',g=>{for(const s of sides)lamp(f,g,s*6.63,3.86,0,1.45)})
  for(let j=-3;j<=3;j++)w.solid(j*2.18,-.45,0,2.29,3.07+(j/3)**4,4.25-.34*j*j)
  w.distant.box(pitch,0,-.84,0,14.98,3.59,3.47)
  w.distant.box(oak,0,2,0,.37,10,.37)
  w.distant.at(pose(0,5.97,0,-.31),()=>w.distant.box(0x95443b,0,0,0,8.37,4.17,.3))
})
