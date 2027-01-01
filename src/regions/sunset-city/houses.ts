import { Stone, pi, pose, sides, type P } from '../_kit-oukranos/stone.ts'

// Old houses of the hill. Origin in the middle of the doorstep, face to +Z.
export const board=0, brick=1, roofing=2, trim=3, plinth=4, oak=5, glass=6, iron=7, slate=8, pot=9
const white=0xfff0d6, granite=0xe8dccb
export interface Hole { x:number; y:number; w:number; h:number; bare?:boolean }
type Line=[across:number,y:number][]

// 0 at the door, 1 across the lane, 2 down the hill, 3 beyond it.
let detail=0
export class House extends Stone {
  skin=board
  paint=0xf2dcae
  red=0xa3402c
  shutter=0

  override geometry() {
    const g=super.geometry(),{strokeUv,inkTone}=g.attributes
    for(let i=0;i<strokeUv.count;i++) if(inkTone.getX(i)===board) strokeUv.setXY(i,strokeUv.getY(i),-strokeUv.getX(i))
    return g
  }
  flat(ink:number,c:number,a:P,b:P,d:P,e:P) { this.inlay(ink,()=>this.face(c,a,b,d,e)) }
  block(ink:number,c:number,x:number,y:number,z:number,w:number,h:number,d:number,b=.025) {
    if(detail>1&&Math.max(w,h,d)<(detail>2?3:1.4)||detail&&Math.max(w,h,d)<.6) return
    this.inlay(ink,()=>detail?this.box(c,x,y,z,w,h,d):this.slab(c,x,y,z,w,h,d,b))
  }

  // A wall with true openings, sash windows set back into it.
  wall(w:number,y0:number,y1:number,holes:Hole[],ink=this.skin,c=this.paint) {
    if(detail>1) {
      this.flat(ink,c,[-w/2,y0,0],[w/2,y0,0],[w/2,y1,0],[-w/2,y1,0])
      for(const h of holes) this.sash(h.x,h.y,h.w,h.h,ink===brick)
      return
    }
    const xs=[-w/2,...holes.flatMap(h=>[h.x-h.w/2,h.x+h.w/2]),w/2].sort((a,b)=>a-b).filter((v,i,l)=>!i||v-l[i-1]>1e-4)
    const ys=[y0,...holes.flatMap(h=>[h.y,h.y+h.h]),y1].sort((a,b)=>a-b).filter((v,i,l)=>!i||v-l[i-1]>1e-4)
    this.inlay(ink,()=>{
      for(let i=1;i<xs.length;i++) {
        // Runs of wall above and below an opening stay one sheet.
        let start=ys[0]
        const u=(xs[i]+xs[i-1])/2, close=(end:number)=>{ if(end>start) this.face(c,[xs[i-1],start,0],[xs[i],start,0],[xs[i],end,0],[xs[i-1],end,0]) }
        for(let j=1;j<ys.length;j++) {
          const v=(ys[j]+ys[j-1])/2
          if(holes.some(h=>abs(u-h.x)<h.w/2&&v>h.y&&v<h.y+h.h)) { close(ys[j-1]); start=ys[j] }
        }
        close(y1)
      }
    })
    for(const h of holes) {
      const l=h.x-h.w/2,r=h.x+h.w/2,t=h.y+h.h,k=-.17
      this.inlay(ink===brick?brick:trim,()=>{
        const f=ink===brick?c:white
        this.face(f,[l,h.y,0],[l,h.y,k],[l,t,k],[l,t,0])
        this.face(f,[r,h.y,k],[r,h.y,0],[r,t,0],[r,t,k])
        this.face(f,[l,t,k],[r,t,k],[r,t,0],[l,t,0])
        this.face(f,[l,h.y,0],[r,h.y,0],[r,h.y,k],[l,h.y,k])
      })
      if(!h.bare) this.sash(h.x,h.y,h.w,h.h,ink===brick)
    }
  }
  sash(x:number,y:number,w:number,h:number,stone=false,z=0) {
    const l=x-w/2,r=x+w/2,t=y+h,g=z-.12
    // Every window keeps its own evening: the red of its glass is a number, not a colour.
    const own=(Math.floor(this.rand()*255)<<16)|0xffff
    if(detail>1) {
      const q=(ink:number,c:number,e:number,f:number)=>this.flat(ink,c,[l-e,y-e,f],[r+e,y-e,f],[r+e,t+e,f],[l-e,t+e,f])
      if(detail<3) q(trim,white,.14,.03)
      q(glass,own,0,.055)
      return
    }
    this.flat(glass,own,[l,y,g],[r,y,g],[r,t,g],[l,t,g])
    this.inlay(trim,()=>{
      const bar=(a:number,b:number,c:number,d:number,at:number)=>this.face(white,[a,b,at],[c,b,at],[c,d,at],[a,d,at])
      if(!detail) { for(const [a,b] of [[l,l+.06],[r-.06,r]]) bar(a,y,b,t,g+.05); bar(l,y,r,y+.08,g+.05); bar(l,t-.06,r,t,g+.05) }
      bar(l,y+h/2-.035,r,y+h/2+.035,g+.06)
      if(detail) return
      for(const k of [1,2]) bar(l+k*w/3-.02,y,l+k*w/3+.02,t,g+.03)
      for(const k of [.25,.75]) bar(l,y+k*h-.02,r,y+k*h+.02,g+.03)
    })
    if(stone) {
      this.block(trim,0xf5e2c4,x,t,z+.03,w+.34,.24,.1)
      this.block(trim,0xf5e2c4,x,y-.12,z+.06,w+.2,.12,.22)
    } else {
      this.block(trim,white,x,t,z+.03,w+.3,.15,.1)
      for(const s of sides) this.block(trim,white,x+s*(w/2+.065),y,z+.02,.13,h,.07)
      this.block(trim,white,x,y-.1,z+.06,w+.3,.1,.17)
    }
    if(this.shutter) for(const s of sides) this.block(oak,this.shutter,x+s*(w/2+.13+w*.27),y-.02,z+.045,w*.52,h+.04,.06)
  }

