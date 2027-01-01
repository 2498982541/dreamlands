import { build, body, pose, sides, type P } from '../_kit-wayside/model.ts'
import { brass, lamp, stone } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

const neck=(t:number):P=>[4.4-t*8.48,5.71+.83*Math.sin(t*6.28)+t*3.59,0]
export const bake=build(w=>{
  const f=w.part('wind-harp'),c=0x438582
  f.of('coralStone',()=>f.block(0xd1b087,0,-.4,0,10.12,.54,3.42,.24))
  const base=body(0,-.09,0,10.12,.23,3.42)
  const p=base.attributes.position
  for(let j=0;j<p.count;j++)if(p.getY(j)>0)p.setXYZ(j,p.getX(j)*.935,.14,p.getZ(j)*.8)
  w.solids.push(base)
  f.of('copper',()=>{
    for(const s of sides)f.tube(c,[[s*4.75,.12,0],[s*4.36,1.81,0],[s*4.72,3.24,0],[s*4.87,4.24,0],[s*4.39,5.81,0]],t=>.32+.19*t,12)
    f.tube(c,[[-4.39,5.62,0],[-3.91,7.16,0],[-4.07,9.49,0],[-4.63,10.24,0],[-5.46,10.18,0],[-5.93,9.52,0],[-5.61,8.95,0],[-5.03,9.21,0]],t=>.48-.34*t,12)
    f.tube(c,Array.from({length:31},(_,i)=>neck(i/30)),()=>.34,12)
    f.block(c,0,.12,0,9.82,.61,.89)
  })
  w.solid(0,.12,0,9.47,.67,.86)
  for(const s of sides){
    f.of('bronze',()=>f.hoop(brass,s*4.49,5.66,.09,.56,.12))
    w.solid(s*4.48,.11,0,.92,5.74,.93)
    w.distant.rod(c,[s*4.41,0,0],[s*4.41,s>0?5.71:9.56,0],.46)
  }
  f.of('bronze',()=>{
    for(let j=0;j<19;j++){
      const [x,y,z]=neck(.04+j*.051)
      f.rod(brass,[x,.69,z],[x,y,z],.044)
      f.turn(brass,x,z,[[.75,.11],[.94,.14],[1.29,.05]],9)
      f.rod(brass,[x,y,-.54],[x,y,.54],.11)
    }
  })
  for(let i=0;i<9;i++){
    const x=-4.45+i*1.12,h=1.67+(i*5%9)*.29
    f.of('bone',()=>f.at(pose(x,0,-2.51,.1*i-.4),()=>{
      f.turn(stone,0,0,[[-.51,.46],[.41,.34],[h-.79,.19],[h-.3,.33],[h-.14,.53],[h,.49],[h,.39],[h-.26,.21],[h-.6,.11],[h-.65,0]],16)
      f.turn(0xc59367,0,0,[[.46,.35],[.73,.32]],16)
    }))
    w.solid(x,-.32,-2.51,.61,h+.31,.61)
  }
  w.actor('light',g=>{for(const s of sides){
    f.turn(stone,s*3.54,2.42,[[-.5,.48],[.22,.42],[1.34,.35],[1.46,.53],[1.61,.48],[1.61,0]],8)
    lamp(f,g,s*3.54,2.04,2.42,1.21)
    w.solid(s*3.54,-.39,2.42,.91,2.22,.91)
  }})
  w.distant.tube(c,Array.from({length:15},(_,i)=>neck(i/14)),()=>.4)
  for(let j=1;j<9;j++)w.distant.rod(brass,[4.4-j*.848,0,0],neck(j/10),.08)
})
