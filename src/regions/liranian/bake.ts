import { build,pose,Parts } from '../_kit-west/model.ts'
import { polar,tau,sides } from '../_kit-west/plan.ts'
export { inputs } from '../_kit-west/model.ts'
export const bake=build(b=>{
  const red=0xa55132, ring=0x61312a
  b.post(red,0,-.22,0,59,.248,59,80)
  b.ring(0x773b2a,0,.014,0,58.74,.094,86)
  const drums=[],p=new Parts()
  p.turn(ring,0,0,0,[[2.02,-.43],[1.98,.72],[1.34,1],[.86,3.7],[.92,4.52],[1.78,6.4],[1.84,6.95],[0,6.95]],14)
  p.turn(0xc17a4a,0,0,0,[[1.93,6.17],[2.04,6.86],[1.99,7.21],[0,7.3]],14)
  for(let j=0;j<10;j++) {
    const a=j*tau/10
    p.rod(0xd59b58,polar(1.63,a,.67),polar(1.94,a+tau/20,6.76),.085)
    p.rod(0xb97043,polar(1.63,a,.67),polar(1.94,a-tau/20,6.76),.07)
  }
  for(let j=0;j<32;j++) {
    const a=(j+.5)*tau/32, s=1.12+.53*Math.cos(3*a)+b.rng()*.52
    const [x,,z]=polar(62+1.5*Math.sin(j*1.2),a)
    drums.push(pose(x,0,z,a,s))
    b.solid.post(red,x,0,z,s*1.84,6.8*s,1.93*s)
    b.horizon.post(red,x,-.4,z,s*1.69,7.7*s,2.04*s,7)
  }
  b.repeat('stone-drums',p,drums)
  const sole=new Parts(),steps=[]
  sole.oval(0x683521,0,.011,0,.151,.024,.069,6)
  sole.oval(0x70351e,.111,.01,.045,.066,.026,.072,5)
  for(const s of sides) for(let j=0;j<5;j++) {
    const r=12+7*j+s*1.3
    for(let i=0;i<64;i++) {
      const a=(i+Math.floor(i/4)*.7+s*.22)*tau/75
      const v=r+.35*Math.sin(i*1.49)+.14*(i%2)
      steps.push(pose(...polar(v,a,.034),a+s*.68*Math.cos(.64*i),1.26))
    }
  }
  b.repeat('steps',sole,steps)
})
