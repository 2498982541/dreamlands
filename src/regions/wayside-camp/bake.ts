import { build, body, pose, sides, type P } from '../_kit-wayside/model.ts'
import { brass, iron, lamp, oak, pot } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('camp'),tent=w.part('pavilions')
  w.actor('light',g=>{
    for(const s of sides){
      const m=pose(4.88*s,0,-3.66,-s*.58,s<0?1.13:.92),cloth=s<0?0x954731:0xe1b37c
      tent.at(m,()=>{
        tent.of('canvas',()=>{
          for(const t of sides) {
            const point=(u:number,v:number):P=>[t*(.18+2.38*v+.064*Math.sin(22*u)),4.2-3.14*v-.52*Math.sin(3.14*v)-.29*Math.sin(3.14*u),u*5.6-2.8]
            tent.patch(cloth,20,9,(u,v)=>point(t>0?u:1-u,v))
            for(const z of [-2.8,2.8]){
              tent.tube(0xeac98a,Array.from({length:10},(_,i)=>point(z>0?1:0,i/9)),()=>.059)
              tent.rod(0xbf9c76,[t*2.5,1.06,z],[t*3.24,.06,z+.22],.044)
            }
            tent.patch(cloth,20,3,(u,v)=>[t*(2.56+.073*Math.sin(22*u)),1.08*(1-v)-.31*Math.sin(3.14*u),u*5.6-2.8])
            tent.face(cloth,[0,4.22,-2.78],[t*2.55,1.06,-2.78],[t*2.55,-.15,-2.78],[0,-.15,-2.78])
            tent.face(cloth,[0,4.19,2.76],[t*2.55,1.06,2.76],[t*2.54,-.12,2.76],[t*1.76,-.08,2.76])
          }
        })
        tent.of('oak',()=>{
          tent.rod(oak,[0,4.2,-3.19],[0,4.2,3.37],.19)
          for(const t of sides){
            tent.beam(oak,[t*1.94,-.32,2.69],[0,4.41,2.69],.18)
            tent.rod(oak,[t*2.47,-.16,-2.7],[t*2.47,1.12,-2.7],.11)
            w.solids.push(body(t*2.43,-.22,0,.34,1.89,5.61).applyMatrix4(m))
          }
        })
        tent.of('wool',()=>tent.block(s<0?0x718478:0x974638,0,-.18,.41,3.92,.26,5.68))
        pot(tent,-1.54,.08,-1,.94,0xd38351)
      })
      w.solids.push(body(0,-.4,-2.7,4.86,3,.18).applyMatrix4(m))
      w.distant.at(m,()=>{for(const t of sides)w.distant.face(cloth,[0,4.2,-2.8],[0,4.2,2.8],[t*2.54,0,2.8],[t*2.54,0,-2.8])})
      const x=s*5.91,z=-.05
      f.of('oak',()=>f.block(oak,x,-.36,z,.18,2.51,.18))
      lamp(f,g,x,2.54,z)
      w.solid(x,-.32,z,.24,2.52,.24)
    }
    for(let j=0;j<10;j++)g.rod(0xff8e2a,[w.rand()-.5,.13,w.rand()-.5],[0,.57+w.rand()*.42,0],.16,.014)
  })
  f.of('iron',()=>{
    for(const s of sides){
      f.rod(iron,[s*.88,-.21,.61],[0,1.94,0],.065)
      f.rod(oak,[s*.71,.13,-.4],[-s*.8,.17,.46],.15)
    }
    f.rod(iron,[0,-.25,-.79],[0,2.09,0],.064)
    f.turn(iron,0,0,[[.79,.16],[.85,.32],[1.1,.44],[1.24,.4],[1.39,.24],[1.43,.27],[1.53,.08],[1.61,0]],16)
    f.hoop(brass,0,1.42,0,.42,.044)
    f.tube(iron,[[.23,1,0],[.53,1.19,0],[.58,1.36,0],[.76,1.42,0]],t=>.14-.07*t,8)
  })
  w.solid(0,-.32,0,1.57,1.98,1.39)
  // Shoes and shoulder folds remain under each empty hood.
  for(const s of sides)f.at(pose(s*2.43,0,1.33,-s*2.01),()=>{
    f.of('wool',()=>{
      f.turn(s>0?0x475662:0x79483a,0,0,[[-.28,.62],[.19,.58],[.38,.4],[.75,.35],[.91,.44],[1.04,.27]],11)
      f.patch(0x694132,16,10,(u,v)=>{
        const a=(u-.5)*4.99+3.14,r=.33-.24*v**4
        return [r*Math.sin(a),.94+v*.56,r*Math.cos(a)-.16*v]
      })
    })
    f.of('leather',()=>{for(const t of sides)f.oval(0x4e3227,.18*t,.14,.54,.14,.14,.33,10)})
    w.solid(s*2.43,-.12,1.33,.86,1.53,.85)
  })
})
