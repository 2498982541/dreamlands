import type { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { Onyx, Body, wall, trim, rough, inlaid, gold, ink, amber, glass, pose, copies, sides, tau } from './carving.ts'
import { portal } from './arches.ts'
import { roof } from './roofs.ts'

function window(m:Onyx,w:number,lit:boolean) {
  const l=m.level,r=.652,sy=2.66,h=1.102,n=5-l
  const pane=lit?amber:glass
  if(l>1) {
    m.lancet(pane,0,0,.021,r,sy,h,n)
    if(l===2) {
      m.panel(trim,0,-.17,.06,1.78,.19)
      m.panel(gold,0,.083,.065,.084,2.93)
    }
    return
  }
  m.tympanum(wall,0,w,r,sy,h,4.36,n)
  m.lancet(pane,0,0,-.208,r+.01,sy,h,n)
  m.reveal(r,sy,h,n,l===1?[[0,-.23],[.025,.042,ink],[.112,.051,gold],[.224,0,trim]]:
    [[0,-.23],[0,.016,ink],[.046,.079,trim],[.095,.081,gold],[.137,.059,ink],[.193,.148,trim],[.265,0,wall]])
  if(l===0) {
    m.slab(trim,0,-.173,.06,1.98,.195,.59,.039)
    m.panel(gold,0,-.125,.365,1.85,.044)
  } else m.box(trim,0,-.173,.047,1.92,.18,.435)
  m.panel(gold,0,.016,-.061,.073,3.25)
  for(const s of sides) {
    m.line([[0,.32],[s*.54,1.47],[0,2.72]],-.066,.068)
    if(!l) m.bow([s*.28,3.796],[s*1.14,4.27],[s*.893,3.12],[s*.676,3.525],.032,.052)
  }
}

// The courses are continuous behind the piers. Bays open into the depth of the return.
function storey(m:Onyx,ground:boolean) {
  const l=m.level
  if(!l) m.slab(ink,0,0,0,13.46,6.4,11.46,.12)
  else m.box(l===1?ink:wall,0,0,0,l===1?13.46:14,6.4,l===1?11.46:12)
  if(l<2) {
    m.slab(inlaid,0,.209,0,14.023,1.27,12.023)
    m.slab(trim,0,-.032,0,14.63,.48,12.62,.106)
    m.slab(trim,0,5.76,0,14.21,.488,12.21,.096)
  } else m.box(trim,0,0,0,14.41,.48,12.41)
  m.box(gold,0,6.123,0,14.453,.122,12.45)
  m.box(trim,0,6.241,0,14.69,.169,12.69)
  for(let i=0;i<4;i++) {
    const w=i%2?12:14,n=i%2?5:6
    m.at(pose(0,0,0,i*tau/4),()=>{
      if(l<2) m.box(trim,w/2-.23,.38,13-w/2-.162,.638,5.63,.681)
      if(l===0) {
        m.box(ink,w/2-.23,.6,13-w/2+.186,.31,5.22,.045)
        m.panel(gold,w/2-.23,.65,13-w/2+.217,.065,5.08)
      }
      for(let j=0;j<n;j++) {
        const pitch=(w-1.04)/n
        if(ground&&i===0&&(j===2||j===3)) continue
        const x=(j-(n-1)/2)*pitch
        m.at(pose(x,1.438,13-w/2),()=>{
          const lit=(j+3*i+(ground?2:0))%5===0
          if(l===3) m.panel(lit?amber:ink,0,0,.03,1.33,3.22)
          else window(m,pitch,lit)
        })
      }
    })
  }
}

function lattice(m:Onyx) {
  for(const s of sides) for(const k of [1.5,2.5]) {
    const x=s*k*2.16
    if(m.level===0) {
      m.tree(x,1.5,-.098,.549,3.34)
      m.flower(x,.852,.036,.342)
      for(const t of sides) m.bow([x,.84],[x+t*.66,1.4],[x+t*1.14,.92],[x+t*.75,.64],.04,.045)
    } else if(m.level===1) m.tree(x,1.5,-.098,.547,3.34)
    else m.panel(gold,x,1.48,.064,.133,3.07)
  }
}

function gallery(m:Onyx) {
  const l=m.level
  m.slab(trim,0,-.14,1.19,6.58,.35,2.47)
  m.box(gold,0,.075,1.23,6.632,.076,2.461)
  m.slab(trim,0,5.72,1.03,6.81,.427,3.04)
  if(l===3) {
    m.box(ink,0,.17,1,6.03,5.61,1.86)
    return
  }
  for(const s of sides) {
    m.slab(inlaid,s*2.899,.176,1.05,.258,1.023,1.91)
    m.pillar(s*2.92,.16,1.99,.225,3.72)
  }
  for(const i of [-1,0,1]) m.at(pose(i*1.926,1.12,2.02),()=>{
    m.tympanum(wall,.145,1.926,.812,2.77,1.122,4.71,6)
    m.reveal(.812,2.77,1.122,6,[[0,-.167],[0,.17,ink],[.061,.223,gold],[.154,.152,trim]])
    m.slab(trim,0,-.017,0,2.05,.15,.384)
    if(l<2) for(let j=-1;j<=1;j++) for(const s of sides) {
      const x=.53*j
      m.bow([x,-.922],[x+s*.06,-.64],[x+s*.41,-.553],[x,.008],0,.088,undefined,5)
      m.leaf(x,-.756,s*.23,.33,0,.085)
    }
  })
  for(const s of sides) m.pillar(s*.963,.162,1.987,.164,3.731)
}

export const designs=[
  [1,2,1],[1,0,.96],[2,0,1],[2,1,.9],[2,2,1.11],[2,3,.97],[3,4,1],[3,5,.94],[3,1,1.12],[1,4,.88],
]
export class Houses {
  private parts=new Map<string,{draw:(m:Onyx)=>void,poses:Matrix4[]}>()
  body:Body
  constructor(body:Body) { this.body=body }

  add(x:number,y:number,z:number,a:number,id:number,k=1,loft=1) {
    const [levels,type,h]=designs[id],height=k*h*loft
    const base=pose(x,y,z,a,k,height,k)
    const part=(name:string,draw:(m:Onyx)=>void,v=0,d=0)=>{
      if(!this.parts.has(name)) this.parts.set(name,{draw,poses:[]})
      this.parts.get(name)!.poses.push(base.clone().multiply(pose(0,v,d)))
    }
    part('foundation',m=>m.slab(rough,0,-5.48,0,14.27,5.55,12.28,.17))
    part('lower',m=>storey(m,true))
    part('carving',lattice,0,6)
    part('door',m=>portal(m,false),.07,6.372)
    if(levels>1) part('balcony',gallery,6.4,6)
    for(let i=1;i<levels;i++) part('upper',m=>storey(m,false),6.4*i)
    part('roof-'+type,m=>roof(m,type),6.4*levels)
    this.body.box(0,-5.48,0,14.12,5.48+6.4*levels,12.12,base)
    this.body.box(0,-3,6.69,5.83,9.2,1.61,base)
  }

  bake(ctx:BakeContext) {
    for(const [key,{draw,poses}] of this.parts) copies(ctx,'onyx-'+key,poses,draw,key==='carving'||key==='door'||key==='upper'?23:38)
  }
}
