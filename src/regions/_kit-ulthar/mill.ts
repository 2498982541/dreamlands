import type { Vec3 } from '../../core/frames.ts'
import { ink, type Shell } from './shell.ts'

export const hub:Vec3=[0,11.6,3.05]
// Eight sides of weathered shingle on a stone foot, under a red cap.
export function mill(s:Shell) {
  const p=Math.PI/8, ring=(r:number)=>r/Math.cos(p)
  s.turn(0,0,[[-2,ring(4)],[3.1,ring(3.72)]],ink.stone,'rubble',8,p)
  s.turn(0,0,[[3.1,ring(3.72)],[3.1,ring(3.95)],[3.3,ring(3.95)],[3.4,ring(3.6)]],ink.pale,'ashlar',8,p)
  s.turn(0,0,[[3.4,ring(3.6)],[10.2,ring(2.35)]],0x6d6157,'shingle',8,p)
  for(let i=0;i<8;i++) {
    const a=p+i*Math.PI/4, at=(r:number,y:number):Vec3=>[ring(r)*Math.sin(a),y,ring(r)*Math.cos(a)]
    s.rod(at(3.62,3.4),at(2.37,10.2),.13,ink.weathered,'timber',.1,4)
  }
  s.turn(0,0,[[10.1,2.5],[10.2,2.95],[10.5,2.95],[11.6,2.6],[12.7,1.7],[13.3,.5],[13.35,.01]],0x94342c,'shingle',16)
  s.turn(0,0,[[13.2,.2],[13.6,.14],[13.75,.32],[14.05,.3],[14.2,.02]],0x94342c,'plaster',9)
  s.rod([0,11.6,1.2],hub,.24,0x4a3a2e,'timber',.2,8)
}
export function sails(s:Shell) {
  for(let i=0;i<4;i++) {
    const a=i*Math.PI/2+.7
    const p=(u:number,v:number,z=0):Vec3=>[u*Math.sin(a)+v*Math.cos(a),u*Math.cos(a)-v*Math.sin(a),z-.12*v]
    s.rod(p(-.4,0),p(7.4,0),.13,ink.weathered,'timber',.08,5)
    for(const v of [.95,1.75]) s.rod(p(1.5,v),p(7.3,v),.05,ink.weathered,'timber',.05,4)
    for(let k=0;k<9;k++) s.rod(p(1.5+k*.72,-.12),p(1.5+k*.72,1.75),.05,ink.weathered,'timber',.05,4)
    // Half the canvas is reefed.
    const q:[Vec3,Vec3,Vec3,Vec3]=[p(1.6,.05,-.05),p(6,.05,-.05),p(6,1.7,-.05),p(1.6,1.7,-.05)]
    if(i%2) { s.quad(...q,0xd8cbb0); s.quad(q[1],q[0],q[3],q[2],0xd8cbb0) }
  }
  s.box(0,-.3,-.05,.6,.6,.4,0x4a3a2e)
}
