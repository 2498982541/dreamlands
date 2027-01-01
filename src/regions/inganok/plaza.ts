import { ShapeUtils, Vector2 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { Onyx, Body, trim, flag, wall, glass, gold, ink, inlaid, copies, emit, pose, tau, sides, type Pt, type P } from '../_kit-onyx/carving.ts'
import { flight, grade } from '../_kit-onyx/road.ts'
import { god } from '../_kit-onyx/mask.ts'
import { court } from './plan.ts'
import { cx, radius, mouth, floor, width, angle, files, lodge } from './ritual.ts'

function square(m:Onyx,b:Body,points:Pt[],y:number,c:number) {
  const tris=ShapeUtils.triangulateShape(points.map(([x,z])=>new Vector2(x,z)),[])
  const p=points.map(([x,z]):P=>[x,y,z])
  for(const [i,j,k] of tris) {
    m.face(c,p[k],p[j],p[i])
    b.face([p[k],p[j],p[i]])
  }
}

function door(m:Onyx) {
  const n=m.level<2?8:4,r=1.32
  m.tympanum(inlaid,0,width,r,2.13,1.487,4.22,n)
  m.reveal(r,2.13,1.487,n,[[0,-2.48],[0,.03,ink],[.076,.13,trim],[.158,.144,gold],
    [.236,.198,ink],[.33,.21,trim],[.44,.03,wall]])
  m.slab(trim,0,4.15,-1.14,width+.18,.34,2.86)
  m.box(gold,0,4.275,.313,width+.15,.085,.054)
  m.panel(glass,0,-2.48,-2.414,width,6.39)
  m.slab(ink,0,3.769,-1.378,width,.44,2.32)
  for(let i=0;i<7;i++) m.slab(wall,0,-.18*(i+1)-.23,-.17-.34*i,2.73,.23,.34,.032)
  for(const s of sides) {
    m.pillar(s*1.812,0,.142,.202,2.24)
    m.box(ink,s*1.836,-1.512,-1.337,.997,5.556,2.62)
    m.lotus(s*1.827,3.316,.068,.622)
    m.point(s*2.14,4.476,-.06,.374)
  }
  m.at(pose(0,4.063,.326,0,.747),()=>god(m))
}

function roundel(m:Onyx) {
  const horizontal=(x:number,y:number,z:number):P=>[x,z,-y]
  for(const r of [3.965,4.284]) m.turn(gold,0,0,[[.018,r+.052],[.034,r],[.018,r-.052]],56)
  for(let j=0;j<8;j++) m.at(pose(0,0,0,tau*j/8),()=>{
    if(m.level<2) m.scroll(0,1.83,.023,1.005,horizontal)
    m.lotus(0,.27,.026,1.808,horizontal)
    m.leaf(0,2.498,0,1.37,.024,.237,horizontal)
  })
  m.flower(0,0,.04,.681,8,horizontal)
}

export function plaza(ctx:BakeContext,b:Body) {
  const m=new Onyx(),p=new Onyx()
  const rim:Pt[]=[],posts=[]
  for(const i of files) {
    const [x,y,z]=lodge(i),mat=pose(x,y,z,-i*angle)
    posts.push(mat)
    const a=(i-.5)*angle,r=radius/Math.cos(.5*angle)
    rim.push([cx+r*Math.sin(a),court-r*Math.cos(a)])
    for(const s of sides) b.box(1.861*s,-1.6,-1.13,1.03,5.88,2.42,mat)
    b.box(0,-2.11,-2.36,width,6.46,.11,mat)
    for(let j=0;j<7;j++) b.box(0,-.18*(j+1)-.23,-.17-.34*j,2.69,.23,.34,mat)
  }
  const [x,z]=rim[0]
  rim.push([2*cx-x,z])
  copies(ctx,'lodge-inlaidOnyx',posts,door,9)
  for(const s of sides) {
    const edge:Pt[]=[[cx+s*radius,court+1.8],[cx+s*10.24,court+5.76],[cx+s*6.993,-17]]
    const [u,v]=s<0?rim[0]:rim.at(-1)!
    let last=[u,v]
    for(const next of edge) {
      const [a,c]=last,[x,z]=next
      const run=Math.hypot(a-x,c-z)
      const mat=pose((x+a)/2,0,(z+c)/2,Math.atan2(c-z,x-a))
      m.at(mat,()=>{
        m.slab(wall,0,floor-.19,0,run+.184,-floor+.43,.627)
        m.slab(trim,0,.18,0,run+.23,.22,.763)
      })
      b.box(0,floor,0,run+.177,-floor+.344,.628,mat)
      last=next
    }
    if(s<0) rim.unshift(...edge.reverse())
    else rim.push(...edge)
    m.slab(wall,cx+s*7.061,floor-.2,-12.5,.47,3.54,9.3)
    b.box(cx+s*7.061,floor,-12.5,.46,3.36,9.063)
  }
  square(m,b,rim,floor,flag)
  square(m,b,[[-55,36],[-55,-40],[55,-40],[55,36],[cx+6.993,36],[cx+6.993,mouth],
    ...rim.slice().reverse(),[cx-6.993,mouth],[cx-6.993,36]],0,flag)
  grade(m,b,cx,36,0,13.986,36-mouth,0)
  flight(m,b,cx,-17,floor,13.7,9,-floor,Math.PI)
  emit(ctx,'lodge-court',m)

  for(const r of [29.9,30.48,34.1,34.5]) p.patch(gold,92,2,(u,v)=>{const a=(u-.5)*tau*.83,d=r+.14*(.5-v);return [d*Math.sin(a),.024+.021*Math.sin(Math.PI*v),d*Math.cos(a)]})
  const blooms=[]
  for(let i=-5;i<=5;i++) {
    const a=i*tau/16
    blooms.push(pose(31.7*Math.sin(a),.014,31.7*Math.cos(a),a))
  }
  for(let i=-2;i<=2;i++) blooms.push(pose(i*10.58,.014,14-Math.abs(i)*.94,0,1.116))
  copies(ctx,'paving-flowers',blooms,roundel,17)
  for(const s of sides) for(const d of [5.6,6.11]) {
    p.face(gold,[d*s-.066,.022,36],[d*s+.066,.022,36],[d*s+.066,.022,30],[d*s-.066,.022,30])
  }
  emit(ctx,'gold-paving',p)
}
