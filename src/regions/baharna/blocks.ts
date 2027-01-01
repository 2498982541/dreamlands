import type { Matrix4 } from 'three'
import { random } from '../../core/random.ts'
import { at, Body, half, pi, pose, solid, Stone, type Frame, type P, type Paint } from '../_kit-baharna/stone.ts'
import { east, face, lanes, level, quay, west } from './plan.ts'

export const trim=0xe5bf9d, shade=0x776080, tile=0x984439, bronze=0x864728, wood=0x683433
export const granite:Paint=[0x9993a1,1], porphyry:Paint=[0x9a557b,2], paving:Paint=[0xae919e,2]
export const flame:Paint=[0xffc05b,5], brick:Paint=[0xc37855,1], plaster=0xffdab4
const ivory=[0xffe1bd,0xe3b6ad,0xd0b3c2,0xf1c6ae,0xc68263,0xe4c9b8,0xe5ab87]
const roofs=[tile,0x76394a,0xa34d33,0x635073,0x914859]
export const sides=[-1,1]
export class Town {
  ground=new Stone()
  body=new Body()
  far=new Stone()
  distant=new Stone()
  arch=new Stone()
  glass:Matrix4[]=[]
  shutters:Matrix4[]=[]
  niche:Matrix4[]=[]
  vines:Matrix4[]=[]
  trees:Matrix4[]=[]
  jars:Matrix4[]=[]
  lamps:Matrix4[]=[]
  // The reflected elevation stores the position of the actual lit bays.
  lights:P[]=[]
  rng=random('Baharna: porphyry')
}

// Segmental vault. The horizontal bed above the crown takes a whole house.
export function vault(m:Stone,body:Body,f:Frame,r:number,spring:number,rise:number,top:number,d:number,col:Paint,ring:number,n=14) {
  for(let i=0;i<n;i++) {
    const a=pi*i/n, b=pi*(i+1)/n
    const q=(angle:number,w:number,z:number)=>f((r+w)*Math.cos(angle),spring+(rise+w)*Math.sin(angle),z)
    const p=(angle:number,z:number)=>f(r*Math.cos(angle),top,z)
    const A=q(a,0,d),B=q(b,0,d),C=q(b,0,0),D=q(a,0,0)
    m.quad(shade,A,B,C,D)
    body.quad(A,B,C,D)
    for(const z of [0,d]) {
      m.quad(col,q(a,0,z),p(a,z),p(b,z),q(b,0,z))
      const v=z===0?-.13:d+.13, outer=ring*(i===Math.floor(n/2)?1.25:1)
      const paint=i%3?trim:0xcba495
      // Joints between the wedges are drawn by the shader from u.
      m.face([paint,11],[q(a,0,v),q(a,outer,v),q(b,outer,v),q(b,0,v)],[[0,0],[0,1],[1,1],[1,0]])
      m.quad(paint,q(a,outer,z),q(a,outer,v),q(b,outer,v),q(b,outer,z))
      m.quad(shade,q(a,0,z),q(b,0,z),q(b,0,v),q(a,0,v))
    }
  }
  m.quad(col,f(-r,top,d),f(r,top,d),f(r,top,0),f(-r,top,0))
  body.quad(f(-r,top,d),f(r,top,d),f(r,top,0),f(-r,top,0))
}

function front(t:Town,m:Stone,f:Frame,yaw:number,w:number,h:number,col:number,door:boolean) {
  const n=Math.max(1,Math.round(w/3.35)), stories=Math.max(1,Math.round(h/3.75)), bay=w/n, floor=h/stories
  const seed=t.rng()
  for(const wall of [m,t.distant]) wall.face([col,door?4:3,.7+.3*seed],
    [f(-w/2,0,0),f(w/2,0,0),f(w/2,h,0),f(-w/2,h,0)],[[0,0],[n,0],[n,stories],[0,stories]])
  for(let i=0;i<stories;i++) for(let j=0;j<n;j++) {
    const x=bay*(j+.5)-w/2,y=floor*(i+.49)
    if(door && i===0 && j===0) {
      for(const s of sides) m.box(trim,x+s*bay*.307,0,.084,.18,floor*.73,.26,f)
      m.box(wood,x,.015,.05,bay*.559,floor*.73,.084,f)
      m.box(trim,x,floor*.73,.12,bay*.72,.23,.33,f)
      for(const k of [-1,0,1]) m.box(bronze,x+bay*.17*k,.03,.108,.064,floor*.72,.08,f)
      m.box(bronze,x,floor*.36,.138,bay*.55,.094,.079,f)
      continue
    }
    const point=f(x,y,.006)
    t.glass.push(pose(...point,yaw,bay,floor,1))
    if(yaw===0) t.lights.push(point)
    if(t.rng()<.21) t.shutters.push(pose(...point,yaw,bay,floor,1))
  }
}

