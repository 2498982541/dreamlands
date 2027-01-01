import { north } from './north.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { sides } from '../../../src/regions/_kit-rim/plan.ts'
import { hill } from '../../../src/regions/forbidden-lands/site.ts'

const tombs:Vec3[][]=[]
for(const s of sides) {
  tombs.push([[0,0,4],[s*20,0,4],[s*20,0,34]],[[s*8,0,4],[s*8,0,-24],[s*25,0,-24]])
  for(const z of [-17,-4,13,26]) tombs.push([[s*(z<0?8:0),0,z],[s*(z<0?11.3:5.3),0,z]])
  for(const z of [12,26]) tombs.push([[s*20,0,z],[s*24.3,0,z]])
  for(const x of [6,19]) tombs.push([[s*x,0,-23],[s*x,0,-26.3]])
}
const springs:Vec3[][]=[]
for(let i=0;i<4;i++) {
  const a=i*Math.PI/2
  springs.push([[46,6.5],[33,6.5],[12,0],[4.34,0]].map(([r,y])=>[r*Math.sin(a),y,r*Math.cos(a)]))
}
for(const a of [.42,1.04,1.31,1.94,2.3,2.83,3.48,3.86,4.27,5.1,5.44,5.79]) {
  const i=springs.length-4
  springs.push([32.92,35+i%3*1.3-.68].map(r=>[r*Math.sin(a),6.5,r*Math.cos(a)]))
}
export const courses:Record<string,Vec3[][]>={
  ...north,
  'zulan-thek':[[[0,0,52],[0,0,-3.49]],...tombs],
  'forbidden-lands':[
    [[0,hill(0,38),38],[0,0,0],[0,hill(0,-38),-38]],
    ...sides.map(s=>[[-52,0,s*3.4],[-5,0,s*3.4],[52,0,s*3.4]] as Vec3[]),
  ],
  gak:[...springs,[[0,0,9],[0,.18,0]],[[29,6.5,29],[21,5.5,21],[7,0,7],[3.2,0,3.2]],
    Array.from({length:17},(_,i):Vec3=>[9*Math.sin(i*Math.PI/8),0,9*Math.cos(i*Math.PI/8)])],
  'city-not-well':[
    [[0,-4,58],[0,0,38],[0,0,28],[-24,0,28],[22,0,28]],
    [[0,0,35],[38,-2,35],[39,-1.77,-34],[-39,-1.77,-34],[-39,-2,35],[0,0,35]],
    [[-25,19.04,-15],[-17,19.04,-15]],
  ],
  mhor:[[[-12,0,0],[0,.18,0],[10,.18,0],[246,-106.02,0],[259,-106.97,0],[271,-107.845,0]]],
  ishara:[
    [[16,0,0],[0,.16,0],[-12,.16,0],[-36,-.03,0],[-49,-.03,0]],
    [[-36,.12,-28],[-36,-.03,0],[-36,.12,30]],
  ],
}
