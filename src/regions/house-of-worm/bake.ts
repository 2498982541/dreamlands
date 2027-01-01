import { at, build, crag, frame, matrix, outcrops, pose, solid, type Frame, type P, type Works } from '../_kit-rim/model.ts'
import { arch, bay, hip, pier } from '../_kit-rim/house.ts'
import { pi, sides } from '../_kit-rim/plan.ts'
import { hill, length, path, trace } from './site.ts'
export { inputs } from '../_kit-rim/model.ts'

function windows(w:Works,f:Frame) {
  const m=matrix(f)
  w.put('architecture-west-dryStone',m,p=>{
    const c=0x787168
    for(const s of sides) p.box(c,.6975*s,0,-.52,.325,4.6,1.04)
    p.box(c,0,0,-.52,1.07,.94,1.04)
    p.box(c,0,3.72,-.52,1.07,.88,1.04)
  })
  w.put('architecture-west-sills-trim',m,p=>{
    const rim=(r:number,y:number,h:number,z:number,lip:number):P[]=>[
      [-r,y,z+lip],[r,y,z+lip],[r,h,z],[-r,h,z],
    ]
    const outer=rim(.724,.78,3.88,.15,.14),front=rim(.681,.85,3.82,.203,.14)
    const reveal=rim(.54,.92,3.74,.203,.14),inner=rim(.51,.955,3.708,.146,.12)
    p.band(0x968776,rim(.724,.78,3.88,-.04,0),outer,false)
    p.band(0xb6aa8a,outer,front,false)
    p.band(0xb6aa8a,front,reveal,false)
    p.band(0x968776,reveal,inner,false)
    p.band(0x968776,inner,rim(.51,.955,3.708,-.077,0),false)
  })
}

function cellar(w:Works) {
  const f=at(13,-2.7,-47.9,pi)
  const archway=w.part('architecture-cellar-dryStone')
  arch(archway,f,0x8e7967,3.28,.85,1.21,2.11,19)
  for(const s of sides) w.floor('architecture-cellar-dryStone',0x685e55,s*3.79,-.6,.15,1.32,1.63,4.63,f)
  archway.block(0x16121a,0,-.64,-1.62,6.81,4.86,.48,f)
  const slag=[]
  const furrow=w.part('rut-frozenEarth')
  for(let i=0;i<30;i++) {
    const z=-47-i*2
    const x=trace(z)+(i%2?1:-1)*(4.5+w.rng()),size=.78+w.rng()*1.31
    if(i%3===0) slag.push([x,z,size])
    else crag(w,'rock-shale',0x534945,i%10,pose(x,hill(x,z)-.27*size,z,i*.8,size,.58*size,size))
    const edge=(d:number,t:number):P=>{
      const x=trace(t)+d*(1.91+.24*Math.sin(t*.8))
      return [x,hill(x,t)+.11,t]
    }
    furrow.quad(0x3d2726,edge(-1,z),edge(1,z),edge(1,z-2),edge(-1,z-2))
  }
  const x=trace(-101)
  for(const s of sides) slag.push([x+s*5.62,-101,2.77])
  outcrops(w,'rock-shale',0x534945,hill,slag)
  crag(w,'rock-shale',0x534945,4,pose(x,.16,-101,-.42,6.17,2.79,5.34))
  solid(w.body,x,-1.56,-101,10.34,3.72,4.6)
}