// Different houses share a tiled eave and the width of a shutter. Roofs
// step up independently of the terrace, often round a shaded loggia.
export function house(t:Town,m:Stone,x:number,y:number,z:number,w:number,d:number,floors:number,abut=false) {
  const {rng}=t
  const h=floors*(3.44+rng()*.46), c=ivory[Math.floor(rng()*ivory.length)]
  const roof=roofs[Math.floor(rng()*roofs.length)]
  const top=y+h
  solid(t.body,x,y,z,w,h+.42,d)
  for(const dir of [0,pi,half,-half]) {
    const width=dir===0||dir===pi?w:d
    const [a,,b]=at(x,y,z,dir)(0,0,(width===w?d:w)/2)
    front(t,m,at(a,y,b,dir),dir,width,h,c,!abut && (dir===0||dir===pi))
  }
  m.box(shade,x,top-.28,z,w+.44,.34,d+.44)
  m.box(trim,x,top+.04,z,w+.81,.26,d+.81)
  if(rng()>.28) {
    const H=top+.25+Math.min(w,d)*(.138+.14*rng())
    const a=w*.5+.54,b=d*.5+.54
    const row=(s:number,p:number,v:number):P[]=>[[x-s,v,z+p],[x+s,v,z+p],[x+s,v,z-p],[x-s,v,z-p]]
    m.band(roof,row(a,b,top+.28),row(a*.53,.26,H))
    t.distant.band(roof,row(a,b,top),row(a*.53,.26,H))
    m.box(0xb56c45,x,H-.04,z,a*1.1,.24,.76)
    const k=x+w*(rng()-.5)*.74,l=z-d*.19
    m.box(c,k,top+.3,l,1,H-top+1.12,1.25)
    m.box(roof,k,H+1.3,l,1.36,.32,1.56)
  } else {
    t.distant.box(tile,x,top,z,w+.77,.46,d+.77)
    for(const s of sides) {
      m.box(c,x+s*w*.48,top+.3,z,.39,.78,d+.31)
      m.box(c,x,top+.3,z+s*d*.49,w,.73,.35)
    }
    t.trees.push(pose(x+w*.34,top+.3,z+d*.24,pi,.42))
    if(w>10 && !abut) {
      const u=x-w*.17
      m.lathe(trim,u,z,[[top+.27,2.97],[top+.65,2.78],[top+1.8,2.63]],12)
      m.lathe(roof,u,z,[[top+1.78,2.95],[top+2.63,2.7],[top+3.72,1.96],[top+4.42,.44]],12)
    }
  }
  if(!abut && floors>1 && rng()<.52) {
    const a=x-.17*w,b=y+h-3.79,l=z+d/2+.54
    m.box(shade,a,b,l,w*.54,.34,1.6)
    m.box(trim,a,b+.34,l+.62,w*.54,.84,.29)
    for(const s of sides) m.box(trim,a+w*s*.25,b+.34,l,.28,.84,1.3)
    t.vines.push(pose(a,b+1.04,l+.79,0,.83+rng()))
  }
}

