import { build,pose,Shape } from '../_kit-middle/model.ts'
import { sides,half } from '../_kit-middle/plan.ts'
import { houses,goods } from '../_kit-middle/houses.ts'
import { tufts,arcade } from '../_kit-middle/stone.ts'
import { riverfront,pier } from './site.ts'
import { inputs as kit } from '../_kit-middle/model.ts'
import { inputs as yard,furnish,landOf,paved,strewn,wall } from '../_kit-west/yard.ts'
export const inputs=[...kit,...yard]

const black=0x352c40,cream=0xffd6a3
export const bake=build(w=>{
  const shutters=houses(w,'arcade',riverfront)
  const leaf=new Shape('screens')
  leaf.block(0x613235,.493,-.034,0,.979,1.67,.135,.048)
  for(const y of [.16,1.31]) leaf.ink(1,()=>leaf.box(0xb5803e,.51,y,0,.91,.115,.21))
  for(const [i,poses] of shutters.entries()) w.repeat(i?'east-cedar':'west-cedar',leaf,poses)
  const arch=new Shape('arches'),roof=new Shape('canopies')
  const pierStone=w.part('arcades-onyx'),market=w.part('pilasters-marble')
  const porches=[]
  arch.arch(cream,0,4.14,0,3.41,2.39,1.26,1.33,18)
  arch.arch(0xeab886,0,4.18,.61,3.41,2.39,.29,.28,17)
  roof.block(black,0,7.34,-3.45,7.99,.51,8.52)
  roof.ink(1,()=>roof.block(cream,0,7.79,-3.42,7.96,.32,8.26))
  roof.block(black,0,8.07,.26,7.97,.31,.58)
  for(const k of sides) {
    const x=4.79*k
    for(let i=0;i<=6;i++) {
      const z=24-i*8
      pierStone.turn(black,x,z,[[-.41,.92],[.48,.93],[.52,.81],[.71,.61],[3.69,.49],[3.91,.67],[4.08,.84]],12)
      market.block(cream,x,3.99,z,1.73,.61,1.75)
      pierStone.block(black,x,4.53,z,1.39,3.01,1.41)
      const column=z===8?4:z===-16?-12:z
      market.block(cream,k*12.1,-.32,column,.86,7.82,.94)
      w.solid(x,-.28,z,1.23,8,1.27)
      w.solid(k*12.1,-.33,column,.91,7.8,.92)
      w.distant.box(black,x,-1,z,1.39,9,1.42)
      if(i===6) continue
      porches.push(pose(x,0,z-4,-half*k))
      w.solid(k*8.24,7.39,z-4,8.2,.68,8.01)
      w.distant.box(cream,k*8.24,6.23,z-4,8.2,1.92,8.01)
    }
    const cargo=w.part('freight-onyx')
    for(const j of [0,1,2]) {
      const z=31+j*3.37,x=k*(13.2+j*1.44)
      cargo.block(black,x,-.18,z,3.41,1.57+j*.69,2.69,.19)
      w.solid(x,-.18,z,3.41,1.57+j*.69,2.69)
    }
  }
  const landing=w.part('landing-marble'),cleat=new Shape('cleat'),lines=[]
  cleat.turn(black,0,0,[[-.18,.68],[.21,.68],[.31,.49],[.81,.38],[.94,.61],[1.03,.62],[1.12,.53],[1.12,0]],12)
  for(const k of sides) {
    const y=1.15-w.ctx.site.origin[1]
    landing.block(cream,k*14.18,y-4.2,pier.end+3.21,23.46,4.22,6.83,.14)
    w.solid(k*14.18,y-4.2,pier.end+3.21,23.46,4.22,6.83)
    for(const span of [4.4,14,24]) {
      lines.push(pose(k*span,y,pier.end+5.7))
      w.solid(k*span,y,pier.end+5.7,1.02,1.12,1.01)
    }
  }
  w.repeat('bollards-onyx',cleat,lines)
  w.repeat('arch-marble',arch,porches)
  w.repeat('vault-onyx',roof,porches)
  arcade(w,black,'quay-onyx',30,9.77,7.08,6.62,2.74)
  goods(w,'crate',sides.flatMap(k=>[9,11,13].map((x,i)=>pose(k*x,0,28+i*.26,k*.18,1.41))))
  // The road climbs from the landing over the back of the headland to the gate.
  const level=landOf(w.ctx)
  paved(w.ctx,'paving-pier',level,[[0,pier.end+1],[-1.6,84],[2.6,62],[1.4,44],[0,31],[0,-27]],5.2,0xb9a994)
  furnish(w.ctx,level,[['cart',-6.4,52,.5],['cart',8.6,78,2.8],['barrel',5.8,96.4],['barrel',6.7,96],['sacks',-6.4,95,.4],['crate',-8,94.4,.9],['nets',14,91,.5],['nets',-16,89,-.4],['punt',24,84,1.1,1.2],
    ['bench',5.4,58,-1.5],['well',-9.6,38],...wall([6.6,46],[8.4,60]),...wall([-5.6,64],[-8.4,82]),...wall([12,50],[24,47])])
  strewn(w.ctx,level,w.rand,38,()=>{ const k=w.rand()<.5?-1:1; return [k*(26+22*w.rand()),30+66*w.rand()] },(x,z)=>level(x,z)>-22,.7)
  tufts(w,'sedge',Array.from({length:146},(_,i)=>{
    const x=sides[i%2]*(7+22*w.rand()),z=44+w.rand()*52
    return pose(x,level(x,z),z,i,2.4)
  }),([['umbrella',-22,56,.95],['umbrella',-27,63,.8],['umbrella',19,68,.9],['umbrella',30,42,.85],['olive',14,57,1],['olive',17.5,62,.9],['olive',-13,73,.95],['cypress',-9.4,30.5,.9],['cypress',9.4,30.5,.95],
    ['gorse',-19,80,1],['gorse',21,79,1.1],['gorse',-33,38,1],['lavender',7,49,1],['lavender',7.6,51,1],['cypress',29,-34,1],['cypress',-27,-38,1]] as const)
    .map(([kind,x,z,size])=>[kind,x,level(x,z),z,size] as const))
})
