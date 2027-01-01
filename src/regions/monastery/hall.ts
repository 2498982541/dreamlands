import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { at, Cut, gold, pit, relief, ring, slab, stain, stone, tau } from '../leng/stone.ts'
import { paving } from './plan.ts'
import { altars, centre, deck, well } from './site.ts'

const radial=(a:number,h:number,r:number):Vec3=>[centre+Math.sin(a)*r,h,Math.cos(a)*r]

export function crypt(ctx:BakeContext,body:Cut) {
  const floor=new Cut()
  body.map=at(0,0,0)
  const circle=(r:number,y:number)=>ring(64,a=>radial(a,y,r))
  // The outer floor reaches all four walls. A separate topological hole in the
  // collision mesh follows the innermost arris, without a rail across the drop.
  const outer=ring(64,a=>radial(a,deck,11.3/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)))))
  body.join(circle(well,deck),outer,stone,1)
  floor.join(circle(3.28,deck),outer,paving,.84)
  for(const [x,z,w,d] of [[21.9,0,39.2,43],[-9,-16.4,22.6,10.2],[-9,16.4,22.6,10.2],[-21.65,0,2.7,22.6]]) {
    floor.box(x,deck-.47,z,w,.47,d,paving)
    body.box(x,deck-.47,z,w,.47,d)
  }
  floor.join(circle(well,-.36),circle(well,deck),slab,.71)
  floor.join(circle(well,deck),circle(3.28,deck),slab,.96)
  floor.join(circle(well,-.36),circle(2.84,-5),stone,.29)
  floor.join(circle(2.84,-5),circle(3,-55),pit,.15)
  floor.cap(circle(3,-55),pit,.3)
  body.join(circle(well,0),circle(2.86,-52),stone,1)
  for(const r of [2.81,3.18]) {
    floor.join(circle(r,deck),circle(r+.027,deck+.044),gold,.56)
    floor.join(circle(r+.027,deck+.044),circle(r+.071,deck),gold,.96)
  }
  for(let i=0;i<36;i++) {
    const a=i*tau/36
    floor.face([radial(a-.073,deck+.013,3.02),radial(a,deck+.018,2.9),
      radial(a+.073,deck+.013,3.02),radial(a,deck+.018,3.15)],gold,.76)
  }
  floor.emit(ctx,'well')

  const walls=new Cut()
  const wall=(r:number,y:number)=>ring(12,a=>radial(a-Math.PI/12,y,r))
  const shell=[[4.41,11.16],[4.89,11.16],[5.15,10.81],[5.36,10.81],[5.53,10.5],
    [6.46,9.21],[7.52,7.09],[8.38,4.58],[8.88,1.88],[9.04,.71]]
  for(let i=1;i<shell.length;i++) {
    const [a,r]=shell[i-1],[b,s]=shell[i]
    walls.join(wall(r,a),wall(s,b),i===2||i===4?gold:stone,.54)
    body.join(wall(r,a),wall(s,b),stone,1)
  }
  walls.cap(wall(.71,9.04),stone,.82)
  body.cap(wall(.71,9.04),stone,1)
  for(let i=0;i<12;i++){
    const a=i*tau/12,c=a-Math.PI/12
    const l=at(...radial(a,0,10.78),a+Math.PI)
    if(i!==0){
      body.map=walls.map=l
      body.box(0,0,-.23,5.8,4.63,.46)
      walls.box(0,0,-.27,5.84,4.84,.48,stone,.61)
      walls.face([[-2.84,1.02,0],[2.84,1.02,0],[2.84,4.1,0],[-2.84,4.1,0]],relief,.83)
      for(const [y,h,w] of [[0,.44,.63],[.44,.46,.37],[.9,.14,.57],[4.1,.23,.41],[4.33,.33,.58]])
        walls.box(0,y,-.13,5.77,h,w,slab,.83,.057)
      for(let k=0;k<13;k++) {
        const x=k*.406-2.44
        walls.box(x,.48,.084,.29,.35,.12,slab,.74,.023)
        walls.oval(x,.655,.155,.074,.13,.034,gold,.73,6)
      }
    } else {
      walls.map=body.map=l
      walls.box(0,3.99,-.38,5.87,.81,1.22,slab,.88,.07)
      body.box(0,3.99,-.38,5.87,.81,1.22)
      for(const s of [-1,1]){
        walls.box(s*2.79,0,-.6,.66,4.21,1.46,slab,.73,.06)
        body.box(s*2.79,0,-.6,.66,4.21,1.46)
      }
    }
    const pier=at(...radial(c,0,10.86),c)
    body.map=walls.map=pier
    body.rod([0,0,0],[0,4.74,0],.43,.39,stone)
    walls.loft([[0,.57],[.55,.57],[.69,.39],[.91,.44],[1,.36],[3.93,.32],[4,.41],[4.25,.47],
      [4.31,.61],[4.69,.61]].map(([y,w])=>ring(12,(a,k)=>[w*Math.sin(a)*(k%2?.83:1),y,w*Math.cos(a)*(k%2?.83:1)])),slab,.84)
    for(const s of [-1,1]) for(let k=0;k<6;k++) {
      const x=k*.475
      const pt=(u:number)=>l(s*(2.77-u),3.8+1.37*Math.sin(u*.57),.21)
      walls.map=at(0,0,0)
      walls.rod(pt(x),pt(x+.491),.144,.15,slab,.88)
    }
    walls.map=at(0,0,0)
    for(let k=1;k<shell.length;k++){
      const [y,r]=shell[k-1],[v,d]=shell[k]
      walls.rod(radial(c,y,r-.27),radial(c,v,d-.27),.231,.225,gold,.97,7)
    }
  }
  walls.emit(ctx,'dome')
  for(const [i,name] of altars.entries()) {
    const altar=new Cut(),a=(i+.5)*tau/6
    body.map=altar.map=at(...radial(a,deck,4.39),a)
    body.box(0,0,0,1.78,.99,1.03)
    for(const [y,w,h,d] of [[0,1.86,.16,1.15],[.16,1.73,.11,1.02],[.27,1.54,.51,.84],
      [.78,1.66,.08,.95],[.86,1.84,.15,1.1]]) altar.box(0,y,0,w,h,d,y>.77?stain:slab,.86,.034)
    for(const s of [-1,1]) {
      for(let j=-2;j<=2;j++){
        const x=j*.287
        altar.rod([x-.123,.325,.436*s],[x,.73,.436*s],.031,.044,gold,.65,5)
        altar.rod([x+.123,.325,.436*s],[x,.73,.436*s],.031,.031,slab,.86,5)
      }
    }
    altar.emit(ctx,name)
  }
  return body
}
