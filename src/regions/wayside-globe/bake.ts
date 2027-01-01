import { CylinderGeometry } from 'three'
import { build, pose, sides, tau } from '../_kit-wayside/model.ts'
import { brass, slate, stone } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('winter-globe'),ice=w.part('silver-city')
  f.of('onyx',()=>f.turn(0x5e4755,0,0,[[-.64,4.19],[.37,4.19],[.52,3.98],[.77,3.81],[1.44,3.71],[1.66,3.95],[1.81,3.92],[1.87,3.72],[1.87,0]],36))
  f.of('bronze',()=>{
    f.turn(brass,0,0,[[.53,3.99],[.67,3.98],[.72,3.84]],36)
    f.turn(brass,0,0,[[1.43,3.81],[1.64,4],[1.71,3.95]],36)
    for(let j=0;j<20;j++)f.at(pose(0,0,0,j*tau/20),()=>{
      f.hoop(brass,0,1.09,3.78,.24,.058,10)
      f.rod(brass,[0,1.29,3.76],[0,1.57,3.81],.046)
    })
  })
  w.solids.push(new CylinderGeometry(4.14,4.18,2.53,36).translate(0,.81,0))
  ice.of('trim',()=>ice.turn(0xe9ecf1,0,0,[[1.78,3.71],[2.1,3.27],[2.16,0]],32))
  w.actor('light',g=>{
    for(let j=0;j<18;j++){
      const a=j*2.4,d=j?1.26+1.68*w.rand():0,x=Math.sin(a)*d,z=Math.cos(a)*d
      const h=j?2.89+w.rand()*2.5:6.46,r=j?.42:.73
      ice.of('trim',()=>ice.turn(j%3?stone:0xb3bec7,x,z,[[2,r],[h-.23,r*.8],[h-.08,r],[h,r]],8))
      ice.of('slate',()=>ice.turn(j%2?slate:0x7095a2,x,z,[[h-.04,r*1.31],[h+.16,r*1.21],[h+2*r,.13],[h+2.64*r,0]],8))
      for(const s of sides)for(const t of sides)g.box(0xffd486,x+s*r*.57,h-.64,z+t*r*.57,r*.41,.31,r*.38)
    }
  })
  w.actor('glass',g=>g.oval(0x91d3ed,0,4.95,0,5,5,5,40))
  w.actor('light-frost',g=>{
    for(let j=0;j<136;j++){
      const y=w.rand()*7.4-2.61,r=Math.sqrt(22.64-y*y)*(.76+.24*w.rand())
      g.oval(0xe8f9ff,r*Math.cos(j*2.4),5+y,r*Math.sin(j*2.4),.048,.048,.05,5)
    }
  })
  w.distant.turn(0x5e4755,0,0,[[-.51,4],[1.91,3.96]],18)
  w.distant.oval(0x9abdc8,0,4.95,0,5,5,5,20)
})
