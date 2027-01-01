import { berth, pass, stores } from '../../../src/regions/lelag-leng/site.ts'
import { cottages, kaar } from '../../../src/regions/vornai/site.ts'
import { hill, length, trace } from '../../../src/regions/house-of-worm/site.ts'
import type { Vec3 } from '../../../src/core/frames.ts'

const houses:Vec3[][]=[]
for(const [x,z] of cottages) houses.push([[x,0,z+5],[x,0,z+.71]])
const port:Vec3[][]=[
  [[0,1.15-112,berth-4.2],[0,1.15-112,berth-7],[0,-1,berth-183],[0,-1.25,49],[0,0,22],[0,0,-47]],
  [[pass(-748),382,-748],[pass(-56),0,-56],[pass(-2),0,-2],[0,0,0]],
]
for(const s of [-1,1]) {
  port.push([[0,1.15-112,berth-6],[s*7,1.15-112,berth-6],[s*43,1.15-112,berth-6],[s*46,1.15-112,berth+8]])
  for(let i=0;i<4;i++) {
    const z=8-15*i,x=stores(s,i)
    port.push([[s<0 && i>0?pass(z):0,0,z],[x-s*.7,0,z]])
  }
}
for(const [x,z] of [[11,14],[-13,17]]) port.push([[x,-110.85,berth-6],[x,-110.85,berth-z+1.2]])

export const north:Record<string,Vec3[][]>={
  zobna:[
    [[0,0,31],[0,0,-4.5],[0,-10.08,-30.69],[3,-10.08,-35],[3,-10.08,-52],[-3,-10.08,-52],[-3,-10.08,-34]],
    [[-12,0,2],[19,0,2],[16,0,-22],[15,0,-32],[0,.08,-32]],
  ],
  'house-of-worm':[
    [[0,0,46],[0,0,0],[9,.13,0],[10,.13,31],[14,.13,33],[17,.13,27],[17,.13,-36],[10,.13,-37],[10,.13,0]],
    [[0,0,2],[0,0,-46],[5,hill(5,-50),-50]],
    Array.from({length:18},(_,i):Vec3=>{
      const z=-52-i*4,x=trace(z)
      return [x,hill(x,z),z]
    }),
  ],
  vornai:[
    [[0,0,34],[0,0,-34],[0,31,-length]],
    [[300,-112,kaar(300)],[40,0,kaar(40)],[29.5,0,11.5],[20.5,0,6.8],[13.1,0,1],[7.4,0,-5.9],
      [3.3,0,-13.8],[.8,0,-22.9],[0,0,-33]],
    [[-37,0,-17.3],[33,0,-17.3]], [[-35,0,3],[35,0,3]], [[-34,0,33],[34,0,33]],
    [[-10,0,2],[-10,.07,-7]],...houses,
  ],
  'lelag-leng':port,
  'unknown-lands':[[[0,.09,40],[0,.09,-14]],[[-26,12,-8],[-2,.09,-8]]],
}
