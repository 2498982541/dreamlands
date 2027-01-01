import type { BufferGeometry } from 'three'
import { Stone, pi, pose, sides, type P } from '../_kit-oukranos/stone.ts'
import { tau } from '../_kit-coast/form.ts'
import { mix } from './plan.ts'

// The dream's own stone. Ink 0 marble, 1 dressed marble, 2 roofs, 3 silver, 4 dark openings, 5 water, 6 leaf, 7 blossom, 8 gold.
export const veined=0, dressed=1, tiled=2, silver=3, hollow=4, pool=5, leaf=6, blossom=7, gold=8
export const pale=0xfff0dc, honey=0xffe2b8, rose=0xf6cdb4, roof=0xb04a30
export const {sin,cos,abs,min,max}=Math

export class Marble extends Stone {
  of(ink:number,draw:()=>void) { this.inlay(ink,draw) }
  // Balusters in a moulded frame. The run lies along X, the foot at 0.
  rail(length:number,pitch=.42,detail=7) {
    if(!detail) return this.of(dressed,()=>this.box(pale,0,0,0,length,.95,.22))
    this.of(dressed,()=>{
      this.slab(pale,0,0,0,length,.17,.46,.035)
      this.slab(pale,0,.82,0,length,.17,.5,.045)
      const n=max(1,Math.round(length/pitch))
      const outline=detail>5?[[.17,.1],[.23,.1],[.27,.062],[.38,.115],[.5,.098],[.69,.052],[.74,.092],[.82,.092]]:[[.17,.09],[.38,.11],[.69,.05],[.82,.09]]
      for(let i=0;i<n;i++) this.turn(pale,(i+.5)*length/n-length/2,0,outline,detail)
    })
  }
  // The same rail down a stair, sheared to the slope.
  sloping(length:number,drop:number,pitch=.42,detail=7) {
    const at=(z:number)=>-drop*z/length
    this.of(dressed,()=>{
      for(const [y,h,w] of [[-.1,.27,.46],[.82,.17,.5]]) {
        const l=-w/2,r=w/2
        this.face(pale,[l,y+h,0],[r,y+h,0],[r,at(length)+y+h,-length],[l,at(length)+y+h,-length])
        for(const s of sides) {
          const x=s*r, a:P=[x,y,0],b:P=[x,at(length)+y,-length],c:P=[x,at(length)+y+h,-length],d:P=[x,y+h,0]
          if(s>0) this.face(pale,a,b,c,d)
          else this.face(pale,b,a,d,c)
        }
        this.face(honey,[l,at(length)+y,-length],[r,at(length)+y,-length],[r,y,0],[l,y,0])
      }
      const n=Math.round(length/pitch)
      for(let i=0;i<n;i++) {
        const z=-(i+.5)*length/n,y=at(-z)
        if(!detail) break
        this.at(pose(0,y,z),()=>this.turn(pale,0,0,detail<6?[[.12,.09],[.38,.11],[.69,.05],[.86,.09]]:[[.12,.1],[.23,.1],[.27,.062],[.38,.115],[.5,.098],[.69,.052],[.74,.092],[.86,.092]],detail))
      }
    })
  }
  pedestal(h:number,w=1.1) {
    this.of(dressed,()=>{
      this.slab(pale,0,0,0,w*1.22,.28,w*1.22,.06)
      this.slab(pale,0,.28,0,w*1.08,.12,w*1.08,.04)
      this.slab(pale,0,h-.24,0,w*1.12,.1,w*1.12,.03)
      this.slab(pale,0,h-.14,0,w*1.24,.14,w*1.24,.05)
    })
    this.of(veined,()=>this.slab(pale,0,.4,0,w,h-.64,w,.05))
  }
  order(r:number,h:number,n=16) { this.of(dressed,()=>this.column(pale,r,h,n)) }
  entablature(w:number,y:number,d:number,h=1.2) {
    this.of(dressed,()=>{
      this.slab(pale,0,y,0,w,h*.42,d,.04)
      this.slab(honey,0,y+h*.42,0,w-.12,h*.34,d-.12,.03)
      this.slab(pale,0,y+h*.76,0,w+.5,h*.12,d+.5,.04)
      this.slab(pale,0,y+h*.88,0,w+.8,h*.12,d+.8,.04)
    })
  }
  pediment(w:number,y:number,z:number,h:number,d:number) {
    const a=w/2+.4
    this.of(dressed,()=>{
      this.face(honey,[-a+.4,y,z-.35],[a-.4,y,z-.35],[0,y+h-.2,z-.35],[0,y+h-.2,z-.35])
      for(const s of sides) {
        const p:P=[s*a,y,z],q:P=[0,y+h,z],b=.42
        const f=(u:P,v:P,m:P,n:P)=>s<0?this.face(pale,u,v,m,n):this.face(pale,v,u,n,m)
        f(p,q,[0,y+h+b,z],[s*a,y+b,z])
        f([s*a,y,z-.4],[0,y+h,z-.4],q,p)
      }
    })
    this.of(tiled,()=>{
      this.face(roof,[-a,y+.42,z],[-0,y+h+.42,z],[0,y+h+.42,z-d],[-a,y+.42,z-d])
      this.face(roof,[0,y+h+.42,z],[a,y+.42,z],[a,y+.42,z-d],[0,y+h+.42,z-d])
    })
  }
}

