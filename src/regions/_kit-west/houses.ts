import type { Matrix4 } from 'three'
import { Parts,pose,type Build,grid } from './model.ts'
import { sides } from './plan.ts'

export type Roof='gable'|'hip'|'flat'|'vault'|'square'|'flared'
export interface Style {
  wall:number
  roof:number
  beam:number
  trim:number
  top:Roof
}
export interface House {x:number;y:number;z:number;a:number;type:number}

function roof(p:Parts,s:Style,w:number,d:number,h:number,rise:number) {
  const {roof,top,beam,trim}=s
  const l=w/2+.52, r=d/2+.63
  p.box(beam,0,h-.23,0,w+.53,.28,d+.5)
  if(top==='flat'||top==='square') {
    p.box(roof,0,h,0,2*l,.49,2*r)
    for(const k of sides) {
      p.box(trim,k*(l-.42),h+.49,0,.34,.65,2*r-.56)
      p.box(trim,0,h+.49,k*(r-.44),w-.17,.65,.32)
    }
    if(top==='flat' && h>5) {
      for(const k of sides) for(const i of sides) {
        p.post(s.wall,k*2.32,h+.49,i*1.65,.23,2.94,.19,6)
        p.box(beam,k*2.32,h+3.21,i*1.65,.61,.28,.62)
      }
      p.box(trim,0,h+3.46,0,5.91,.28,4.42)
      p.box(roof,0,h+3.74,0,6.22,.33,4.75)
    }
    p.box(beam,l-1.45,h+.49,-r+1.7,1.12,1.7,1.33)
    p.box(roof,l-1.45,h+2.19,-r+1.7,1.45,.19,1.66)
  } else if(top==='vault') {
    const point=(u:number,z:number,a:number)=>[Math.cos(u*Math.PI)*(l-a),h+Math.sin(u*Math.PI)*(rise-a),z] as const
    p.add(roof,grid(14,1,(u,v)=>point(u,(2*v-1)*r,0)))
    for(const k of sides) {
      p.add(trim,grid(14,1,(u,v)=>point(k>0?1-u:u,k*r,(1-v)*.36)))
      p.add(s.wall,grid(14,1,(u,v)=>point(k>0?1-u:u,k*d/2,(1-v)*rise)))
      p.add(beam,grid(14,1,(u,v)=>point(1-u,k*(r-.64*v),.36)))
    }
    p.box(beam,0,h+.025,0,2*l,.18,2*r)
  } else {
    const flared=top==='flared', hip=top==='hip'||flared?r*.66:0
    const profile=(v:number)=>flared?v*(.23+.77*v):v
    const cuts=flared?5:1
    const end=(x:number,y:number,z:number)=>[x,y,z] as const
    for(const k of sides) {
      p.add(roof,grid(1,cuts,(u,v)=>end(k*l*(1-v),h+rise*profile(v),-k*(2*u-1)*(r-v*hip))))
      p.add(beam,grid(1,1,(u,v)=>end(k*l,h-.29+.29*v,-k*(2*u-1)*r)))
      if(hip) {
        p.add(roof,grid(1,cuts,(u,v)=>end(k*l*(2*u-1)*(1-v),h+rise*profile(v),k*(r-hip*v))))
        p.box(beam,0,h-.28,k*(r-.11),l*2,.28,.22)
      } else {
        p.add(s.wall,grid(1,1,(u,v)=>end(k*l*(2*u-1)*(1-v),h+rise*v,k*d/2)))
        for(const j of sides) p.rod(trim,[l*j,h,r*k],[0,h+rise,r*k],.19,.16,5)
      }
    }
    p.rod(trim,[0,h+rise,-r+hip-.21],[0,h+rise,r-hip+.21],.17)
    p.box(beam,0,h-.19,0,2*l,.21,2*r)
  }
}

