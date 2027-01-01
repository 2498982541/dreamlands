import type { Vec3 } from '../../core/frames.ts'
import { Paint, pose, tau } from '../hatheg-kla/paint.ts'
import type { Town } from './plan.ts'

export const wood=0x643e2d,dark=0x362b2b,clay=0xb7653f,gilt=0xdda052,cream=0xe1c495,soot=0x201c21
export const trade={
  ilarnek:{wall:0xd7ac76,dust:0x997452,tile:0x277673,wool:0x9b4436},
  thraa:{wall:0xd6955f,dust:0xa26946,tile:0xa8371b,wool:0xe29c31},
  kadatheron:{wall:0xc2785f,dust:0x945043,tile:0x364f72,wool:0x4d698b},
}

export class Mason extends Paint {
  turn(x:number,z:number,profile:number[][],n=12){
    const point=(i:number,k:number):Vec3=>{
      const [y,r]=profile[k],a=tau*i/n
      return [x+r*Math.sin(a),y,z+r*Math.cos(a)]
    }
    for(let k=1;k<profile.length;k++) for(let i=0;i<n;i++){
      const a=point(i,k-1),b=point(i+1,k-1),c=point(i+1,k),d=point(i,k)
      const rgb=profile[k][2]
      if(profile[k-1][1]) this.tri(a,b,d,rgb,.96+.044*Math.sin(i*5.5))
      if(profile[k][1]) this.tri(d,b,c,rgb)
    }
  }
  jar(x:number,y:number,z:number,h:number,col:number){
    this.turn(x,z,[[0,.15],[.23,.24,col],[.49,.32,col],[.66,.34,col],[.72,.33,gilt],[.83,.29,col],
      [.9,.16,col],[.96,.15,dark],[.98,.19,col],[1,.18,cream],[1,.14,clay],[.87,.14,soot],[.86,0,soot]]
      .map(([a,b,c])=>[y+a*h,b*h,c]),h>1.4?18:9)
    for(const s of [-1,1]){
      this.rod([x+s*h*.17,y+h*.91,z],[x+s*h*.36,y+h*.87,z],h*.037,h*.034,col,5)
      this.rod([x+s*h*.36,y+h*.87,z],[x+s*h*.31,y+h*.64,z],h*.035,h*.048,col,5)
    }
  }
  arch(x:number,y:number,z:number,w:number,rise:number,band:number,depth:number,col:number,n=13){
    const q=(i:number,k:number,t:number):Vec3=>{
      const a=Math.PI*i/n
      return [x+(w*.5+k*band)*Math.cos(a),y+(rise+band*k)*Math.sin(a),z+t*depth]
    }
    for(let i=0;i<n;i++) {
      const a=q(i,0,1),b=q(i,1,1),c=q(i+1,1,1),d=q(i+1,0,1)
      const u=q(i,0,0),v=q(i,1,0),l=q(i+1,1,0),r=q(i+1,0,0)
      this.quad(a,b,c,d,col,i%2?.84:1)
      this.quad(r,l,v,u,col,.74)
      this.quad(a,d,r,u,col,.5)
      this.quad(c,b,v,l,col)
    }
  }
  window(x:number,y:number,z:number,w:number,h:number,col:number){
    const t=y+h-w*.5
    this.quad([x-w/2,y,z+.061],[x+w/2,y,z+.061],[x+w/2,t,z+.061],[x-w/2,t,z+.061],soot)
    this.grid(8,1,(u,v)=>[x+w*(u-.5),t+w*v*Math.sqrt(u*(1-u)),z+.057],dark)
    this.arch(x,t,z+.04,w,w*.5,.142,.18,col,9)
    for(const s of [-1,1])this.box(x+s*(w+.14)*.5,y,z+.13,.14,t-y,.18,col)
    this.box(x,y-.18,z+.12,w+.52,.19,.45,col)
    for(const k of [-.24,0,.24])this.box(x+w*k,y,z+.106,.069,t-y+w*.275,.08,wood)
  }
  awning(x:number,y:number,z:number,w:number,d:number,rgb:number){
    const cloth=(u:number,v:number):Vec3=>[
      x+(u-.5)*w,y-.45*v-.43*Math.sin(v*Math.PI)+.13*Math.cos(u*tau)+.045*Math.cos(6*tau*u),z+v*d,
    ]
    for(let i=0;i<7;i++){
      const col=i===1||i===5?cream:rgb
      this.grid(4,6,(u,v)=>cloth((i+u)/7,v),col)
      this.grid(4,6,(u,v)=>cloth((i+u)/7,1-v),col,.67)
      this.grid(5,1,(u,v)=>{
        const [a,b,c]=cloth((i+u)/7,1)
        return [a,b-(1-v)*(.21+.17*Math.sin(Math.PI*u)),c]
      },col)
    }
    for(const side of [-1,1]){
      const X=x+side*w*.5
      this.rod([X,y-.42,z+d],[X,y+.12,z],.079,.098,wood)
      this.rod([X,y-.52,z+d],[X,y-1.52,z],.078,.093,wood)
    }
    this.rod([x-w*.52,y-.44,z+d],[x+w*.52,y-.44,z+d],.073,.073,wood)
  }
}