// A temple front on a stepped base, six columns wide.
export function temple(detail=16) {
  const m=new Marble('temple'),w=17,d=27,h=9
  m.of(veined,()=>{ m.slab(pale,0,-6,-d/2,w+5,6.35,d+5,.08); m.slab(pale,0,.35,-d/2,w+3.6,.35,d+3.6,.06); m.slab(pale,0,.7,-d/2,w+2.2,.35,d+2.2,.06) })
  const place=(x:number,z:number)=>m.at(pose(x,1.05,z),()=>m.order(.62,h,detail))
  for(let i=0;i<6;i++) for(const z of [0,-d]) place((i/5-.5)*w,z)
  for(let j=1;j<9;j++) for(const s of sides) place(s*w/2,-d*j/9)
  m.of(veined,()=>{ m.slab(honey,0,1.05,-d/2,w-5,h,d-7,.05) })
  m.of(hollow,()=>m.face(0x3a2a24,[-1.5,1.05,-3.44],[1.5,1.05,-3.44],[1.4,7,-3.44],[-1.4,7,-3.44]))
  m.at(pose(0,0,-d/2),()=>m.entablature(w+1.4,1.05+h,d+1.4,1.9))
  m.pediment(w+1.8,1.05+h+1.9,1.1,3.7,d+2.2)
  m.at(pose(0,0,-d,pi),()=>m.of(dressed,()=>m.face(honey,[-w/2-.9,12,1.05],[w/2+.9,12,1.05],[0,15.5,1.05],[0,15.5,1.05])))
  return m
}
// The round one under its dome.
export function tholos(fine=1) {
  const m=new Marble('tholos'),r=6.2
  m.of(veined,()=>m.turn(pale,0,0,[[-9,r+2.2],[-.1,r+2],[.0,r+1.9],[0,r+1.2],[.35,r+1.2],[.35,r+.7],[.7,r+.7],[.7,0]],Math.round(32*fine)))
  for(let i=0;i<12;i++) m.at(pose(r*sin(i*tau/12),.7,r*cos(i*tau/12)),()=>m.order(.46,6.6,Math.round(12*fine)))
  m.of(veined,()=>m.turn(honey,0,0,[[.7,r-2.1],[7.3,r-2.1]],Math.round(20*fine)))
  m.of(dressed,()=>m.turn(pale,0,0,[[7.3,r-1],[7.3,r+.6],[7.9,r+.6],[7.9,r+.5],[8.4,r+.5],[8.4,r+1],[8.7,r+1.05],[8.8,r-.1],[9.7,r-.1],[9.7,r-.35]],Math.round(32*fine)))
  m.of(gold,()=>m.turn(0xffd998,0,0,[...Array.from({length:9},(_,i)=>[9.7+4.8*sin(i/9*pi/2),(r-.35)*cos(i/9*pi/2)]),[14.4,.7],[15.4,.55],[15.5,.75],[16.2,.12],[17.4,.02]],Math.round(28*fine)))
  return m
}
// Streets of arcades and palaces, three storeys of round arches.
export function palace(w:number,storeys:number,kind:number,far=0) {
  const m=new Marble('palace '+kind),d=13,bay=3.6,n=Math.round(w/bay)
  m.of(veined,()=>m.slab(pale,0,-16,-d/2,w+1,16.2,d+1,.1))
  for(let j=0;j<storeys;j++) {
    const y=.2+j*5.2
    m.at(pose(0,y,-d/2),()=>m.of(veined,()=>{ m.slab(kind%2?honey:pale,0,0,0,w,4.7,d,.05) }))
    for(const [back,turn] of [[0,0],[-d,pi]]) m.at(pose(0,y,back,turn),()=>{
      for(let i=0;i<n;i++) m.at(pose((i+.5-n/2)*bay,0,0),()=>{
        const r=j?.72:1.15,spring=j?2.5:2.6
        m.of(hollow,()=>m.pane(j?0xffffff:0x51382c,r,spring,r,.05))
        if(far<2) m.of(dressed,()=>m.mould(pale,r,spring,r,.24,.22,far?4:9))
      })
      if(far<1||far<2&&!back) for(let i=0;i<=n;i++) m.of(dressed,()=>far?m.box(pale,(i-n/2)*bay,0,.12,.5,4.4,.34):m.slab(pale,(i-n/2)*bay,0,.12,.5,4.4,.34,.04))
    })
    m.at(pose(0,y+4.55,-d/2),()=>m.of(dressed,()=>{ if(far>2) return void m.box(pale,0,0,0,w+1.1,.6,d+1.1); m.slab(pale,0,0,0,w+.7,.3,d+.7,.05); m.slab(pale,0,.3,0,w+1.1,.3,d+1.1,.06) }))
  }
  const y=.2+storeys*5.2
  if(kind%3===0) m.at(pose(0,y,.1),()=>m.rail(w,.6,far?0:5))
  else m.of(tiled,()=>{
    const a=w/2+.7,b=d/2+.7,z=-d/2,t=y+2.7,q:P[]=[[-a,y,z+b],[a,y,z+b],[a,y,z-b],[-a,y,z-b]],k=a-b
    m.face(roof,q[0],q[1],[k,t,z],[-k,t,z]); m.face(roof,q[2],q[3],[-k,t,z],[k,t,z])
    m.face(roof,q[1],q[2],[k,t,z],[k,t,z]); m.face(roof,q[3],q[0],[-k,t,z],[-k,t,z])
  })
  return m
}
export function campanile(kind:number) {
  const m=new Marble('campanile '+kind),w=5.4-kind*.7,h=24+kind*8
  m.of(veined,()=>{ m.slab(pale,0,-20,0,w+1.4,20.6,w+1.4,.1); m.slab(pale,0,.6,0,w,h,w,.12) })
  for(let k=1;k<4;k++) m.of(dressed,()=>m.slab(honey,0,.6+h*k/4,0,w+.4,.45,w+.4,.06))
  for(let i=0;i<4;i++) m.at(pose(0,h+.6,0,i*pi/2),()=>{
    m.at(pose(0,0,w/2-.3),()=>m.of(dressed,()=>m.arch(pale,w/2,w*.26,3,w*.26,5.4,.6,10)))
    for(let k=1;k<4;k++) m.of(hollow,()=>m.at(pose(0,-h+h*k/4-3.6,w/2+.03),()=>m.pane(0x51382c,.4,1.6,.4)))
  })
  m.of(dressed,()=>{ m.slab(pale,0,h+6,0,w+.8,.5,w+.8,.08) })
  m.of(kind%2?gold:tiled,()=>m.turn(kind%2?0xffd998:roof,0,0,kind%2?[...Array.from({length:7},(_,i)=>[h+6.5+w*.6*sin(i/7*pi/2),w*.52*cos(i/7*pi/2)]),[h+6.7+w*.6,.2],[h+9+w*.6,.02]]:[[h+6.5,w*.78],[h+6.5+w*1.5,.1],[h+8+w*1.5,.02]],kind%2?20:4))
  return m
}
// An arched bridge. The deck runs along X at height 0, its piers go down for ever.
export function bridge(length:number,n:number,high:number,wide=9,far=1) {
  const m=new Marble('bridge '+length),bay=length/n,pier=bay*.17,r=(bay-pier)/2
  for(let i=0;i<n;i++) m.at(pose((i+.5-n/2)*bay,0,0),()=>{
    m.of(veined,()=>m.at(pose(0,-high,0),()=>m.arch(pale,bay/2,r,high-r-2.6,r,high-.6,wide,18)))
    for(const s of sides) m.at(pose(0,-high,0,s>0?0:pi),()=>m.of(dressed,()=>m.patch(honey,18,1,(u,v)=>{
      const a=pi*u,k=r+v*.8; return [-k*cos(a),high-r-2.6+k*sin(a),wide/2+.06]
    })))
  })
  for(let i=0;i<=n;i++) for(const s of sides) m.at(pose((i-n/2)*bay,0,s*(wide/2)),()=>{
    m.of(veined,()=>{ m.slab(pale,0,-high,0,pier*.8,high-.6,1.5,.1); m.slab(pale,0,-high,0,pier*1.25,5,2.6,.15) })
    m.of(dressed,()=>{ m.slab(pale,0,-.6,0,pier*.95,1.7,1.7,.08); m.slab(pale,0,1.1,0,pier*1.1,.25,1.95,.06) })
  })
  m.of(dressed,()=>{ m.slab(pale,0,-.6,0,length,.55,wide+.7,.08) })
  for(const s of sides) for(let i=0;i<n;i++) m.at(pose((i+.5-n/2)*bay,-.05,s*(wide/2)),()=>m.rail(bay-pier*.95,.75,far?0:5))
  return m
}
// Open arcade that holds a terrace up. Bays along X, the top edge at 0, face to +Z.
export function arcade(n:number,h:number) {
  const m=new Marble('retaining arcade '+n),bay=4.6
  for(let i=0;i<n;i++) m.at(pose((i+.5-n/2)*bay,-h,0),()=>{
    m.of(veined,()=>m.arch(pale,bay/2,1.55,h-3.3,1.55,h-.7,1.5,12))
    m.of(dressed,()=>m.at(pose(0,0,.75),()=>m.mould(honey,1.55,h-3.3,1.55,.3,.14,12)))
    m.of(hollow,()=>m.pane(0x51382c,1.6,h-3.3,1.6,-.9))
  })
  for(let i=0;i<=n;i++) m.of(dressed,()=>m.slab(pale,(i-n/2)*bay,-h,.75,.75,h-.7,.6,.06))
  m.of(dressed,()=>{ m.slab(pale,0,-.7,0,n*bay+.8,.4,2.4,.06); m.slab(pale,0,-.3,0,n*bay+1,.3,2.8,.07) })
  return m
}
export function fountain(detail=40) {
  const m=new Marble('silver basin')
  m.of(dressed,()=>m.turn(pale,0,0,[[-.6,4.7],[.06,4.7],[.14,4.6],[.14,4.05],[.24,3.95],[.72,4.02],[.8,4.12],[.92,4.12],[.98,4.02],[.98,3.72],[.92,3.64],[.2,3.5]],detail))
  m.of(silver,()=>{
    m.turn(0xf2f3f5,0,0,[[.2,.95],[.5,.8],[.8,.42],[1.5,.33],[1.9,.5],[2.05,.6],[2.12,1.1],[2.36,1.85],[2.58,2.3],[2.7,2.34],[2.74,2.22],[2.6,2.05],[2.5,.4],[2.9,.24],[3.3,.18],[3.5,.3],[3.62,.62],[3.82,.8],[3.88,.78],[3.8,.6],[3.78,.12],[4.1,.08],[4.2,.0]],detail)
  })
  m.of(pool,()=>{ m.turn(0xffffff,0,0,[[.78,3.66],[.78,.36]],detail); m.turn(0xffffff,0,0,[[2.62,2.14],[2.62,.28]],24) })
  return m
}
export function urn(leaves=230) {
  const m=new Marble('urn')
  m.pedestal(1.05,.8)
  m.of(dressed,()=>m.turn(pale,0,0,[[1.05,.32],[1.13,.32],[1.2,.15],[1.34,.13],[1.44,.3],[1.66,.56],[1.92,.62],[1.98,.7],[2.06,.7],[2.06,.56],[1.95,.5],[1.95,0]],20))
  const r=m.rand
  const big=Math.sqrt(230/leaves)
  for(let i=0;i<leaves;i++) {
    const a=r()*tau,q=.74*Math.sqrt(r()),y=1.96+.46*(1-q*q)*(.35+.65*r())+.12*r()-(q>.55?.28*r():0),x=q*sin(a),z=q*cos(a),flower=i%3===0,k=(flower?.085:.15)*big
    m.of(flower?blossom:leaf,()=>m.at(pose(x,y,z,a+r()),()=>{
      const c=flower?[0xfff3e4,0xf6a0a0,0xe76f86,0xffe0b0][i%4]:[0x5f7a35,0x7a9140,0x4d6a34][i%3]
      if(flower) for(let j=0;j<5;j++) m.at(pose(0,0,0,j*tau/5),()=>m.face(c,[-.02,0,0],[.02,0,0],[k*.55,k*.35,k],[-k*.55,k*.35,k]))
      else m.face(c,[0,-k*.4,0],[k*.5,k*.1,k*.4],[0,k*.6,k],[-k*.5,k*.1,k*.4])
    }))
  }
  return m
}
// Six lengths of climbing rose for parapets and retaining walls.
export function garland() {
  const m=new Marble('garland'),r=m.rand
  for(let i=0;i<230;i++) {
    const x=(r()-.5)*3.4,k=Math.abs(sin(x*2.1+1))*.7+.3,y=.12-r()*r()*2.1*k,z=.1+.16*r(),flower=r()<.32,s=flower?.085:.12+.05*r()
    m.of(flower?blossom:leaf,()=>m.at(pose(x,y,z,(r()-.5)*1.9),()=>{
      const c=flower?[0xfff0e6,0xf3b0a8,0xe88494][i%3]:[0x55703a,0x6d863f,0x445f33,0x8a9948][i%4],t=(r()-.3)*s
      if(flower) for(let j=0;j<5;j++) {
        const a=j*tau/5,b=a+1.05
        m.face(c,[0,0,.0],[s*cos(a),s*sin(a),.03],[s*.9*cos((a+b)/2)*1.15,s*.9*sin((a+b)/2)*1.15,.045],[s*cos(b),s*sin(b),.03])
      } else m.face(c,[-s*.5,0,0],[s*.1,-s*.7,.04],[s*.5,t,.02],[0,s*.6,.05])
    }))
  }
  return m
}
export function ivory(g:BufferGeometry,scale:number) { return g.scale(scale,scale,scale) }
export const arc=(t:number,a:number,b:number)=>mix(a,b,t)