  // The outline runs from eave to eave. Boards close the ends.
  roof(line:Line,from:number,to:number,over=.26,ink=roofing,c=this.red,thick=.15) {
    const n=line.length-1, a=from-over,b=to+over
    const out=line.map(([x,y])=>[x,y] as [number,number])
    for(const [i,j] of [[0,1],[n,n-1]]) {
      const [x,y]=line[i],[p,q]=line[j],l=Math.hypot(p-x,q-y)
      out[i]=[x-(p-x)/l*over*1.3,y-(q-y)/l*over*1.3]
    }
    for(let i=1;i<=n;i++) {
      const [x,y]=out[i-1],[p,q]=out[i]
      const up=q>=y
      this.inlay(ink,()=>this.patch(c,detail?1:4,detail?1:3,(u,v)=>{
        const t=up?v:1-v
        return [mix(x,p,t),mix(y,q,t)+thick-.035*Math.sin(3*u+x)*Math.sin(pi*v),up?mix(a,b,u):mix(b,a,u)]
      }))
      if(detail>2) continue
      this.flat(trim,0xc9b294,[x,y,a],[p,q,a],[p,q,b],[x,y,b])
      this.flat(trim,white,[x,y-.1,b],[p,q-.1,b],[p,q+thick,b],[x,y+thick,b])
      this.flat(trim,white,[p,q-.1,a],[x,y-.1,a],[x,y+thick,a],[p,q+thick,a])
    }
    if(detail<3) for(const [i,s] of [[0,-1],[n,1]]) {
      const [x,y]=out[i]
      this.flat(trim,white,...(s<0 ? [[x,y-.1,a],[x,y-.1,b],[x,y+thick,b],[x,y+thick,a]] : [[x,y-.1,b],[x,y-.1,a],[x,y+thick,a],[x,y+thick,b]]) as [P,P,P,P])
    }
  }
  gable(line:Line,y0:number,z:number,front:boolean,ink=this.skin,c=this.paint) {
    this.inlay(ink,()=>{
      for(let i=1;i<line.length;i++) {
        const [x,y]=line[i-1],[p,q]=line[i]
        if(front) this.face(c,[x,y0,z],[p,y0,z],[p,q,z],[x,y,z])
        else this.face(c,[p,y0,z],[x,y0,z],[x,y,z],[p,q,z])
      }
    })
  }
  chimney(x:number,z:number,y0:number,y1:number,w=.85,d=.7) {
    this.inlay(brick,()=>detail?this.box(0xb25a40,x,y0,z,w,y1-y0,d):this.slab(0xb25a40,x,y0,z,w,y1-y0,d,.03))
    if(detail>1) return
    this.block(brick,0x9c4a35,x,y1-.42,z,w+.12,.2,d+.12)
    this.block(trim,granite,x,y1,z,w+.1,.08,d+.1)
    this.inlay(pot,()=>{ for(const s of sides) this.turn(0xc07048,x+s*w*.23,z,[[y1+.05,.12],[y1+.5,.1],[y1+.52,.13],[y1+.56,.1],[y1+.3,.07]],7) })
  }
  dormer(x:number,y:number,z:number,w=1.25,h=1.35,back=2.2) {
    if(detail>2) return
    this.at(pose(x,y,z),()=>{
      this.gable([[-w/2,h],[0,h+w*.42],[w/2,h]],-.5,0,true)
      this.inlay(this.skin===brick?slate:this.skin,()=>{
        const c=this.skin===brick?0x7a5a50:this.paint
        this.face(c,[w/2,-.5,0],[w/2,-.5,-back],[w/2,h,-back],[w/2,h,0])
        this.face(c,[-w/2,-.5,-back],[-w/2,-.5,0],[-w/2,h,0],[-w/2,h,-back])
      })
      const s=this.shutter
      this.shutter=0
      this.sash(0,.12,w*.62,h-.3,false,.13)
      this.shutter=s
      this.roof([[-w/2,h],[0,h+w*.42],[w/2,h]],-back,0,.13,roofing,this.red,.08)
    })
  }
  entry(x:number,floor:number,c:number,fan:boolean,steps=3) {
    const w=1.02,h=2.24
    if(detail>1) { this.flat(oak,c,[x-w/2,floor,.03],[x+w/2,floor,.03],[x+w/2,floor+h,.03],[x-w/2,floor+h,.03]); if(detail<3) this.block(trim,white,x,floor+h+.1,.14,w+.94,.3,.42); return }
    for(let i=0;i<4;i++) for(const s of sides) this.block(oak,c,x+s*.235,floor+.12+i*.54,-.1,.36,.44,.05,.012)
    this.flat(oak,c,[x-w/2,floor,-.12],[x+w/2,floor,-.12],[x+w/2,floor+h,-.12],[x-w/2,floor+h,-.12])
    for(const s of sides) {
      this.block(trim,white,x+s*(w/2+.16),floor,.06,.26,h+(fan?.5:.12),.16)
      this.block(trim,white,x+s*(w/2+.16),floor,.08,.32,.2,.22)
    }
    if(fan) {
      this.inlay(glass,()=>this.patch(0x80ffff,8,1,(u,v)=>[x-v*.5*Math.cos(pi*u),floor+h+.02+v*.42*Math.sin(pi*u),-.05]))
      this.inlay(trim,()=>this.patch(white,9,1,(u,v)=>[x-(.5+.13*v)*Math.cos(pi*u),floor+h+.02+(.42+.13*v)*Math.sin(pi*u),.03]))
    }
    this.block(trim,white,x,floor+h+(fan?.5:.12),.14,w+.94,.2,.42)
    this.block(trim,white,x,floor+h+(fan?.7:.32),.2,w+1.1,.1,.56)
    for(let i=0;i<steps;i++) this.block(plinth,granite,x,floor-.17*(i+1)-.02,.3+.32*i/2,1.7+.2*i,.19,.62+.32*i,.03)
    this.inlay(iron,()=>{ this.oval(0xb89048,x+.36,floor+1.05,-.04,.035,.035,.035,6) })
  }
  footing(w:number,d:number,floor:number,drop=3.2) {
    for(const [x,z,u,v] of [[0,.05,w+.16,.3],[0,-d-.05,w+.16,.3],[-w/2-.0,-d/2,.3,d],[w/2,-d/2,.3,d]]) this.block(plinth,granite,x,-drop,z-.1*Math.sign(z),u,drop+floor,v,.05)
  }
  // Four walls round the body. The sides count from the front corner.
  body(w:number,d:number,y0:number,y1:number,front:Hole[],right:Hole[],left:Hole[],back:Hole[]) {
    this.wall(w,y0,y1,front)
    this.at(pose(w/2,0,-d/2,pi/2),()=>this.wall(d,y0,y1,right))
    this.at(pose(-w/2,0,-d/2,-pi/2),()=>this.wall(d,y0,y1,left))
    this.at(pose(0,0,-d,pi),()=>this.wall(w,y0,y1,back))
    if(detail>2) return
    if(this.skin===board) for(const s of sides) for(const z of [0,-d]) this.block(trim,white,s*(w/2-.02),y0,z+(z?.02:-.02),.2,y1-y0,.2,.02)
    else for(const y of [y0]) this.block(trim,0xf5e2c4,0,y-.1,-d/2,w+.12,.14,d+.12,.03)
  }
}
const abs=Math.abs
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const row=(xs:number[],y:number,w=.92,h=1.5):Hole[]=>xs.map(x=>({x,y,w,h}))

