import { build, half, pose, sides, type P } from '../_kit-wayside/model.ts'
import { brass, lamp } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

const bone=0xdac4a1
export const bake=build(w=>{
  const f=w.part('flight-bones')
  for(const s of sides){
    const forearm:P[]=[[s*3.8,-.8,1.4],[s*4.4,1.3,1.1],[s*4.7,3.1,.6],[s*4.6,4.8,0],[s*3.9,6,-.3],[s*2.5,7.2,-.4],[0,7.9,-.6]]
    f.of('bone',()=>{
      f.tube(bone,forearm,t=>.29+.27*Math.cos(3.14*t)**4,12)
      f.oval(0xc5aa87,s*3.97,5.95,-.29,.84,.68,.75,13)
      const spur:P[]=[[s*3.9,6,-.3],[s*5.8,7.4,-1],[s*6.7,9.6,-1.4],[s*6.53,11,-1.2],[s*6.04,11.6,-.96]]
      f.tube(bone,spur,t=>.48*(1-t)+.025,10)
      w.distant.tube(bone,spur,t=>.52*(1-t)+.03)
      for(let j=0;j<5;j++){
        const span=5-j*.66
        const path:P[]=[[s*4,6,-.28],[s*(5+.35*j),5.83+.48*j,-1.3-j*.33],[s*(5.3+span*.64),5.1+.99*j,-2.42],
          [s*(5.5+span*.77),3.4+1.48*j,-2.75+j*.4],[s*(5.3+span*.64),.38+2.18*j,-2+j*.5]]
        f.tube(j%2?bone:0xcbb496,path,t=>.29*(1-t)+.041,9)
        w.distant.tube(bone,path,t=>.37*(1-t)+.073,5)
      }
      for(let j=0;j<7;j++) {
        const y=7.9-.38*j,z=-.55-j*.87
        if(s>0)f.oval(bone,0,y,z,.64,.48,.61,12)
        if(s>0)f.rod(0xb7a182,[0,y,z],[0,y+1.15,z-.61],.31,.047)
        f.tube(bone,[[0,y,z],[s*1.23,y-.24,z],[s*2.24,y-1,z+.08],[s*2.92,y-2.36,z+.18],[s*2.61,y-3.8,z+.5]],
          t=>.24*(1-t)+.055,8)
      }
    })
    f.of('bronze',()=>{
      for(let j=0;j<3;j++)f.at(pose(s*(4.62-j*.049),4.46+j*.18,.05).multiply(pose(0,0,0).makeRotationX(half)),
        ()=>f.hoop(brass,0,0,0,.39,.074,14))
      f.rod(brass,[s*2.47,7.1,-.36],[s*2.47,4.2,-.36],.067)
    })
    w.solid(s*4.28,-.3,1.12,1.38,4,1.34)
    w.distant.tube(bone,forearm,()=>.58)
  }
  w.actor('light',g=>{for(const s of sides)lamp(f,g,s*2.47,3.49,-.36,1.6)})
  w.distant.rod(bone,[0,8,0],[0,5.54,-6],.76,.46)
})