function crown(t:Town,m:Stone,x:number,y:number,z:number,r:number,h:number) {
  const f=at(x,y,z)
  const ledge=y+h
  const n=18
  const wall=r*Math.cos(pi/n)
  m.lathe(granite,x,z,[[y,r*1.17],[y+1.5,r*1.13],[y+1.89,r],[y+1.98,r*.9],[ledge-5,r*.9],[ledge-4.75,r*1.11]],n)
  solid(t.body,x,y,z,1.71*r,h,1.71*r)
  for(let i=0;i<n;i++) {
    const a=2*pi*(i+.5)/n
    const g=at(x,y+1.89,z,a)
    const [u,v,w]=g(0,0,wall+.014)
    front(t,m,at(u,v,w,a),a,2*r*Math.sin(pi/n),h-6.89,plaster,false)
    m.box(trim,-r*Math.sin(pi/n),0,wall,.63,h-6.89,.61,g)
  }
  for(let i=0;i<n;i++) {
    const a=2*pi*(i+.5)/n
    const g=at(x,ledge-4.75,z,a)
    const [u,v,w]=g(0,0,wall)
    front(t,m,at(u,v,w,a),a,2*r*Math.sin(pi/n),4.8,plaster,false)
    m.box(trim,-r*Math.sin(pi/n),0,wall,.42,4.8,.64,g)
  }
  m.lathe(trim,x,z,[[ledge-.1,r*1.12],[ledge+.4,r*1.17],[ledge+.84,r*1.05]],n)
  m.lathe(0x66547a,x,z,[[ledge+.83,r*1.08],[ledge+.19*r,r],[ledge+.47*r,r*.84],
    [ledge+.7*r,r*.48],[ledge+.82*r,r*.09]],n)
  m.lathe(0xc68341,x,z,[[ledge+.8*r,.69],[ledge+.86*r,.39],[ledge+r,.1]],8)
  for(let i=0;i<n;i+=2) {
    const a=2*pi*i/n
    let prev=f(1.08*r*Math.sin(a),h+.83,1.08*r*Math.cos(a))
    for(const [v,b] of [[.19,1],[.47,.84],[.7,.48],[.82,.09]]) {
      const p=f(b*r*Math.sin(a),h+v*r,b*r*Math.cos(a))
      m.rod(0xc1804d,prev,p,.105,4)
      prev=p
    }
  }
  t.far.lathe(trim,x,z,[[y-.3,r],[ledge,r],[ledge+r*.8,.44]],8)
  t.distant.lathe(granite,x,z,[[y,r*1.18],[y+2,r*1.06]],12)
  t.distant.lathe(0x66547a,x,z,[[ledge,r*1.14],[ledge+r*.47,r*.84],[ledge+r*.83,.61]],12)
}

