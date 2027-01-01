import { goods } from '../_kit-middle/houses.ts'
import { build, pose, sides, type P, type Piece } from '../_kit-wayside/model.ts'
import { brass, lamp, oak } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

function fish(g:Piece) {
  g.of('plain',()=>{
    g.oval(0x96b5b9,0,0,0,.73,.29,.19,12)
    for(const s of sides){
      g.face(0x557b82,[-.5,.05,s*.04],[-1.14,.41,s*.02],[-.91,0,0],[-1.17,-.39,s*.02])
      g.face(0x83a290,[.19,0,s*.17],[-.13,.19,s*.46],[-.22,-.13,s*.27])
      g.oval(0x302137,.45,.064,.14*s,.061,.061,.038)
    }
    g.face(0x455d63,[.14,.22,0],[-.24,.49,0],[-.38,.21,0])
  })
}
export const bake=build(w=>{
  const f=w.part('shore-net')
  for(const s of sides){
    f.of('oak',()=>{
      f.beam(oak,[s*5.32,-.65,1.44],[s*6.17,7.84,-2.16],.34)
      f.beam(0x81533b,[s*5.52,-.56,-4.21],[s*5.92,6.31,-1.51],.26)
      f.rod(oak,[s*6.07,7.04,-1.81],[s*6.12,7.2,-1.9],.52,.51,10)
      f.rod(0xa57d53,[s*6.07,7,-1.78],[s*7.68,0,.64],.061)
    })
    w.solid(s*5.46,-.44,.81,.56,3.11,1.62)
    w.solid(s*5.52,-.51,-3.69,.36,3.3,.91)
    w.distant.rod(oak,[s*5.32,-.65,1.44],[s*6.17,7.84,-2.16],.24)
  }
  const net=(u:number,v:number):P=>{
    const x=u*2-1
    return [x*(6.1-4.31*v),7.11-3.07*v-(1-x*x)*2.34,-1.86+v*1.9-1.38*Math.sin(Math.PI*v)*(1-x*x)]
  }
  f.of('canvas',()=>{
    for(let j=0;j<=18;j++)f.tube(0xd7bc88,Array.from({length:11},(_,i)=>net(j/18,i/10)),()=>j%18?.037:.082,5)
    for(let j=0;j<=8;j++)f.tube(0xc2aa77,Array.from({length:19},(_,i)=>net(i/18,j/8)),()=>j%8?.036:.093,5)
  })
  w.actor('silver-run',g=>{
    for(let i=0;i<19;i++){
      const x=i*.51-4.51
      g.at(pose(x,3.24+.12*x*x+1.86*w.rand(),w.rand()*1.77-.85,.64*w.rand()-.33,.47+w.rand()*.53)
        .multiply(pose(0,0,0).makeRotationZ(.31*x)),()=>fish(g))
    }
  })
  w.actor('light',g=>{for(const s of sides){
    f.of('bronze',()=>f.rod(brass,[s*5.71,3.53,-.32],[s*5.71,3.53,.85],.06))
    lamp(f,g,s*5.71,2.95,.85)
  }})
  goods(w,'barrel',[pose(3.62,0,.21),pose(4.53,0,-.32),pose(4.77,0,.74)])
  w.solid(4.22,-.27,.21,1.82,1.62,1.31)
  w.distant.tube(0xd7bc88,Array.from({length:13},(_,i)=>net(i/12,0)),()=>.15)
})
