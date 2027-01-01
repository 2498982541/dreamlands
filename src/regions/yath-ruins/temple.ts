import { at, Body, half, pi, solid, Stone, type P, type Paint } from '../_kit-baharna/stone.ts'
import { court, entrance } from './plan.ts'

const adobe:Paint=[0xc6885d,1]
const worn:Paint=[0xd89467,2]
const buried:Paint=[0x84573b,3]

// Rings are stepped inward like corbels. Each successive course carries
// less of the cold light, even with the sun behind the traveller.
function ring(m:Stone,b:Body,x:number,y:number,r:number,rise:number,width:number,depth:number) {
  const n=23, f=at(x,y,0,-half)
  for(let k=0;k<n;k++) {
    const a=pi*k/n,c=pi*(k+1)/n
    const q=(angle:number,w:number,z:number)=>f((r+w)*Math.cos(angle),(rise+w)*Math.sin(angle),-z)
    const row=(angle:number):P[]=>[q(angle,0,0),q(angle,width,0),q(angle,width,depth),q(angle,0,depth)]
    const d=.072+.04*Math.sin(k*2.19)
    const block:Paint=[0xe6a278,2,.78+.19*Math.cos(k*1.35)]
    m.band(block,row(a+.0025),row(c-.0025))
    const tip=(angle:number,w:number)=>q(angle,w,-d)
    m.quad(worn,q(a+.004,.03,0),tip(a+.012,.09),tip(c-.012,.09),q(c-.004,.03,0))
    m.quad(block,tip(a+.012,.09),tip(a+.012,width-.068),tip(c-.012,width-.068),tip(c-.012,.09))
    m.quad(worn,q(a+.004,width-.03,0),tip(a+.012,width-.068),tip(c-.012,width-.068),q(c-.004,width-.03,0))
    const top=(v:number)=>f((r+width)*Math.cos(v),rise+width+.6,.03)
    m.quad(adobe,q(a,width,.16),q(c,width,.16),top(c),top(a))
    b.quad(q(a,0,0),q(c,0,0),q(c,0,depth),q(a,0,depth))
  }
}

export function temple(arch:Stone,m:Stone,body:Body) {
  const f=at(entrance,court,0,-half)
  const base=court+2.93
  for(const [x,w,h,d] of [[10.9,5.25,3.23,1.32],[12.08,4.83,3.04,1.23],[13.23,4.41,2.86,1.61],[14.61,4,2.64,2]]) {
    ring(arch,body,x,base,w,h,1.09,d)
    for(const s of [-1,1]) for(let k=0;k<6;k++) {
      const z=s*(w+.55)
      arch.box(worn,x+d/2,court+k*.49,z,d+.06,.472,1.11)
      if(k===5) arch.box(adobe,x+d/2,base-.32,z,d+.26,.3,1.35)
      if(!k) solid(body,x+d/2,court,z,d,3,1.1)
    }
  }
  for(const s of [-1,1]) {
    arch.box(adobe,14,court-.97,8.45*s,5.19,7.95,4.38)
    solid(body,14,court-.97,8.45*s,5.19,7.95,4.38)
    for(let k=0;k<8;k++) {
      const w=1.58+.12*Math.cos(k*2+s)
      arch.box([0xaa6643,1],11.18,court+.88*k,s*9.1,w,.87,2.39)
    }
    for(let j=0;j<3;j++) {
      const h=(s===1?6.35:5.15)-j*1.32
      const z=s*(12.98+4.6*j)
      arch.box(adobe,15+j*.38,court-4,z,5.2,4+h,4.71)
      solid(body,15+j*.38,court-4,z,5.2,4+h,4.71)
      for(let k=0;k<4;k++) arch.box(worn,14.94+j*.52,court+h,z-1.75+k*1.12,4.92,.26+.51*Math.abs(Math.sin(k+j*5.7)),1.09)
    }
    m.box(buried,31,court-7,s*5.55,30,13,3.12)
    solid(body,31,court-7,s*5.55,30,13,3.12)
    // The collapsed side chambers are open towards the lake.
    for(let k=0;k<4;k++) {
      const x=19+k*7
      arch.box(adobe,x,court-3,s*7.55,6.93,8.4-.63*k,1.21)
      solid(body,x,court-3,s*7.55,6.93,8.4-.63*k,1.21)
    }
  }
  m.box(buried,31,base+2.64,0,30.16,1.1,12)
  solid(body,31,base+2.64,0,30.16,1.1,12)
  arch.box(adobe,14.1,court+6.78,0,5.72,1.53,17.96)
  solid(body,14.1,court+6.78,0,5.72,1.53,17.96)
  for(let i=0;i<16;i++) for(let k=0;k<2+1.43*Math.cos(.95*i);k++)
    arch.box(worn,14.24+k*.23,court+8.31+k*.51,i*1.14-8.56,4.8-k*.46,.49,1.12)
  // Thirty broad treads end on a level landing against an actual wall.
  const entry=[f(-5.47,.018,2),f(5.47,.018,2),f(5.47,.018,-3),f(-5.47,.018,-3)] as const
  m.quad(worn,...entry)
  body.quad(...entry)
  for(let k=0;k<30;k++) {
    const x=15+k*.61,h=court-k*.18
    m.box(buried,x+.305,h-.79,0,.61,.79,8.1)
    m.box([0xe3a67b,3],x+.55,h-.07,0,.18,.082,8.12)
  }
  body.quad([15,court+.02,-4.04],[15,court+.02,4.04],[33.3,1.12,4.04],[33.3,1.12,-4.04])
  m.box(buried,39.15,.26,0,11.7,.84,8.13)
  m.box(buried,45.51,.24,0,1.2,12.94,13.92)
  solid(body,39.15,.26,0,11.7,.84,8.13)
  solid(body,45.51,.24,0,1.2,12.94,13.92)
  for(let k=0;k<3;k++) ring(m,body,19+8*k,7.71-k*1.38,3.76,2.69,.78,1.17)
}
