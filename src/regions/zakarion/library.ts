import { Euler, Matrix4 } from 'three'
import { Reed, abs, ashlar, bronze, chalk, cos, cream, dressed, gilt, glaze, lime, long, min, mix, oak, ochre, page, papyrus, pi, plaster, pose, sand, script, sides, sin, tau, turquoise, wood, wool, type P } from './parts.ts'
import type { Body } from '../_kit-oukranos/stone.ts'
import { court, crown, hall } from './plan.ts'

// Everything here counts from the floor of the hall.
const lean=.25, half=46, rise=11.5, z0=-154, z1=-88.5
export const spine=(z:number)=>19+lean*(z1-z)
// Underside of the leaves, the ink of the sheets below the top one included.
export const under=(x:number,z:number)=>spine(z)+rise*page(min(1,abs(x)/half))-1.2
const columns=[-101,-109,-117,-125,-133,-141], porch=[10.5,18.4,26.3,34.2]

export function building() {
  const m=new Reed('library')
  const {nave,front,back}=hall, w=hall.half, h=17
  // The porch: bundles as high as a ship's mast.
  for(const s of sides) for(const x of porch) m.bundle(s*x,0,-91.4,1.45,under(s*x,-91.4)+.5,9)
  // What hides most is built first, so that the rest need not be painted.
  // The facade is one great arch between bookcases.
  m.at(pose(0,0,front),()=>{
    m.of(ashlar,()=>m.arch(sand,w,8,7.4,5.6,h,2.4,24))
    for(const f of [0,pi]) m.at(pose(0,0,0,f),()=>{
      m.of(dressed,()=>m.mould(cream,8,7.4,5.6,.7,1.5,24))
      m.of(glaze,()=>m.mould(turquoise,8.7,7.4,5.6,.32,1.36,24))
    })
    m.block(dressed,cream,0,h,0,2*w+1.6,.7,3.6,.1)
    m.block(glaze,turquoise,0,h-.9,0,2*w+.3,.6,2.7)
  })
  m.at(pose(0,0,back),()=>{
    m.of(ashlar,()=>m.arch(sand,w,2.6,5.4,2.6,h,1.6,18))
    for(const f of [0,pi]) m.at(pose(0,0,0,f),()=>{ m.of(dressed,()=>m.mould(cream,2.6,5.4,2.6,.5,1,18)); m.of(bronze,()=>m.mould(gilt,3.1,5.4,2.6,.14,.98,18)) })
    m.block(dressed,cream,0,h,0,2*w+1.4,.6,2.4,.08)
    // Above it the wall goes on up to the leaves.
    for(const f of [.8,-.8]) for(const s of sides) m.of(plaster,()=>m.patch(ochre,14,1,(u,v)=>{ const x=s*w*(s*f>0?u:1-u); return [x,v?under(x,back)+1:h,f] }))
  })
  for(const s of sides) {
    const l=front-back
    m.at(pose(s*w,0,(front+back)/2),()=>{
      m.block(ashlar,sand,0,0,0,1.3,h,l,.05)
      m.block(dressed,cream,0,h,0,2.2,.6,l+1,.08)
      m.block(glaze,turquoise,0,h-.8,0,1.5,.5,l)
      m.block(dressed,cream,-s*1.1,7.3,0,1.7,.3,l-2)
      for(let i=0;i<8;i++) m.block(ashlar,cream,s*.95,-6,l/2-3.5-i*6.9,1.5,h+5,1.7,.1)
    })
    for(let i=0;i<8;i++) { const z=front-3.4-i*6.9; m.bundle(s*w,h+.6,z,.42,under(w,z)-h,7) }
    // Ribs carry the leaves out to their edge.
    for(const z of [-91.4,...columns,-149]) m.of(oak,()=>m.tube(wood,Array.from({length:12},(_,i)=>{ const x=s*(1+(half-3)*(i/11)**1.3); return [x,under(x,z)+.25,z] as P }),t=>.62-.34*t,6))
  }
  for(const s of sides) for(const z of columns) m.bundle(s*nave,0,z,1.08,under(nave,z)+.4,8)
  // Under the readers the floor is laid in fields of pale stone between bands of glaze.
  for(const [x,d] of [[-21,20],[0,20.2],[21,20]]) for(let z=back+1.4;z<front-2;z+=7.45) m.of(lime,()=>m.face(0xf3e0bb,[x-d/2,.025,z+7.1],[x+d/2,.025,z+7.1],[x+d/2,.025,z],[x-d/2,.025,z]))
  for(let z=back+1.2;z<front;z+=7.45) m.of(glaze,()=>m.face(turquoise,[-31,.02,z+.2],[31,.02,z+.2],[31,.02,z-.15],[-31,.02,z-.15]))
  // The spine of the book is a beam with bronze heads.
  m.of(oak,()=>m.rod(wood,[0,spine(z1+1.5)-.6,z1+1.5],[0,spine(z0-1)-.6,z0-1],1.25,1.25,14))
  for(const z of [z1+1.3,-107,-123,-139]) m.of(bronze,()=>m.rod(gilt,[0,spine(z)-.6,z],[0,spine(z+.9)-.6,z+.9],1.42,1.42,14))
  // Bowls of light on long chains.
  for(const [i,z] of columns.entries()) if(i%2===0) for(const s of sides) lamp(m,s*6,6.6,z+4,under(6,z))
  return m
}
function lamp(m:Reed,x:number,y:number,z:number,top:number) {
  m.of(bronze,()=>{ m.rod(gilt,[x,y+1.6,z],[x,top,z],.045,.045,4); m.turn(gilt,x,z,[[y,.05],[y+.12,.42],[y+.4,.72],[y+.46,.74],[y+.4,.66],[y+.2,.3]],14); for(let i=0;i<3;i++) { const a=i*tau/3; m.rod(gilt,[x+.7*cos(a),y+.42,z+.7*sin(a)],[x,y+1.7,z],.03,.03,4) } })
  m.lantern(x,y+.36,z,.26,.5)
}
export function roof() {
  const m=new Reed('leaves')
  m.book(half,z0,z1,spine(z1),rise,6,.24,lean)
  return m
}
// One leaf has been turning since before the city. Its near corner already lies down, the far one still stands.
export function turning(n=34,k=16) {
  const m=new Reed('turning page'),reach=68,steps=90
  const at=(u:number,v:number):P=>{
    const z=mix(z1-1.5,z0+4,v)
    const from=mix(1.86,1.30,v), to=mix(2.95,2.25,v)+.35*sin(v*2.6)
    let x=0,y=0
    const l=u*reach*(1-.05*sin(v*3)), c=Math.ceil(u*steps)
    for(let i=0;i<c;i++) { const t=(i+.5)/steps, a=mix(from,to,t**1.35)+.10*sin(t*7+v*3); x+=cos(a)*l/c; y+=sin(a)*l/c }
    return [x,spine(z)+.4+y,z+1.4*sin(u*3)*v]
  }
  m.of(script,()=>m.patch(papyrus,n,k,at))
  return m
}

