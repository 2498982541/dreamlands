import type { garden } from '../../flora/index.ts'
import { offset } from './plan.ts'
import { box, paint, type City } from './stone.ts'

export function flowers(c:City,plants:ReturnType<typeof garden>) {
  const [ox,,oz]=offset(c.id)
  if(c.id==='celephais') {
    for(let j=0;j<6;j++) {
      const z=-149+j*10.7
      for(const s of [-1,1]) {
        plants.add('rose',-7.3,23,z+s*3.12,j,.96)
        plants.add('iris',7.9,23,z+s*2.6,j,.9)
      }
    }
    for(const s of [-1,1]) for(let i=0;i<4;i++) plants.add('rose',60+10.2*s,29.79+5*i,-79-10*i,i)
  }
  if(c.id==='celephais-gardens') {
    c.slab(136,-324,170,-291,87,65)
    c.stairs(153,-368,65,87,11,44,Math.PI)
    c.part('exedra',157,87,-316)
    for(let j=0;j<5;j++) c.part('balustrade-6',139+j*6,87,-291.5)
    c.stone.push(paint(box(146,87,-292.4,16,.42,1.4),'marble'))
    plants.add('magnolia-tree',149,87,-294-oz,1,.75)
    for(let j=0;j<12;j++) plants.add('rose',139+j*1.26,87.4,-292.4-oz,j,1.08)
    for(const x of [-77,-40,-9,21]) for(let i=0;i<30;i++)
      plants.add(i%4?'lavender':'iris',x-ox+1.5,44,-252-i*1.21-oz,i)
    for(const x of [-107,-23]) for(let i=0;i<49;i++) plants.add('rose',x-ox+1.6,65,-314-i-oz,i)
  }
}
