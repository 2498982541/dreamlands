import type { Matrix4 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import { Body } from '../_kit-basalt/carving.ts'
import { at } from '../_kit-basalt/units.ts'
import { circle, Form, pose, tau } from './form.ts'
import { berth, ground } from './plan.ts'

export function solid(body:Body,rows:Vec3[][]) {
  for(let j=1;j<rows.length;j++) {
    const lo=rows[j-1],hi=rows[j]
    for(let i=0;i<hi.length;i++) {
      const k=(i+1)%hi.length
      body.quad(lo[i],lo[k],hi[k],hi[i])
    }
  }
  body.fan(rows.at(-1)!)
}

// A low arch inside a projecting hood. The rear face is a shut stone door.
export function arch(f:Form,large:boolean) {
  const waist=large?2.9:1.6, half=large?2.1:1.36
  const curve=(r:number,z:number):Vec3[]=>{
    const row:Vec3[]=[[r,-.18,z]]
    for(let i=0;i<=14;i++) {
      const a=i*Math.PI/14
      row.push([r*Math.cos(a),waist+.91*r*Math.sin(a),z])
    }
    row.push([-r,-.18,z])
    return row
  }
  f.skin('soot',.43,[curve(half+.87,-1.6),curve(half+.87,1.22),curve(half+.74,1.37),
    curve(half+.65,1.37),curve(half+.58,1.5),curve(half+.19,1.5),curve(half,1.31),curve(half,.37)],.4,false)
  const row=curve(half,.37)
  f.skin('onyx',.048,[row,row.map(([x,y,z])=>[.001*x,1+.001*y,z])],0,false)
  for(const s of [-1,1]) {
    f.block('trim',.62,s*(half+.44),-.12,.57,1,.49,2.4)
    f.block('trim',.86,s*(half+.44),waist-.16,.78,1,.27,1.72)
  }
  f.block('trim',.54,0,-.08,.64,2*half,.24,2.42)
}

export function city() {
  const rnd=random('walls bending inward')
  const walls=new Form(), horizon=new Form(), body=new Body()
  walls.faceted=horizon.faceted=true
  const portals:Matrix4[][]=[[],[]]
  let count=0
  function tower(x:number,z:number,r:number,h:number,yaw:number,door:boolean,remote=false) {
    const y=remote?ground(x,z)-12:0
    const lean=(rnd()-.52)*.55*h, bend=(rnd()-.5)*.27*h, taper=.43+.44*rnd()
    const width=r*(.79+.29*rnd()), slant=(rnd()-.48)*1.22
    const side=(rnd()-.5)*1.1
    const tone=.5+.48*rnd(), twist=(rnd()-.5)*.54
    const cut=.1+.25*rnd(), base=remote?-14:-.44
    const level=1.1+1.37*rnd()
    // Taper and break the shaft twice. The third change of axis cuts across the roof.
    function ring(rise:number,thick=0) {
      const t=Math.max(0,(rise-level)/(h-level))
      const r1=1-(1-taper)*t
      const a=r1*width+thick, b=r1*r+thick, c=cut*Math.min(a,b)
      const l=at([x+lean*t,y+rise,z+bend*t+Math.sin(t*Math.PI)*lean*.33],yaw+twist*t)
      return [[-a+c,b],[a-c,b],[a,b-c],[a,c-b],[a-c,-b],[c-a,-b],[-a,c-b],[-a,b-c]]
        .map(([u,w])=>l(u,Math.min(1,t**3)*(slant*u+side*w),w))
    }
    const foot=ring(base,.63), heel=ring(level,.61), first=ring(level+.48), knee=ring(h*.43), crown=ring(h)
    const top=ring(h+.82,.18)
    const rows=remote?[foot,knee,crown,top]:[foot,ring(level-.17,.67),heel,ring(level+.27,.22),first,
      knee,ring(h*.78),crown,ring(h+.14,.28),ring(h+.68,.31),top,ring(h+.82,-.48),ring(h-.15,-.53)]
    walls.skin('cyclopean',tone,rows,.17)
    walls.cap('soot',.45,rows.at(-1)!)
    solid(body,[foot,heel,first,knee,crown,top])
    if(h>85 && horizon.indices.length<1230) {
      const broad=[foot,top].map(row=>row.filter((_,k)=>k%2===0))
      horizon.skin('cyclopean',tone,broad)
      horizon.cap('soot',tone,broad[1])
    }
    if(door) {
      const large=+(r>8.5), m=at([x,y,z],yaw), s=.96+.15*rnd()
      const a=m(0,0,r+.33)
      portals[large].push(pose(...a,yaw,s))
      const w=(large?2.98:2.19)*s
      const l=at(a,yaw)
      for(const k of [-1,1]) {
        const j=w*k
        body.quad(l(j,0,-1),l(j,0,1.5),l(j,3,1.5),l(j,3,-1))
        body.quad(l(j,0,1.5),l(j-k*.85,0,1.5),l(j-k*.85,3,1.5),l(j,3,1.5))
      }
      body.quad(l(-w,0,.38),l(w,0,.38),l(w,3,.38),l(-w,3,.38))
    }
    count++
  }
  for(const [col,x] of [-36,-82,-125].entries()) for(const [row,z] of [-81,-27,25,75].entries()) {
    // Offset the courts so adjacent entrances never quite face one another.
    const east=col===0, grand=col===1
    const h=(grand?89:east?39:68)+rnd()*46
    const r=grand?9.4:8
    const bias=(rnd()-.5)*2
    tower(x-6+bias,z-7,r,h,-tau/4+.14*rnd(),true)
    tower(x+6,z+8+bias,r+.9,h*(.46+.48*rnd()),tau/4-.12*rnd(),true)
    tower(x-6.5,z+8,r-.8,21+38*rnd(),.13*rnd(),true)
    if(row!==2 || grand) tower(x+7,z-8,r-1.36,15+h*rnd()*.74,Math.PI+.11*rnd(),true)
    if(grand || row===1) tower(x,z,7.4,h*1.26,1.1,false)
  }
  for(let i=0;i<3;i++) for(let j=0;j<12;j++) {
    const x=-181-38*i-17*rnd(), z=-131+j*24+15*rnd()
    const h=23+rnd()**1.37*(156-i*9)
    tower(x,z,7+rnd()*6,h,rnd()*tau,false,true)
  }
  for(let i=0;i<27;i++) {
    const x=-178+i%9*21+6*rnd(),z=127+Math.floor(i/9)*19+8*rnd()
    tower(x,z,7+7*rnd(),26+98*rnd(),rnd()*tau,false,true)
  }
  return {walls,horizon,body,portals,count}
}

export function port(body:Body) {
  const floor=new Form(), quay=new Form()
  floor.block('flagstones',.235,-76,-.49,0,164,.53,221,.14)
  // The black galley has a raised sill. Carry the gradient through the gap in its rail.
  const ramp=[[-.39,.023],[-1.78,.35],[-1.96,.37],[-3.33,.37],[-3.54,.35],[-5.9,.023]]
  const [bx,by,bz]=berth
  const lip=ramp.map(([x,y]):Vec3[]=>([
    [x,-.1,-1.76],[x,y-.071,-1.76],[x,y,-1.66],[x,y,1.66],[x,y-.071,1.76],[x,-.1,1.76],
  ] as Vec3[]).map(([a,b,c])=>[bx+a,by+b,bz+c]))
  quay.skin('trim',.89,lip,.15,false)
  for(let i=1;i<lip.length;i++) body.quad(lip[i-1][2],lip[i-1][3],lip[i][3],lip[i][2])
  // A low stage at the height of her deck, and a stair up the face of the quay from it.
  const inner=8.6, outer=bx-3.1, head=11.6, from=13, to=37
  quay.block('basalt',.6,(inner+outer)/2-1,-19,9,outer-inner+2,19+by-.3,22,.2)
  quay.block('flagstones',.48,(inner+outer)/2,by-.3,9,outer-inner,.3,22,.06)
  body.quad([7,by,-2],[outer,by,-2],[outer,by,20],[7,by,20])
  const steps=Math.round(-by/.3), going=(to-from)/steps, rise=-by/steps
  for(let i=0;i<steps;i++) {
    const z=from+(i+.5)*going
    quay.block('basalt',.6,(inner+head)/2,-19,z,head-inner,19+by+i*rise,going,.04)
    quay.block('trim',.8,(inner+head)/2,by+i*rise,z,head-inner+.12,rise,going+.04,.05)
  }
  body.quad([inner,by,from],[head,by,from],[head,0,to],[inner,0,to])
  quay.block('basalt',.6,(6+head)/2,-19,(to+41)/2,head-6,18.7,41-to,.2)
  quay.block('flagstones',.48,(6+head)/2,-.3,(to+41)/2,head-6,.3,41-to,.06)
  body.quad([5.4,0,to],[head,0,to],[head,0,41],[5.4,0,41])
  // The head of the quay wall, where the ground now falls away to the water.
  quay.block('flagstones',.48,6.3,-.3,-1,2.2,.3,84,.06)
  body.quad([5,0,-43],[7.4,0,-43],[7.4,0,41],[5,0,41])
  // Keep the stonework deep in the bank, even where the coarse shoreline falls away.
  for(const [from,to] of [[-108,-61],[-47,-28],[-26,25],[27,43],[57,106]]) {
    const z=(from+to)/2, d=to-from
    quay.block('basalt',.61,5.4,-14,z,3.6,13.92,d,.22)
    quay.block('trim',.76,6.8,-1.36,z,1.51,1.35,d+.5,.12)
    for(let v=from+2;v<to-1;v+=7.4) {
      quay.block('basalt',.63,7.1,-14,v,2.7,13.04,2.2,.33)
      quay.block('trim',.83,7.54,-2.38,v,2.2,1.13,2.93,.18)
    }
  }
  // The southern street continues out onto the last buttress.
  quay.block('flagstones',.48,10,-1.04,100,10.2,1.21,13.6,.13)
  body.quad([5,.17,106.7],[15,.17,106.7],[15,.17,93.3],[5,.17,93.3])
  // Two open galleries carry the ends of the quay above the oil.
  for(const z of [-54,50]) {
    quay.block('basalt',.59,39,-1,z,66,1.04,13,.19)
    const l=at([0,0,z])
    const slab=[l(6,.04,6.5),l(72,.04,6.5),l(72,.04,-6.5),l(6,.04,-6.5)]
    body.fan(slab)
    for(let i=0;i<6;i++) {
      const x=15+i*11
      const level=ground(x,z)-12
      if(level>=-1) continue
      const foot=circle(10,a=>[x+1.78*Math.sin(a),level-10,z+5.9*Math.cos(a)])
      const top=circle(10,a=>[x+1.43*Math.sin(a),-1,z+5.45*Math.cos(a)])
      solid(body,[foot,top])
      quay.skin('basalt',.52,[foot,top,top.map(([a,,b])=>[a+.5*(a-x),-.84,b])])
      if(i===5) continue
      for(const side of [-1,1]) {
        const p=at([x,0,z+side*4.54])
        const shell=(r:number,w:number)=>Array.from({length:17},(_,k)=>{
          const a=k*Math.PI/16
          return p(5.5+r*Math.cos(a),-5.7+r*Math.sin(a),w)
        })
        quay.skin('trim',.8,[shell(4.93,-.55),shell(4.93,.54),shell(4.62,.69),shell(4.29,.69),shell(4.12,.55),shell(4.12,-.55)],.26,false)
      }
    }
  }
  return {floor,quay}
}