export function house(id:Town,kind:number){
  const {wall,dust,tile,wool}=trade[id]
  const g=new Mason(),shell=new Mason(),detail=new Mason(),glass=new Mason(),far=new Mason()
  const w=[9.8,10,8.8,9.6][kind],d=[7,8,7.6,7][kind],t=kind===2?5.1:4.34
  const face=d*.5, high=kind===1||kind===3&&id!=='thraa'
  const colour=[wall,dust,wall,cream][kind],door=(kind%2?1:-1)*1.53
  const height=high?8.38:t
  for(const s of [-1,1]){
    const x=s*w*.5,a=door+s*1.23,b=x-s*.56
    g.quad([x,-1,s*face],[x,-1,-s*face],[x,t,-s*face],[x,t,s*face],colour,.88)
    g.box((a+b)/2,.75,face-.32,Math.abs(a-b),t-.75,.64,colour)
    g.box((a+b)/2,-.48,face-.16,Math.abs(a-b),1.23,.55,dust)
    g.box(x-s*.29,-.46,face-.26,.74,t+.78,1.11,dust)
  }
  g.quad([w/2,-1,-face],[-w/2,-1,-face],[-w/2,t,-face],[w/2,t,-face],colour)
  g.box(door,3.03,face-.29,2.46,t-3.03,.58,colour)
  g.box(door,.04,face-.54,2.46,3,.14,wood)
  g.box(door,-.12,face-.16,3.1,.3,1.23,dust)
  detail.arch(door,2.37,face-.51,2.36,.86,.36,.75,dust)
  for(const s of [-1,1]){
    detail.box(door+s*1.36,0,face-.11,.35,2.4,.7,dust)
    detail.box(door+s*.52,.32,face-.43,.94,2.43,.13,dark)
    for(let i=0;i<4;i++)detail.box(door+s*(.17+.26*i),.37,face-.35,.219,2.32,.095,wood)
    detail.oval(door+s*.26,1.33,face-.26,.084,.088,.07,gilt)
  }
  const window=(m:Mason,x:number,y:number,z:number)=>{
    m.window(x,y,z,1.12,1.82,dust)
    glass.box(x,y+.07,z+.074,1.05,1.21,.017,gilt)
  }
  window(g,-door*1.19,1.16,face)
  for(const s of [-1,1]){
    const side=new Mason()
    side.window(-.4,1.22,w/2,1,1.7,dust)
    if(high) side.window(-.6,t+1.12,w/2,1.2,1.64,dust)
    g.add(side,pose(0,0,0,s*tau/4))
    g.box(s*(w/2-.36),-.4,-face+.47,.91,height+.72,1.14,dust)
  }
  g.box(0,t-.36,0,w+.35,.43,d+.52,dust)
  if(high){
    g.box(0,t+.05,-.46,w,3.65,d-.92,colour)
    for(const u of [-1,0,1])window(g,u*2.47,t+.85,face-.92)
    if(kind===1){
      g.box(0,t-.15,face-.1,w-.7,.31,2.64,wood)
      for(let x=-4;x<=4;x++){
        detail.box(x,t-1.03,face+1.01,.105,2.21,.123,wood)
        detail.rod([x,t-.14,face+1.18],[x,t-1,face],.12,.09,wood)
      }
      detail.box(0,t+1,face+1.07,8.2,.15,.17,wood)
      detail.awning(0,t+3.5,face-.95,w-.3,2.48,wool)
    }
  }
  g.box(0,height-.49,-.34,w+.42,.42,d+.2,wood)
  g.box(0,height-.18,-.33,w+.72,.31,d+.51,dust)
  g.box(0,height+.13,-.33,w+.41,.22,d+.23,tile)
  for(const side of [-1,1]) {
    g.box(side*w*.48,height+.32,-.32,.41,.68,d-.09,colour)
    g.box(0,height+.34,-.32+side*(d*.5-.21),w-.59,.64,.44,colour)
    for(let j=0;j<7;j++) {
      const x=(j-3)*(w-1)/6
      detail.box(x,height-.79,side*(d*.5-.21)-.28,.24,.37,1.01,wood)
    }
  }
  if(id==='thraa'){
    const rise=kind%2?1.34:2.37
    for(const s of [-1,1]){
      const x=s*w*.46
      const p=(u:number,v:number):Vec3=>[x*(1-v),height+.95+rise*v,(d+.36)*(u-.5)-.34]
      g.grid(1,1,(u,v)=>p(s>0?1-u:u,v),tile)
      far.grid(1,1,(u,v)=>p(s>0?1-u:u,v),tile)
      const z=s*(d/2-.21)-.32
      g.tri([-x,height+.91,z],[x,height+.91,z],[0,height+.98+rise,z],colour)
      for(const side of [-1,1])detail.rod([side*x,height+.95,z],[0,height+.94+rise,z],.161,.18,wood)
      if(rise>2&&s===1)detail.window(0,height+1.12,z,.94,1.11,dust)
      for(let i=0;i<=8;i++)detail.rod(p(i/8,0),p(i/8,1),.08,.08,clay,5)
    }
    g.rod([0,height+.98+rise,-d*.51-.4],[0,height+.98+rise,d*.51-.19],.18,.18,dark)
  }else if(id==='kadatheron'){
    const r=kind===1?2.27:1.79,x=kind<2?-1.94:1.33
    g.turn(x,-.5,[[height,r],[height+2.1,r*.93,clay],[height+2.19,r+.21,cream],
      [height+2.51,r+.26,tile],[height+2.75,r,wall],[height+3.93,0,tile]],10)
    far.turn(x,-.5,[[height,r],[height+2.54,r,clay],[height+3.93,0,tile]],6)
    for(let i=0;i<8;i++){
      const a=i*tau/8
      const w=new Mason()
      w.window(0,height+.81,r*.97,.52,1.15,dust)
      detail.add(w,pose(x,0,-.5,a))
    }
    for(const s of [-1,1]){
      g.box(s*(w/2-.29),height+.59,face-.61,.73,1.04,.75,wall)
      g.box(s*(w/2-.29),height+1.56,face-.61,.87,.21,.94,tile)
    }
  }else if(kind===2||kind===3){
    const r=kind===2?3.1:2.21
    const x=kind===3?-1:0
    g.turn(x,-.37,[[height,r],[height+.75,r,dust],[height+.94,r+.19,tile],
      [height+1.2,r+.11,cream],[height+1.26,r,dust],[height+1.44,r*.96,tile],
      [height+1.4+r*.54,r*.76,tile],[height+1.31+r*.82,r*.4,tile],[height+1.41+r*.86,0,gilt]],14)
    far.oval(x,height+.41,-.37,r,r+1,r,tile,8,4)
  } else {
    g.box(-1.8,height+.34,-1.45,3.2,1.96,3,colour)
    g.box(-1.8,height+2.27,-1.45,3.67,.24,3.42,wood)
    detail.window(-1.8,height+.73,.05,1,1.21,dust)
  }
  if(kind!==1){
    const wide=id==='thraa'||kind===3
    detail.awning(wide?0:door,t-.41,face-.12,wide?w-.4:4.42,id==='thraa'?3.03:2.18,kind===2?tile:wool)
  }
  shell.box(0,-1,0,w,height+1.87,d,dust)
  far.box(0,-1,0,w,height+1.72,d,colour)
  far.box(0,height-.26,0,w+.68,.72,d+.7,tile)
  return {g,detail,glass,shell,far,w,d,door,height}
}