// The bookcases that stand between the columns, and the ones along the walls.
export const caseWidth=4, caseHigh=6.6
export function bookcase() {
  const m=new Reed('bookcase')
  m.shelves(caseWidth-.24,.3,caseHigh-.3,0,.46)
  m.block(oak,wood,0,0,-.2,caseWidth,.3,.62,.03)
  m.block(oak,wood,0,caseHigh-.3,-.2,caseWidth,.3,.66,.05)
  for(const s of sides) m.block(oak,wood,s*(caseWidth/2-.08),0,-.2,.17,caseHigh,.6,.03)
  m.block(bronze,gilt,0,caseHigh-.2,.14,.5,.1,.04)
  return m
}
export function bookcases(body:Body) {
  const list:Matrix4[]=[]
  const {front,back}=hall, w=hall.half
  for(const s of sides) {
    for(let i=0;i<13;i++) for(const y of [0,7.6]) list.push(pose(s*(w-1.15-(y?0:.0)),crown+y,front-2.6-i*4.02,-s*pi/2))
    for(const z of columns.slice(1)) for(const x of [17.4,21.4]) {
      list.push(pose(s*x,crown,z+.32),pose(s*x,crown,z-.32,pi))
      body.box(s*x,crown,z,caseWidth,caseHigh,1.5)
    }
  }
  body.box(-w+1,crown,(front+back)/2,1,caseHigh,front-back); body.box(w-1,crown,(front+back)/2,1,caseHigh,front-back)
  return list
}

