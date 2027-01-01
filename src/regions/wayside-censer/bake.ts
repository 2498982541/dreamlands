import { build, pose, sides, tau } from '../_kit-wayside/model.ts'
import { arch, brass, iron, post } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('gallows-onyx'),vessel=w.part('censer')
  for(const s of sides)for(const t of sides){
    const x=s*3.2,z=t*2.4
    f.of('onyx',()=>post(f,x,0,z,6.6,.62,0x544663))
    f.of('bronze',()=>{
      f.turn(brass,x,z,[[.48,.68],[.63,.63],[.79,.55],[.87,.60]],12)
      f.turn(brass,x,z,[[6.51,.84],[6.8,.84],[7.57,0]],8)
    })
    f.of('granite',()=>f.rod(iron,[x,6.35,z],[0,9.55,0],.29,.23,9))
    w.solid(x,-.5,z,1.44,7,1.44)
    w.distant.box(iron,x,-1,z,1.3,8,1.3)
    w.distant.rod(iron,[x,6.35,z],[0,9.6,0],.5)
  }
  for(const t of sides) {
    f.of('onyx',()=>{
      arch(f,0,6.39,t*2.4,3.2,2.65,.38,0x655874)
      f.at(pose(t*3.2,0,0,1.57),()=>arch(f,0,6.37,0,2.41,2.35,.32,0x655874))
    })
    f.of('bronze',()=>arch(f,0,6.28,t*2.4,2.81,2.24,.084,brass))
  }
  vessel.of('bronze',()=>{
    vessel.turn(0xb48242,0,0,[[3.72,1.36],[3.89,1.51],[4.01,1.33],[4.34,1.25],[4.6,1.53],[5.26,1.67],
      [5.45,1.51],[5.6,1.67],[5.76,1.6],[5.8,0]],28)
    vessel.turn(brass,0,0,[[5.8,.46],[6.18,.51],[6.5,.2],[6.72,.14],[6.88,0]],16)
    for(let i=0;i<12;i++)vessel.at(pose(0,0,0,i*tau/12),()=>{
      vessel.rod(brass,[0,3.82,1.38],[0,3.27,1.51],.09,.034)
      vessel.hoop(brass,0,4.97,1.61,.24,.068,12)
      if(i%3===0){
        vessel.rod(brass,[0,5.56,1.4],[0,9.46,0],.082)
        for(let j=0;j<6;j++)vessel.hoop(0xd5994a,0,5.97+j*.58,1.26-j*.21,.146,.058,10)
      }
    })
    vessel.turn(0x97613b,0,0,[[-.26,1.13],[.26,1.08],[.62,.6],[.72,.9],[.9,1.29],[1.34,1.51],[1.39,1.39],[.85,.45],[.85,0]],24)
  })
  w.solid(0,-.2,0,2.61,1.58,2.61)
  w.actor('light-rain',g=>{
    for(let i=0;i<30;i++){
      const x=w.rand()*1.55-.77,z=w.rand()*1.55-.77
      g.rod(0xff7629,[x,3.79,z],[x*.7,1.43+w.rand()*1.81,z*.7],.19,.009)
      g.oval(0xffd255,x,1.18+w.rand()*1.64,z,.046,.107,.046)
    }
    g.turn(0xff9e31,0,0,[[1.07,.56],[1.22,1.22],[1.22,0]],24)
  })
  w.distant.turn(brass,0,0,[[3.43,1.42],[5.49,1.72],[9.42,.1]],12)
})