type Make=()=>House
const doors=[0x6d2a22,0x2f4a3b,0x2c3c54,0x54301f]
// A door is cut like a window and hung afterwards.
const door=(x:number,floor:number):Hole=>({x,y:floor,w:1.02,h:2.24,bare:true})

export const houses:Record<string,Make>={
  // The oldest: a jettied house with a great middle chimney and small lights.
  overhang() {
    const m=new House('overhang'),w=8.6,d=6.4,f=.5
    m.paint=0xb08a5c
    m.footing(w,d,f)
    m.body(w,d,f,3,[...row([-2.9,2.9],1.35,1.05,1.1),door(0,f)],row([-1.4,1.5],1.35,.85,1.1),row([-1.4,1.5],1.35,.85,1.1),row([-2,2],1.35,.85,1.1))
    m.entry(0,f,doors[3],false)
    m.at(pose(0,0,.45),()=>m.body(w+.1,d+.45,2.95,5.5,row([-2.9,0,2.9],3.75,1.05,1.15),row([-1.7,1.6],3.75,.85,1.15),row([-1.7,1.6],3.75,.85,1.15),row([-2,2],3.75,.85,1.1)))
    m.block(trim,0x8a6844,0,2.86,.24,w+.2,.2,.52)
    for(const x of [-4.1,-1.4,1.4,4.1]) m.inlay(trim,()=>m.turn(0x8a6844,x,.36,[[2.35,.02],[2.45,.1],[2.62,.13],[2.75,.07],[2.9,.13]],8))
    const line:Line=[[-d-.0,5.5],[-d/2+.2,9.4],[.45,5.5]]
    m.at(pose(0,0,0,-pi/2),()=>{ const l=line.map(([z,y])=>[z,y] as [number,number]); m.gable(l,5.5,w/2+.05,true); m.gable(l,5.5,-w/2-.05,false); m.roof(l,-w/2,w/2) })
    for(const s of sides) m.at(pose(s*2.3,5.5,.45),()=>{
      const g:Line=[[-1.5,0],[0,2.3],[1.5,0]]
      m.gable(g,0,.02,true)
      m.roof(g,-2.6,.02,.16)
      m.sash(0,.45,.8,.95,false,.15)
    })
    m.chimney(0,-d/2+.1,7.5,11,1.7,1.1)
    return m
  },
  saltbox() {
    const m=new House('saltbox'),w=8.2,d=8.4,f=.45
    m.paint=0xa9b08a
    m.footing(w,d,f)
    m.wall(w,f,5.3,[...row([-2.9,-1.5,1.5,2.9],1.2,.86,1.4),...row([-2.9,-1.5,0,1.5,2.9],3.55,.86,1.35),door(0,f)])
    m.at(pose(0,0,-d,pi),()=>m.wall(w,f,2.7,row([-2.5,.3,2.5],1.15,.8,1.1)))
    m.entry(0,f,doors[0],false)
    const l:Line=[[-d,2.7],[-2.7,8.5],[0,5.3]]
    m.at(pose(0,0,0,-pi/2),()=>{ m.gable(l,f,w/2,true); m.gable(l,f,-w/2,false); m.roof(l,-w/2,w/2) })
    for(const s of sides) m.at(pose(s*w/2,0,-2.7,s*pi/2),()=>{
      for(const [x,y] of [[-1.3,1.2],[1.3,1.2],[-1,3.6],[1,3.6],[0,6.1]]) m.sash(x,y,.8,y>6?1:1.3,false,.13)
    })
    for(const x of [-w/2,w/2]) m.block(trim,white,x*.995,f,-.04,.2,4.9,.2,.02)
    m.chimney(.2,-2.8,7.6,10.2,1.5,1)
    return m
  },
  gambrel() {
    const m=new House('gambrel'),w=6.6,d=8.2,f=.55
    m.paint=0xe9c98d
    m.shutter=0x4d5f45
    m.footing(w,d,f)
    m.body(w,d,f,3.2,[...row([.3,2.1],1.25,.88,1.45),door(-1.9,f)],row([-2.6,0,2.6],1.25,.88,1.45),row([-2.6,0,2.6],1.25,.88,1.45),row([-1.6,1.6],1.25,.88,1.3))
    m.entry(-1.9,f,doors[1],false)
    const l:Line=[[-w/2,3.2],[-w/2+1.1,5.9],[0,7.4],[w/2-1.1,5.9],[w/2,3.2]]
    m.gable(l,3.2,0,true)
    m.gable(l,3.2,-d,false)
    m.shutter=0
    m.sash(-1,3.75,.86,1.4,false,.13)
    m.sash(1,3.75,.86,1.4,false,.13)
    m.at(pose(0,0,-d,pi),()=>{ for(const s of sides) m.sash(s,3.75,.86,1.4,false,.13) })
    m.roof(l,-d,0)
    for(const s of sides) for(const z of [-2.4,-5.6]) m.at(pose(s*(w/2-.42),4.1,z,s*pi/2),()=>m.dormer(0,0,.25,1.15,1.3,1.5))
    m.chimney(0,-1.6,6.4,9,.8,.8)
    m.chimney(0,-6.6,6.4,9,.8,.8)
    return m
  },
  // Brick of the young republic, square and calm.
  federal() {
    const m=new House('federal'),w=9.4,d=8,f=.8
    m.skin=brick
    m.paint=0xc0694c
    m.shutter=0x33453c
    m.footing(w,d,f)
    const x=[-3.6,-1.8,0,1.8,3.6]
    m.body(w,d,f,9,[...row(x.filter(v=>v),1.5,.95,1.75),...row(x,4.4,.95,1.65),...row(x,7,.95,1.2),door(0,f)],
      [...row([-2,2],1.5),...row([-2,2],4.4)],[...row([-2,2],1.5),...row([-2,2],4.4)],[...row([-2.6,0,2.6],1.5),...row([-2.6,0,2.6],4.4)])
    m.entry(0,f,doors[2],true,4)
    m.block(trim,white,0,8.95,-d/2,w+.5,.22,d+.5,.05)
    m.block(trim,white,0,9.15,-d/2,w+.8,.12,d+.8,.04)
    const top=11,k=.36
    m.inlay(slate,()=>{
      const a=w/2+.36,b=d/2+.36,z=-d/2
      const q:P[]=[[-a,9.27,z+b],[a,9.27,z+b],[a,9.27,z-b],[-a,9.27,z-b]],t:P[]=[[-a*k,top,z+b*.2],[a*k,top,z+b*.2],[a*k,top,z-b*.2],[-a*k,top,z-b*.2]]
      for(let i=0;i<4;i++) m.face(0xd9c9c4,q[i],q[(i+1)%4],t[(i+1)%4],t[i])
      m.face(0xd9c9c4,t[0],t[1],t[2],t[3])
    })
    for(const s of sides) for(const z of [-1.8,-d+1.8]) m.chimney(s*(w/2-.4),z,8.4,12,.75,1.3)
    return m
  },
  // One of a row on the hill, with a swelling front.
  bow() {
    const m=new House('bow'),w=7.2,d=9,f=.9,out=1.05,span=4.3,cx=1.2
    m.skin=brick
    m.paint=0xb35d45
    m.footing(w,d,f)
    m.body(w,d,f,9.4,[door(-2.3,f),...row([-2.3],4.6,.95,1.75),...row([-2.3],7.4,.95,1.4)],[],[],[...row([-2,0,2],1.6),...row([-2,0,2],4.6),...row([-2,0,2],7.4,.92,1.3)])
    m.entry(-2.3,f,doors[0],true,4)
    // Three chords of a circle carry the windows.
    const at=(i:number):[number,number]=>{ const a=(i/3-.5)*pi*.8; return [cx+span/2*Math.sin(a)/Math.sin(pi*.4),out*(Math.cos(a)-Math.cos(pi*.4))/(1-Math.cos(pi*.4))] }
    for(let i=0;i<3;i++) {
      const [x,z]=at(i),[p,q]=at(i+1),l=Math.hypot(p-x,q-z)
      m.at(pose((x+p)/2,0,(z+q)/2,Math.atan2(-(q-z),p-x)),()=>{
        m.wall(l,-2.5,9.4,[...row([0],1.6,.92,2),...row([0],4.6,.92,1.75),...row([0],7.4,.92,1.4)])
        m.block(trim,0xf5e2c4,0,3.95,.02,l+.1,.18,.1)
        m.block(trim,white,0,9.3,.06,l+.24,.3,.34)
        m.block(plinth,granite,0,-3,.05,l+.1,3.7,.16)
      })
    }
    m.inlay(slate,()=>{ for(let i=0;i<3;i++) { const [x,z]=at(i),[p,q]=at(i+1); m.face(0xcabbb8,[x,9.6,z+.1],[p,9.6,q+.1],[cx,9.75,-.3]) } })
    m.block(trim,white,0,9.3,.06,w+.2,.3,.3)
    const l:Line=[[-d,9.4],[-d/2,12.3],[0,9.5]]
    m.at(pose(0,0,0,-pi/2),()=>{ m.gable(l,9.3,w/2,true); m.gable(l,9.3,-w/2,false); m.roof(l,-w/2,w/2,.06,slate,0xd0bdb6) })
    m.red=0xcdb8b0
    for(const x of [-1.7,1.7]) m.dormer(x,10.15,-.75,1.2,1.3,2)
    m.chimney(-w/2+.45,-d/2,11,14,.75,1.6)
    return m
  },
  cape() {
    const m=new House('cape'),w=8.4,d=6.6,f=.4
    m.paint=0xf3e2bd
    m.shutter=0x6b3a30
    m.footing(w,d,f)
    m.body(w,d,f,2.9,[...row([-3,-1.5,1.5,3],1.1,.84,1.35),door(0,f)],row([-1.5,1.5],1.1,.84,1.35),row([-1.5,1.5],1.1,.84,1.35),row([-2.4,0,2.4],1.1,.84,1.2))
    m.entry(0,f,doors[1],false,2)
    m.shutter=0
    const l:Line=[[-d,2.9],[-d/2,6.6],[0,2.9]]
    m.at(pose(0,0,0,-pi/2),()=>{ m.gable(l,2.9,w/2,true); m.gable(l,2.9,-w/2,false); m.roof(l,-w/2,w/2) })
    for(const s of sides) {
      m.dormer(s*2.1,3.75,-.85,1.3,1.25,2)
      m.at(pose(s*w/2,0,-d/2,s*pi/2),()=>m.sash(0,3.7,.84,1.25,false,.13))
    }
    m.chimney(0,-d/2,5.8,8,1.35,.95)
    return m
  },
  captain() {
    const m=new House('captain'),w=10.2,d=8.4,f=.75
    m.paint=0xf0c66f
    m.shutter=0x3d5547
    m.footing(w,d,f)
    const x=[-3.9,-1.95,0,1.95,3.9]
    m.body(w,d,f,6.7,[...row(x.filter(v=>v),1.4,.95,1.65),...row(x,4.4,.95,1.55),door(0,f)],[...row([-2.2,2.2],1.4),...row([-2.2,2.2],4.4)],[...row([-2.2,2.2],1.4),...row([-2.2,2.2],4.4)],[...row([-3,3],1.4),...row([-3,3],4.4)])
    m.entry(0,f,doors[0],true,4)
    m.shutter=0
    for(const s of sides) for(const x of [-1.05,1.05]) if(s>0) {
      m.inlay(trim,()=>m.turn(white,x,.95,[[f-.5,.17],[f,.17],[f+.1,.13],[f+2.65,.11],[f+2.7,.17],[f+2.8,.17],[f+2.8,.02]],6))
    }
    m.block(trim,white,0,f+2.95,.55,2.9,.28,1.3,.04)
    m.block(plinth,granite,0,-.4,.75,3,f+.3,1.6,.04)
    m.block(trim,white,0,6.65,-d/2,w+.55,.26,d+.55,.05)
    const a=w/2+.42,b=d/2+.42,z=-d/2,y=6.92,top=9.2
    m.inlay(roofing,()=>{
      const q:P[]=[[-a,y,z+b],[a,y,z+b],[a,y,z-b],[-a,y,z-b]],t:P[]=[[-1.9,top,z+1.5],[1.9,top,z+1.5],[1.9,top,z-1.5],[-1.9,top,z-1.5]]
      for(let i=0;i<4;i++) m.face(m.red,q[i],q[(i+1)%4],t[(i+1)%4],t[i])
    })
    m.block(trim,white,0,top-.05,z,4.1,.16,3.3,.03)
    // The walk where someone looked out for a sail.
    for(const s of sides) {
      m.block(trim,white,0,top+.75,z+s*1.5,3.9,.09,.12)
      m.block(trim,white,s*1.9,top+.75,z,.12,.09,3.1)
      for(let i=0;i<9;i++) m.block(trim,white,-1.8+i*.45,top+.1,z+s*1.5,.07,.68,.07)
      for(let i=0;i<6;i++) m.block(trim,white,s*1.9,top+.1,z-1.1+i*.45,.07,.68,.07)
    }
    for(const s of sides) m.chimney(s*2.9,z,7.8,11,.8,1.2)
    m.dormer(0,7.1,-.55,1.5,1.35,2)
    return m
  },
  // A narrow house with its gable to the street, the commonest of all.
  gabled() {
    const m=new House('gabled'),w=5.6,d=8.6,f=.5
    m.paint=0xd9d2b4
    m.footing(w,d,f)
    m.body(w,d,f,5.7,[...row([.2,1.7],1.25,.88,1.5),...row([-1.6,.2,1.7],3.9,.88,1.4),door(-1.6,f)],
      [...row([-2.7,0,2.7],1.25),...row([-2.7,0,2.7],3.9,.9,1.4)],[...row([-2.7,2.7],1.25),...row([-2.7,2.7],3.9,.9,1.4)],[...row([-1.3,1.3],1.25),...row([-1.3,1.3],3.9,.9,1.4)])
    m.entry(-1.6,f,doors[2],false)
    const l:Line=[[-w/2,5.7],[0,9.3],[w/2,5.7]]
    m.gable(l,5.7,0,true)
    m.gable(l,5.7,-d,false)
    m.sash(0,6.4,.9,1.35,false,.13)
    m.at(pose(0,0,-d,pi),()=>m.sash(0,6.4,.9,1.35,false,.13))
    m.roof(l,-d,0,.3)
    m.chimney(.3,-3.4,8,10.6,.9,.9)
    return m
  },
}
export const footprint:Record<string,[w:number,d:number,h:number,ridge:number]>={
  overhang:[8.9,6.9,5.5,9.4],saltbox:[8.4,8.5,4.6,8.4],gambrel:[6.8,8.3,4.5,7.3],federal:[9.6,8.1,9.2,11],
  bow:[7.3,9,9.4,12.2],cape:[8.5,6.7,2.9,6.5],captain:[10.4,8.5,6.8,9.2],gabled:[5.8,8.7,5.7,9.2],
}