// Tables, stools and the chairs nobody was ever born to sit on.
export interface Seat { x:number; z:number; yaw:number }
export const tableFrom=-104, tableTo=-142, deskHigh=.8
export function desk() {
  const m=new Reed('desk'),l=4.2
  m.block(oak,wood,0,deskHigh-.1,0,2.1,.1,l,.03)
  m.block(oak,0x8a5c36,0,deskHigh-.24,0,1.7,.14,l-.1)
  for(const s of sides) { m.block(oak,wood,s*.72,0,-l/2+.5,.16,deskHigh-.1,.3,.02); m.block(oak,wood,s*.72,0,l/2-.5,.16,deskHigh-.1,.3,.02) }
  m.block(oak,wood,0,.2,0,.14,.16,l-1)
  return m
}
export function chair() {
  const m=new Reed('chair')
  // A back three metres high over a seat for a doll.
  for(const s of sides) {
    m.of(oak,()=>{ m.box(wood,s*.25,0,-.2,.07,3.2,.07); m.box(wood,s*.25,0,.2,.07,1.32,.07) })
    for(let y=.35;y<1.2;y+=.32) m.of(oak,()=>m.box(wood,0,y,.21,.5,.05,.05))
    m.of(bronze,()=>m.oval(gilt,s*.25,3.3,-.2,.07,.12,.07,8))
  }
  m.block(oak,wood,0,1.3,0,.56,.07,.5,.02)
  m.block(wool,0x4f9e96,0,1.37,0,.44,.1,.4,.04)
  for(const x of [-.12,0,.12]) m.of(oak,()=>m.box(wood,x,1.4,-.2,.045,1.6,.035))
  m.block(oak,wood,0,2.95,-.2,.56,.22,.06,.02)
  return m
}
export function stool() {
  const m=new Reed('stool')
  m.of(oak,()=>{ for(const s of sides) for(const t of sides) m.rod(wood,[s*.19,0,t*.19],[s*.13,.4,t*.13],.028,.028,5) })
  m.block(wool,0xa9523a,0,.38,0,.44,.07,.44,.03)
  return m
}
// What each of them holds. The same sheet, the same words.
export function sheet(m:Reed) {
  m.of(script,()=>m.patch(papyrus,4,10,(u,v)=>[(u-.5)*.40,.02+.05*sin(v*5.2)+.035*(2*u-1)**2,(.5-v)*-.62]))
  for(const s of sides) m.of(chalk,()=>m.rod(cream,[-.23,.045,s*.32],[.23,.045,s*.32],.034,.034,7))
}

// One sheet for all of them, down the table, out of the hall, and torn off before the gate.
export function endless() {
  const m=new Reed('one papyrus'),w=1.22,line:P[]=[]
  for(let z=tableFrom+1.2;z>tableTo-1;z-=.55) line.push([0,crown+deskHigh+.035+.018*sin(z*2.3)+(z>tableFrom+.4?-.5*(z-tableFrom-.4):0),z])
  const goal=court.wall+4.6, from=tableTo-1.2
  for(let i=1;i<=52;i++) { const t=i/52,z=mix(from,goal,t); line.push([-2.1*t*t+.25*sin(t*6)*t*(1-t)*4,crown+deskHigh+.05+5.0*sin(pi*min(1,t*1.02))**1.15+1.7*t*t+.12*sin(t*21)*t,z]) }
  const last=line.length-1
  m.of(long,()=>m.patch(papyrus,last,8,(u,v)=>{
    const i=Math.round(u*last),[x,y,z]=line[i], a=(v-.5)*w, torn=i===last?.28*sin(v*17)+.18*sin(v*41):0
    const roll=i>70?.22*sin((i-70)*.09):0
    return [x+a*cos(roll),y+a*sin(roll)+.10*(2*v-1)**2*(i>70?1:.25),z+torn]
  }))
  return m
}