export function bridges(t:Town,m:Stone) {
  for(const [i,l,k,deep] of [[0,1,9,6],[0,1,23,3],[1,2,13,6],[2,1,18,5],[3,0,9,4],[3,2,17,4],[4,1,12,8],[5,0,18,5]]) {
    const [x,,r]=lanes(i)[l], z=face(i)-k-deep/2
    const y=level(i+1)
    const hand=at(x,y,z-deep/2)
    const sill=8.56-k*.154
    vault(m,t.body,hand,r+.28,sill-3.67,2.96,sill,deep,granite,.42)
    if(deep>=5) house(t,m,x,y+sill,z,2*r+.73,deep,1,true)
    else for(const s of sides) m.box(trim,x,y+sill,z+deep*s*.43,r*2+.62,1,.52)
    for(const s of sides) {
      const b=x+s*(r+.63)
      m.box(granite,b,y-11,z,.98,11+sill,deep+.58)
      m.box(trim,b,y+sill-4.1,z,1.26,.45,deep+.86)
      solid(t.body,b,y-11,z,.98,11+sill,deep+.58)
      t.vines.push(pose(b,y+sill,z+deep*.5+.39,0,.92))
    }
  }
  // The coast road crosses the Yath canal, which the land leaves open.
  const causeway=at(-168.95,0,224.15,Math.atan2(-.603,.798))
  for(const [x,y,w,h,d] of [[0,1.5,8,.38,19],[-3.82,1.88,.4,.62,11],[3.82,1.88,.4,.62,11]]) {
    m.box(granite,x,y,0,w,h,d,causeway)
    solid(t.body,x,y,0,w,h,d,causeway)
  }
  for(const s of sides) {
    m.box(trim,s*3.82,2.5,0,.58,.16,11.2,causeway)
    for(const z of [-5.9,5.9]) {
      m.box(granite,s*3.82,1.5,z,.82,1.45,.82,causeway)
      m.box(trim,s*3.82,2.95,z,1,.2,1,causeway)
    }
  }
  // Two low arches on a pier in the canal, so that the way does not lie on the water.
  m.box(granite,0,-4,0,8.5,5.1,1.3,causeway)
  for(const z of [-8.9,8.9]) m.box(granite,0,-4,z,8.2,5.5,1.5,causeway)
  for(const [a,b] of [[-8.2,-.65],[.65,8.2]]) for(let i=0;i<16;i++) {
    const z=(k:number)=>a+(b-a)*k/16, y=(k:number)=>.1+1.2*Math.sqrt(Math.max(0,1-(k/8-1)**2))
    const u=z(i),v=z(i+1),p=y(i),q=y(i+1)
    m.quad(granite,causeway(4,p,u),causeway(4,1.5,u),causeway(4,1.5,v),causeway(4,q,v))
    m.quad(granite,causeway(-4,q,v),causeway(-4,1.5,v),causeway(-4,1.5,u),causeway(-4,p,u))
    m.quad(shade,causeway(-4,p,u),causeway(4,p,u),causeway(4,q,v),causeway(-4,q,v))
    for(const s of sides) {
      const r=s>0?[u,v,p,q]:[v,u,q,p]
      m.quad(trim,causeway(s*4.09,r[2],r[0]),causeway(s*4.09,r[2]+.3,r[0]),causeway(s*4.09,r[3]+.3,r[1]),causeway(s*4.09,r[3],r[1]))
    }
  }
  crown(t,m,-29,level(6),-130,13.8,32)
  crown(t,m,38,level(6),-129,7.8,24)
  crown(t,m,-119,level(4),-23,5.4,18)
  crown(t,m,105,level(3),23,6,16)
  // The road leaves the last arcade through the zebra yards.
  const gate=at(-96.66,quay,128.4,-.645)
  vault(m,t.body,gate,6,6,3.7,11,4,brick,.74)
  for(const s of sides) {
    m.box(brick,s*8.2,-.1,0,4.4,13,6,gate)
    m.box(trim,s*8.2,12.2,0,5,.72,6.7,gate)
    m.box(tile,s*8.2,12.9,0,5.1,.36,7,gate)
    solid(t.body,s*8.2,-.1,0,4.4,13,6,gate)
    t.lamps.push(pose(...gate(s*5.71,0,3.8)))
  }
}

// Keep a garden, a tavern and the crowns clear of the rows of houses.
export function rows(t:Town,m:Stone,i:number) {
  const z=face(i)-15,y=level(i+1)
  const [l,c,r]=lanes(i)
  const left=Math.min(l[0],l[1])-l[2], right=Math.max(l[0],l[1])+l[2]
  const rows=[[west+2,left],[right,-c[2]],[c[2],r[0]-r[2]],[r[0]+r[2],east-1]]
  if(i===1) rows[2]=[c[2],24]
  if(i===2) rows[3]=[74,94]
  if(i===3) rows[0]=[-108,left]
  if(i===4) rows[1]=[right,-39]
  if(i===4) house(t,m,-10.3,y,-56,8.4,21,2)
  for(const [a,b] of rows) {
    const n=Math.floor((b-a)/11)
    let edge=a
    for(let j=0;j<n;j++) {
      const next=j===n-1?b:a+(b-a)*(j+1)/n+(t.rng()-.5)*3.1
      const w=next-edge-.12,d=15+10*t.rng()
      const v=z+(t.rng()-.5)*(26-d)
      const h=i===3 && edge>=-58 && edge<0 ? 1 : 1+Math.floor(t.rng()*2.8)+(i===5?1:0)
      house(t,m,(edge+next)/2,y,v,w,d,h)
      if(j%3===1) t.trees.push(pose(edge+1.7,y,face(i)-1,t.rng()*6,.52+t.rng()*.38))
      edge=next
    }
  }
  if(i===5) for(const x of [-136,-119,-101,-82,-61,14,61,77,95,110,126])
    house(t,m,x,y,-131,13,18,2+Math.floor(t.rng()*4))
}
