import type { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { at, Body, half, pi, pose, repeat, solid, Stone, type P, type Paint } from '../_kit-baharna/stone.ts'
import type { Height } from './camp.ts'
import { track } from './plan.ts'

export function city(ctx:BakeContext,m:Stone,far:Stone,body:Body,height:Height) {
  const rng=random('The nameless city')
  const bricks:Matrix4[]=[],rubble:Matrix4[]=[]
  function wall(x:number,z:number,direction:number,length:number,h:number,width:number) {
    const f=at(x,0,z,direction)
    const n=Math.ceil(length/1.72),w=length/n
    for(let i=0;i<n;i++) {
      const [u,,v]=f(i*w,0,0)
      const k=height(u,v),y=k+h*(.74+.23*Math.sin(i*.91)+.27*rng())
      const depth=width*(1+.09*rng())
      const bottom=Math.min(k-2,height(u-1,v-1),height(u+1,v+1))-y
      const footing=bottom-(Math.hypot(u,v)>60?16:1)
      const g=at(u,y,v,direction)
      const col:Paint=[0xbb8057,1,.69+rng()*.3]
      const row=(r:number,t:number):P[]=>[g(-w*r,t,depth*r),g(w*r,t,depth*r),g(w*r,t,-depth*r),g(-w*r,t,-depth*r)]
      m.band(col,row(.508,footing),row(.501,-.17),false)
      m.band(col,row(.501,-.17),row(.412,0))
      solid(body,0,footing,0,w,-footing,depth,g)
      if(k>0 && h>1.62 && far.triangles<1390 && i===0) far.box(col,length/2,-h-5,0,length,h+5,width,g)
      for(let j=0;j<2;j++) {
        const [a,b,c]=g((j-.5)*w*.44,-.073,0)
        if(rng()<.62) bricks.push(pose(a,b,c,direction+.062*(rng()-.5),.77,.31+rng()*.21,depth*.74))
        const [p,,q]=g((rng()-.5)*w,0,(j-.5)*(depth+1.1*rng()))
        if(rng()<.42) rubble.push(pose(p,height(p,q),q,direction+rng(),.21+rng()*.49))
      }
    }
  }
  function pillar(x:number,z:number,h:number,r:number) {
    const y=height(x,z), w=r*2.6,base=Math.hypot(x,z)>60?18:2
    m.box([0xbf895d,1],x,y-base,z,w,base+.82,w)
    solid(body,x,y-base,z,w,base+.82,w)
    const col:Paint=[0xe5b083,2]
    m.lathe(col,x,z,[[y+.82,r*1.29],[y+1.14,r*1.18],[y+1.43,r*.92],[y+h,r*.82]],16)
    solid(body,x,y+.8,z,1.62*r,h-.8,1.62*r)
    const f=at(x,y,z,rng()*pi)
    for(let i=0;i<4;i++) m.box(col,(i-1.5)*r*.29,h,0,.27*r,.22+rng()*1.36,r,f)
    for(let a=1.68;a<h-1;a+=1.74) m.lathe([0x976641,2],x,z,[[y+a,r*.941],[y+a+.12,r*.94]],16)
    const a=rng()*pi,b=r*.89
    const crack=(u:number,v:number):P=>[x+b*Math.cos(a+u),y+v,z+b*Math.sin(a+u)]
    for(let j=0;j<5;j++) m.rod([0x4c3126,7],crack(.14*(j%2),h-.41*j),crack(.14*((j+1)%2),h-.41*(j+1)),.084,4)
    if(far.triangles<1390) far.box(col,x,y-2,z,r*1.9,h+2,r*1.9)
  }
  // Broken courts on either side of the old road, with the gaps offset.
  for(const [x,z,yaw,w,h] of [
    [-12,-9,half,14,1.46],[-12,-.83,pi,9,2.25],[-18,-16,-half,9,1.59],[-13,-24,pi,11,1.17],
    [-4,8,0,12,1.18],[4,10,-half,14,1.04],[6,25,0,23,1.43],[-9,15,0,9,1.26],[-21,23,-half,11,2],
    [5,-11,half,7,1.24],[22,-14,0,14,2.5],[34,-28,-half,8,1.62],[8,3.86,0,4,1.5],
    [9,-4.44,0,3,1.3],[-42,5,0,13,1.5],[-29,4,half,22,1.1],[-34,-26,pi,22,1.85],
  ]) wall(x,z,yaw,w,h,1.46)
  pillar(-13.22,-16.6,3.48,.87)
  pillar(6.04,9.46,3.83,.84)
  pillar(29,-18,6.4,1.06)
  pillar(-29.4,-23,3.12,.88)
  for(let i=-4;i<=5;i++) for(let j=-5;j<3;j++) {
    const x=i*24+2*rng(),z=j*21+rng()*4
    if(x>-43 && x<54 && z>-38 && z<38) continue
    const gap=Math.abs(x-track(z))/(z<0?1.098:2.376)
    if(gap<24 || height(x,z)<-.52 || height(x,z)>20) continue
    if(Math.abs(height(x,z-14)-height(x,z))>6 || Math.abs(height(x+19,z)-height(x,z))>6) continue
    const yaw=(rng()-.5)*.18
    wall(x,z,yaw,9+rng()*11,1+rng()*3.6,1.4+rng()*1.5)
    if(rng()>.28) wall(x,z-3,half+yaw,8+rng()*7,.89+rng()*3.12,1.42)
    if(rng()>.46) pillar(x+6,z-8,2+rng()*8,1.57)
  }
  // Long runs of taller masonry mark the old waterline from across Yath.
  for(let i=0;i<9;i++) {
    const x=33+i*10,z=-32-i*5
    if(Math.abs(track(z)-x)<12) continue
    pillar(x,z,6+rng()*6,1.64)
    wall(x-3,z+8,.24,8,3.7+rng()*4,2.76)
  }
  const brick=new Stone(), stone=new Stone()
  const rim=(r:number,y:number):P[]=>[[-r,y,r],[r,y,r],[r,y,-r],[-r,y,-r]]
  brick.band(0xf7e2ca,rim(.5,0),rim(.49,.81),false)
  brick.band(0xffebda,rim(.49,.81),rim(.39,1))
  stone.lathe(0xffd7b9,0,0,[[-.27,1],[.15,.86],[.71,.43]],5)
  repeat(ctx,'lost-courses',brick,bricks,80)
  repeat(ctx,'sherds',stone,rubble,65)
}