export function gate() {
  const m=new Reed('little gate'),r=.62,spring=1.62,z=court.wall
  m.at(pose(0,0,z),()=>{
    m.of(dressed,()=>{ m.arch(cream,2.4,r,spring,r,4.2,1.7,16) })
    m.at(pose(0,0,0),()=>m.of(dressed,()=>m.mould(sand,r,spring,r,.3,1.0,16)))
    m.block(dressed,cream,0,-.16,.9,2.6,.18,1.1,.05)
    // The leaf sits deep, and shut.
    m.of(bronze,()=>{
      m.patch(0xc08c4c,14,1,(u,v)=>[-r+2*r*u,v?spring+sin(Math.acos(2*u-1))*r:0,-.12])
      for(const y of [.1,.78,1.5]) m.slab(gilt,0,y,-.09,1.2,.11,.06,.02)
      for(const x of [-.55,0,.55]) m.slab(gilt,x,.1,-.085,.09,spring-.1,.05,.02)
      for(const x of [-.28,.28]) for(const y of [.48,1.18]) for(let i=0;i<7;i++) { const a=i*tau/7; m.oval(0xe8bd74,x+.13*cos(a),y+.13*sin(a),-.08,.055,.055,.03,6) }
      m.tube(0xf0cc8a,Array.from({length:13},(_,i)=>[.4+.075*sin(i*tau/12),1.0+.075*cos(i*tau/12),-.03] as P),()=>.013,6)
    })
  })
  return m
}
export function cloister() {
  const m=new Reed('cloister'),{half:w,wall}=court,back=hall.back-.8,l=back-wall
  for(const s of sides) {
    m.block(ashlar,sand,s*(w+.6),-1,(back+wall)/2,1.2,10.4,l+2,.08)
    m.block(dressed,cream,s*(w+.6),9.4,(back+wall)/2,1.7,.4,l+2,.08)
  }
  // The lamp of the gate hangs from an arm let into the old wall.
  lamp(m,1.9,3.1,wall+2.2,6.6)
  m.of(bronze,()=>{
    m.rod(gilt,[1.9,6.6,wall+.4],[1.9,6.6,wall+2.45],.06,.05,6)
    m.tube(gilt,[[1.9,5.3,wall+.6],[1.9,5.6,wall+1.3],[1.9,6.5,wall+1.9]],()=>.045,6)
    m.oval(gilt,1.9,6.6,wall+2.5,.09,.09,.09,8)
  })
  // The end wall is older than the rest: loose courses, a ragged top.
  const r=m.rand
  m.of(lime,()=>{
    for(let j=0;j<9;j++) for(let x=-w-1.2+(j%2)*.8;x<w+1.2;) {
      const k=1.5+r()*1.3,c=x+k/2,y=-.6+j*1.36
      x+=k
      if(abs(c)<k/2+2.35&&y<4.2||j>6&&r()<.3+.3*(j-7)) continue
      m.slab([0xd9cdb0,0xc7bd9f,0xe5d8b8,0xbdb79f][Math.floor(r()*4)],c,y,wall+(r()-.5)*.24,k-.03,1.33,1.5,.09)
    }
  })
  m.block(lime,0xb8ad90,0,4.1,wall-.05,4.6,4.4,1.2)
  // Behind the loose stones it is solid, no daylight comes through.
  for(const s of sides) m.block(lime,0x9d9479,s*(w/2+1.7),-1,wall-.45,w-.2,9.2,.7)
  return m
}
export function ivy(few=1) {
  const m=new Reed('ivy'),r=m.rand,n=Math.round(330/few),grown=Math.sqrt(few)
  for(let s=0;s<5;s++) { let x=(r()-.5)*2.6,y=-1.6; m.tube(0x5b4a34,Array.from({length:9},()=>{ x+=(r()-.5)*.4; y+=.4; return [x,y,.05+.05*r()] as P }),t=>.035-.02*t,5) }
  for(let i=0;i<n;i++) {
    const x=(r()-.5)*3.2,y=(r()-.5)*3.3,z=.07+.24*r(),k=(.10+.09*r())*grown
    const c=[0x5c7d3e,0x789748,0x4c6d3a,0x8ea352,0x68883f,0xb99a45][Math.floor(r()**1.3*6)]
    m.at(new Matrix4().makeRotationFromEuler(new Euler( .5*(r()-.6),(r()-.5)*1.3,(r()-.5)*1.4)).setPosition(x,y,z),()=>{
      m.face(c,[0,k*.6,0],[-k,k*.35,-.03],[-k*.55,-k*.5,-.02],[0,-k*1.1,.02])
      m.face(c,[0,k*.6,0],[0,-k*1.1,.02],[k*.55,-k*.5,-.02],[k,k*.35,-.03])
    })
  }
  return m
}
// Late sun between the leaves and the wall, made visible by the dust of papyrus.
export function shafts() {
  const m=new Reed('shafts')
  for(let i=0;i<6;i++) { const z=hall.front-5-i*8.2; for(const k of [0,2.4]) m.patch(0xffffff,1,1,(u,v)=>[mix(-31,24,u),crown+27+k*.5-u*55/3-v*(7-k*.6),z-15.9*u-k*.8]) }
  return m
}
export const library={columns,porch,under}
