import { pose, sides, type P } from '../_kit-oukranos/stone.ts'
import { board, House, oak, plinth, trim, type Hole } from './houses.ts'

export const plaster=10
const w=6.4,d=8.8,f=.34
// The last house of the lane. Its door stands open and a stair goes up in the dark.
export function homestead() {
  const m=new House('home')
  m.paint=0xf4e0b6
  m.shutter=0x4a5a46
  const row=(xs:number[],y:number,h=1.5):Hole[]=>xs.map(x=>({x,y,w:.9,h}))
  m.footing(w,d,f)
  m.block(plinth,0xe8dccb,0,f-.3,-.02,1.6,.3,.5)
  m.body(w,d,f,5.7,[{x:0,y:f,w:1.5,h:2.35,bare:true},...row([-2.2,2.2],1.25),...row([-2.2,0,2.2],3.9,1.4)],
    [...row([-2.6,0,2.6],1.25),...row([-2.6,2.6],3.9,1.4)],[...row([-2.6,2.6],1.25),...row([-2.6,2.6],3.9,1.4)],[...row([-1.5,1.5],1.25),...row([-1.5,1.5],3.9,1.4)])
  const l:[number,number][]=[[-w/2,5.7],[0,9.7],[w/2,5.7]]
  m.gable(l,5.7,0,true)
  m.gable(l,5.7,-d,false)
  m.sash(0,6.45,1.05,1.5,false,.13)
  m.roof(l,-d,0,.32)
  m.chimney(1.1,-4.6,7.6,11.2,.95,.95)
  for(const s of sides) m.block(trim,0xfff0d6,s*.88,f,.07,.26,2.45,.18)
  m.block(trim,0xfff0d6,0,f+2.43,.16,2.5,.2,.44)
  m.block(trim,0xfff0d6,0,f+2.63,.22,2.7,.1,.6)
  m.block(plinth,0xe8dccb,0,f-.6,.62,2.2,.43,1,.03)
  // The leaf leans back against the wall of the passage.
  m.at(pose(-.75,f,-.14,1.75),()=>{
    m.block(oak,0x6d2a22,.72,0,0,1.42,2.3,.06)
    for(let i=0;i<3;i++) for(const s of [0,1]) m.block(oak,0x7d3328,.4+s*.64,.16+i*.72,.03,.48,.56,.05,.012)
  })
  const a=1.25,h=2.75,back=-6.8,first=-2.9
  const wall=(c:number,...q:[P,P,P,P])=>m.inlay(plaster,()=>m.face(c,...q))
  wall(0xf0dcb8,[-a,f,-.2],[-a,f,back],[-a,f+5,back],[-a,f+5,-.2])
  wall(0xf0dcb8,[a,f,back],[a,f,-.2],[a,f+5,-.2],[a,f+5,back])
  wall(0xe5cfa8,[-a,f,back],[a,f,back],[a,f+5,back],[-a,f+5,back])
  wall(0xe5cfa8,[a,f,-.18],[.75,f,-.18],[.75,f+5,-.18],[a,f+5,-.18])
  wall(0xe5cfa8,[-.75,f,-.18],[-a,f,-.18],[-a,f+5,-.18],[-.75,f+5,-.18])
  wall(0xe5cfa8,[.75,f+2.35,-.18],[-.75,f+2.35,-.18],[-.75,f+5,-.18],[.75,f+5,-.18])
  wall(0xe5cfa8,[-a,f+h,first],[a,f+h,first],[a,f+h,-.18],[-a,f+h,-.18])
  m.inlay(oak,()=>m.face(0xb98d5c,[-a,f,-.0],[a,f,-.0],[a,f,back],[-a,f,back]))
  for(let i=0;i<16;i++) m.block(oak,0xa87a4c,0,f-.02,first-(i+.5)*.24,2*a,(i+1)*.19+.02,.24+.03,.02)
  m.inlay(oak,()=>m.rod(0x6d4526,[a-.12,f+.95,first+.1],[a-.12,f+.95+3.04,first-3.84],.035))
  m.block(oak,0x6d4526,a-.12,f,first+.12,.11,1.05,.11,.02)
  return m
}
export { board }