export const bake=build(w=>{
  const f=at(6,0,0,-pi/2)
  const p=w.part('architecture-hall-dryStone'),oak=w.part('architecture-frame-oak')
  for(const s of sides) {
    for(let i=0;i<25;i++) for(const y of [0,4.6]) windows(w,frame(f,s*(3+(i+.5)*1.72),y,0))
    solid(w.body,24.5*s,-.26,-.52,43,9.46,1.04,f)
    p.block(0x473e3c,24.5*s,-.57,-.41,43,.98,1.56,f)
    p.block(0x665e54,24.5*s,4.33,-.49,43,.34,1.37,f)
    for(let j=0;j<6;j++) {
      const u=s*(3.05+j*8.6)
      pier(w,frame(f,u,0,.53),'architecture-buttress-dryStone',0x635954,9.24,.83)
      oak.block(0x513e31,u,8.37,-7,.53,.84,14.1,f)
      oak.rod(0x503b32,f(u,5.51,-1.05),f(u,8.54,-4.74),.22)
      oak.rod(0x503b32,f(u,5.51,-12.95),f(u,8.54,-9.26),.22)
    }
    const g=frame(f,45.48*s,0,-7,pi*s/2)
    w.floor('architecture-hall-dryStone',0x69605b,0,-3.81,0,14,13,1.04,g)
    for(const y of [0,4.36,8.58]) p.block(0x817260,0,y,0,14.78,.49,1.65,g)
    for(const t of sides) {
      pier(w,frame(g,t*5.61,0,1),'architecture-buttress-dryStone',0x766451,10.54,1.42)
      p.block(0xa98f6b,t*5.61,10.54,1,2,.48,2,g)
    }
    for(let j=0;j<6;j++) {
      const width=14.7-j*2.36
      p.block(0x715d50,0,9+1.18*j,0,width,1.18,1.42,g)
      p.block(0x948572,0,10.02+1.18*j,0,width+.36,.31,1.79,g)
    }
  }
  bay(w,f,p,0x6d5c53,6,9.2,'walk',1.04)
  arch(p,f,0xb4a48b,1.86,2.69,.51,.51)
  solid(w.body,0,3.72,-.52,6,5.48,1.04,f)
  for(const s of sides) solid(w.body,s*2.4,-.26,-.52,1.2,4,1.04,f)
  w.floor('architecture-hall-dryStone',0x685a51,0,-.78,-13.38,92,9.97,1.24,f)
  for(let i=-5;i<=5;i++) {
    const u=i*7.9
    pier(w,frame(f,u,0,-14.48),'architecture-buttress-dryStone',0x564b43,9.2,.96)
  }
  w.floor('architecture-floor-flagstones',0x82736c,0,-.56,-7,92,.69,14,f)
  hip(w.part('architecture-roof-slate'),frame(f,0,0,-7),0x635761,9.18,47.23,8.34,6.51,42.76,.66)
  solid(w.body,0,9.18,-7,94.24,.66,16.6,f)
  for(const x of [-34,-21,21,34]) {
    p.block(0x61514d,x,9,-10,1.56,6.8,1.94,f)
    p.block(0x827263,x,15.8,-10,1.82,.49,2.28,f)
  }
  w.sky.box(0x625349,0,-3,-7,92,12.3,14,f)
  hip(w.sky,frame(f,0,0,-7),0x635761,9.18,47,8.34,6.46,42,.66)
  w.floor('architecture-table-oak',0x95634b,0,.61,-7,59,.17,1.72,f)
  for(let i=-7;i<=7;i++) oak.block(0x412e27,i*4,.13,-7,.26,.48,1.56,f)
  const chair=w.part('architecture-chair-oak')
  chair.block(0xdba66a,31,.56,-7,.56,.1,.58,f)
  chair.block(0xd09c62,31.24,.58,-7,.11,.54,.58,f)
  for(const x of sides) for(const z of sides) chair.block(0xa37248,31+.21*x,.13,-7+.22*z,.098,.46,.098,f)
  cellar(w)

  const rope=w.part('cloth-alarm-wool')
  let previous:P=[7.22,8.3,46.39]
  for(const z of [65,89,113,137,161,length-22]) {
    const end:P=[4.3,path(z)+6.15,z]
    if(z<165) {
      oak.lathe(0x483831,4.3,z,[[path(z)-.64,.33],[path(z)+6.59,.18]],7)
      solid(w.body,4.3,path(z)-.37,z,.44,6.7,.44)
    }
    rope.cable(0x998676,previous,end,1.19,.083,12)
    previous=end
  }
})
