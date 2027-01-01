import { Vector3 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { Form, pose, sides, tau, type P } from './form.ts'

const quartz=[0xc3d4ff,0xa0f4e0,0xb7a8f4,0xffe9b7,0x8588cb,0xeaefff,0xdba2de,0xace6fa,0x648cce]
function tint(m:Form) {
  return quartz[Math.floor(m.rand()*quartz.length)]
}

export function shard(m:Form,start:P,tip:P,w:number) {
  const a=new Vector3(...start), b=new Vector3(...tip)
  const axis=b.clone().sub(a).normalize()
  const side=new Vector3(0,0,1).cross(axis).normalize()
  const normal=axis.clone().cross(side)
  const rotation=m.rand()*tau
  const ring=Array.from({length:6},(_,i)=>{
    const u=rotation+tau*i/6
    const out=side.clone().multiplyScalar(w*Math.cos(u)).addScaledVector(normal,w*.69*Math.sin(u))
    const foot=a.clone().addScaledVector(out,1.23)
    const shoulder=b.clone().lerp(a,.18+m.rand()*.14).add(out)
    return [foot.toArray(),shoulder.toArray()]
  })
  for(let i=0;i<6;i++) {
    const [base,p]=ring[i],[next,q]=ring[(i+1)%6]
    m.face(tint(m),base,next,q,p)
    m.face(tint(m),p,q,tip)
  }
}

function point(s:number,t:number,angle:number,scale:number):P {
  const x=163*(1-t**1.58)
  const y=-19+204*t+22*Math.sin(Math.PI*t)
  const width=scale*(48-37*t)*Math.cos(angle)
  const a=Math.atan2(257*Math.pow(t,.58),204+69*Math.cos(Math.PI*t))
  const d=scale*(53-35*t)*Math.sin(angle)
  return [s*(x+width*Math.cos(a)*(1-t)),y+width*Math.sin(a),134+d-8*Math.sin(t*3.14)]
}

export function span(m:Form,shape:Form,body:Form) {
  for(const s of sides) {
    const spine=Array.from({length:11},(_,k)=>Array.from({length:12},(_,i)=>
      point(s,k*.1,tau*i/12,k===10?1:.8+m.rand()*.38)))
    for(let i=0;i<12;i++) for(let k=0;k<10;k++) {
      const j=(i+1)%12
      const a=spine[k][i], b=spine[k+1][i], c=spine[k+1][j], d=spine[k][j]
      for(const o of [m,body]) {
        o.face(tint(m),a,s>0?b:c,s>0?c:b)
        o.face(tint(m),a,s>0?c:d,s>0?d:c)
      }
    }
    for(let k=0;k<5;k++) {
      const a=point(s,k/5,0,0),b=point(s,(k+1)/5,0,0)
      shape.rod(0xd2bfff,a,b,44-6*k,38-6*k,5)
    }
    // The long crystals climb the outside and lean in with the grain of the arch.
    for(let i=0;i<132;i++) {
      const t=.86*m.rand(), angle=tau*m.rand()
      const length=.11+Math.pow(m.rand(),2)*.25
      const start=point(s,t,angle,.56)
      const tip=point(s,Math.min(1,t+length),angle+.23*m.rand(),.92+m.rand()*.42)
      shard(m,start,tip,(4+length*23)*(1-.49*t))
    }
    for(const z of [-1,1]) for(let j=0;j<4;j++) {
      const p=point(s,.23+j*.118,z*.95,.74)
      const q=point(s,.41+j*.133,z*.86,1.84)
      shard(m,p,q,9.5-j)
    }
  }
  shard(m,[-32,163,134],[0,198,135],12)
  shard(m,[29,166,135],[0,198,135],10)
}

export function crystal(ctx:BakeContext,name:string,pivot:P,yaw:number,draw:(m:Form)=>void) {
  const m=new Form(name)
  m.at(pose(0,0,0,0,1/8),()=>draw(m))
  ctx.mesh({name,position:pivot,geometry:m.geometry(),ink:0,tone:1},{repeated:true,authored:true})
  ctx.place(name,[pose(...pivot,yaw,8)])
}