// A white meeting house with its steeple, clear against the evening.
export function meeting() {
  const m=new House('meeting house'),w=13,d=20,f=.8
  m.paint=0xfff0d2
  m.footing(w,d,f,6)
  m.body(w,d,f,9,[...row([-4.6,4.6],2.2,1.3,4.4),{x:0,y:f,w:1.02,h:2.24,bare:true}],row([-7,-2.4,2.4,7],2.4,1.3,4.6),row([-7,-2.4,2.4,7],2.4,1.3,4.6),row([-3.4,3.4],2.4,1.3,4.6))
  m.entry(0,f,doors[1],true,4)
  const l:Line=[[-w/2,9],[0,13.6],[w/2,9]]
  m.gable(l,9,0,true)
  m.gable(l,9,-d,false)
  m.roof(l,-d,0,.4,slate,0xb8a8a4)
  m.at(pose(0,0,-1.9),()=>{
    m.at(pose(0,0,2.1),()=>m.body(4.4,4.4,7,17,row([0],13.2,1.1,2.2),row([0],13.2,1.1,2.2),row([0],13.2,1.1,2.2),row([0],13.2,1.1,2.2)))
    m.at(pose(0,0,-.1),()=>{
      m.block(trim,white,0,17,0,5.2,.4,5.2,.08)
      m.block(trim,white,0,17.4,0,4.2,.7,4.2,.05)
      for(const s of sides) for(const t of sides) m.block(trim,white,s*1.55,18.1,t*1.55,.62,3.4,.62,.04)
      for(let i=0;i<4;i++) m.at(pose(0,18.1,0,i*pi/2),()=>m.at(pose(0,0,1.55),()=>m.inlay(trim,()=>m.arch(white,1.4,1.05,1.9,.95,3.4,.4,8))))
      m.inlay(iron,()=>m.turn(0x8a6a3a,0,0,[[19,.72],[19.1,.62],[19.7,.42],[20.1,.3],[20.2,.02]],12))
      m.block(trim,white,0,21.5,0,4.3,.35,4.3,.06)
      m.inlay(trim,()=>m.turn(white,0,0,[[21.8,1.5],[24.4,1.4],[24.4,1.7],[24.7,1.75],[24.75,1.35]],8))
      m.inlay(slate,()=>m.turn(0xc4b3ad,0,0,[[24.7,1.4],[37.5,.06]],8))
      m.inlay(iron,()=>{ m.oval(0xffc04a,0,37.8,0,.28,.28,.28,8); m.rod(0xffc04a,[0,38,0],[0,39.6,0],.04); m.slab(0xffc04a,.3,39,0,1.1,.34,.05,.01) })
    })
  })
  return m
}
const at=(level:number,make:Make)=>{ detail=level; const g=make().geometry(); detail=0; return g }
export const near=(make:Make)=>({geometry:at(0,make),coarse:[at(1,make),at(2,make),at(3,make)]})
export const distant=(make:Make)=>({geometry:at(2,make),coarse:[at(3,make),at(3,make),at(3,make)]})
