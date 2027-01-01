import { build, Piece, pose, sides } from '../_kit-wayside/model.ts'
import { brass, iron, lamp, slate, stone } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

function handle(f:Piece) {
  f.of('bronze',()=>{
    f.hoop(brass,0,-.33,0,.36,.074,22)
    f.turn(0xae7038,0,0,[[-.84,.074],[-.73,.14],[-.64,.13],[-.53,.084]],10)
  })
}
export const bake=build(w=>{
  const f=w.part('stone-doors')
  const ring=new Piece('brass-knockers'),places=[]
  handle(ring)
  for(let j=0;j<13;j++){
    const x=j===0?0:(j%2?-1:1)*(2.96+((j-1)>>2)*2.49)
    const z=j===0?-3.1:(j+1)%4<2?-4.6+j*.21:3.21-j*.15
    const h=j?1.91+w.rand()*1.92:4.7
    const a=-x*.083, m=pose(x,0,z,a)
    f.at(m,()=>{
      f.of('granite',()=>{
        f.block(j%2?0x807886:slate,0,-.65,0,1.78,h+.65,.56)
        f.block(0x585262,0,-.39,0,2.12,.76,.99)
        if(j%3)f.arch(slate,0,h-.032,0,.01,.01,.88,.54)
        else for(const s of sides)f.beam(stone,[s*1.06,h-.1,0],[0,h+.79,0],.28,.8)
        for(const s of sides)f.block(0xb4a49b,s*.76,.25,.28,.19,h-.12,.19)
      })
      f.of('iron',()=>{
        f.block(iron,0,h-.46,.34,.46,.66,.16)
        f.rod(0x88717a,[0,h-.21,.32],[0,h-.21,.64],.16)
        f.rod(iron,[0,h-.97,.26],[0,h-.97,.48],.17)
      })
    })
    if(j)places.push(m.multiply(pose(0,h-.21,.53)))
    else w.actor('toll',handle,[0,h-.21,z+.53])
    w.solid(x,-.5,z,1.8,h+.72,.74,a)
    w.distant.box(slate,x,-1,z,1.8,h+1.5,.74)
  }
  w.repeat('brass-knockers',ring,places)
  w.actor('light',g=>{
    for(const s of sides){
      f.of('granite',()=>f.turn(slate,1.5*s,-2.1,[[-.23,.44],[.29,.46],[1.45,.28],[1.5,.4],[1.64,.4],[1.64,0]],8))
      lamp(f,g,1.5*s,2.1,-2.1,1.2)
      w.solid(1.5*s,0,-2.1,.81,1.61,.81)
    }
  })
})