function house(s:Style,type:number) {
  const {wall,beam,trim}=s
  const p=new Parts(), solid=new Parts(), far=new Parts()
  const w=type===2 && s.top!=='square'?10:8,d=type===1?10:8, floors=type===0?1:type===3?3:2,h=floors*3.8+.52
  const passage=type===4, gap=passage?2.6:1.23, z=d/2
  const shadow=0x231e24
  for(const k of sides) {
    const span=w/2-gap
    p.box(wall,k*(w/2-span/2),-.62,z-.29,span,4.94,.58)
    p.box(beam,k*(gap+.12),-.1,z+.06,.26,3.11,.34)
    p.box(trim,k*(gap+.12),2.86,z+.11,.38,.25,.44)
    p.box(beam,k*(w/2-.15),-.13,z+.03,.29,h,.22)
    p.box(trim,k*(w/2-span/2),-.49,z+.055,span,1.05,.25)
    const x=k*(w/2-.29)
    p.box(wall,x,-.74,0,.58,2.21,d-1)
    p.box(wall,x,2.84,0,.58,h-2.84,d-1)
    for(const j of sides) p.box(wall,x,1.47,j*(d/4+.34),.58,1.37,d/2-1.65)
    p.box(beam,x+k*.27,1.37,0,.43,.14,2.77)
    p.box(beam,x+k*.27,2.81,0,.43,.14,2.77)
    p.box(shadow,x-k*.32,1.43,0,.16,1.43,2.68)
    p.box(trim,x,1.41,0,.16,1.43,.14)
    if(passage) {
      p.box(wall,k*(w/2-span/2),-.64,-z+.28,span,h+.64,.56)
      p.box(beam,k*(gap+.18),-.54,0,.36,3.6,d-1.1)
      solid.box(wall,k*(w/2-span/2),-.65,0,span,h+.65,d)
    }
  }
  if(!passage) {
    if(s.top==='vault') p.box(wall,0,-.67,-z+.27,w,h+.67,.54)
    else {
      p.box(wall,0,-.67,-z+.27,w,2.13,.54)
      p.box(wall,0,2.92,-z+.27,w,h-2.92,.54)
      for(const k of sides) p.box(wall,k*(w*.25+.71),1.46,-z+.27,w*.5-1.42,1.46,.54)
      p.box(shadow,0,1.46,-z+.52,2.92,1.46,.13)
      p.box(trim,0,1.42,-z+.12,.21,1.54,.21)
      p.box(beam,0,1.31,-z,3.22,.19,.56)
    }
    p.box(shadow,0,-.32,z-.67,gap*2+.3,3.4,.21)
    if(s.top!=='vault') for(const k of sides) {
      p.box(beam,k*.573,0,z-.48,1.11,2.96,.13)
      p.box(trim,k*.18,1.13,z-.361,.108,.44,.15)
    }
    solid.box(wall,0,-.78,-.24,w,h+.78,d-.48)
  } else {
    p.box(wall,0,3.04,-z+.28,w,h-3.04,.56)
    p.box(beam,0,3.04,0,w,.17,d)
    solid.box(wall,0,3.04,0,w,h-3.04,d)
  }
  p.box(wall,0,3.04,z-.29,2*gap,1.28,.58)
  p.box(trim,0,3,z+.15,2*gap+.9,.35,.56)
  for(let j=1;j<floors;j++) {
    const y=.52+3.8*j
    p.box(beam,0,y-.12,0,w+.3,.21,d+.33)
    p.box(wall,0,y,z-.066,w+.38,.86,.46)
    p.box(wall,0,y+2.64,z-.066,w+.38,1.16,.46)
    p.box(shadow,0,y,z-.48,w,3,.2)
    p.box(wall,0,y+.86,z-.066,1.46,1.78,.46)
    const post=w*.5-2.11
    for(const k of sides) {
      p.box(wall,k*(2.3+post/2),y+.86,z-.066,post,1.78,.46)
      p.box(beam,k*1.5,y+.75,z+.19,1.91,.18,.66)
      p.box(trim,k*1.5,y+.79,z-.08,.115,1.96,.21)
      p.box(trim,k*1.5,y+2.58,z+.18,1.94,.18,.38)
    }
  }
  const peak=s.top==='flat'||s.top==='square'?1:s.top==='hip'?2.81:s.top==='flared'?4.28:3.64
  roof(p,s,w,d,h,peak)
  far.box(wall,0,-1,0,w,h+1,d)
  if(s.top==='flat'||s.top==='square') {
    far.box(s.roof,0,h,0,w+.8,1.14,d+.8)
    if(s.top==='flat' && h>5) far.box(s.roof,0,h+1,0,5.1,3,4)
  } else for(const k of sides) {
    const cap=far.box(s.roof,0,-.24,0,Math.hypot(w/2,peak),.51,d+.74)
    cap.rotateZ(-k*Math.atan2(peak,w/2)).translate(k*w/4,h+peak*.5,0)
  }
  return {p,solid,far}
}

export function town(b:Build,s:Style,rows:House[]) {
  const groups=new Map<number,Matrix4[]>()
  for(const {x,y,z,a,type} of rows) {
    if(!groups.has(type)) groups.set(type,[])
    groups.get(type)!.push(pose(x,y,z,a))
  }
  for(const [type,places] of groups) {
    const {p,solid,far}=house(s,type)
    b.repeat('house-'+type,p,places)
    for(const m of places) {
      b.solid.join(solid,m)
      b.horizon.join(far,m)
    }
  }
}
