import { Reed, abs, bronze, chalk, cloth, cos, cream, dressed, fine, gilt, glaze, hollow, leafing, lime, madder, mix, oak, ochre, page, papyrus, pi, plaster, pose, sand, sides, sin, turquoise, wood, type Hole, type P } from './parts.ts'

// Origin in the middle of the doorstep, face to +Z. Doors are a little too narrow for anyone.
const door=(x:number,y:number):Hole=>({x,y,w:.86,h:2.5,bare:true})
const lights=(xs:number[],y:number,w=.62,h=1.7):Hole[]=>xs.map(x=>({x,y,w,h}))
const group=(x:number,y:number,h=1.7)=>lights([x-.86,x,x+.86],y,.5,h)
const f=.34, clayInk=10, tauOf=pi*2.44

export const plots:Record<string,[w:number,d:number,h:number]>={
  codex:[9.4,9.6,7],pile:[9.2,9,10.4],scroll:[8.8,9.4,7.4],desk:[11,10,8],reeds:[7.2,7.4,13.6],court:[12,10.4,7.2],
}

export const houses:Record<string,()=>Reed>={
  // Two floors under an opened codex.
  codex() {
    const m=new Reed('codex'),[w,d]=plots.codex
    m.footing(w,d,f)
    m.body(w,d,f,7,[door(-2.4,f+.14),...group(1.9,1.4),...group(-2.4,4.6),...group(1.9,4.6)],[...lights([-2.6,0,2.6],1.5),...lights([-2.6,0,2.6],4.7)],[...group(-2,4.6),...group(2,4.6)])
    m.block(glaze,turquoise,0,3.86,.02,w+.05,.22,.12)
    m.block(dressed,cream,0,3.72,-d/2,w+.24,.14,d+.24)
    m.block(dressed,cream,0,6.86,-d/2,w+.4,.2,d+.4)
    for(const z of [0,-d]) m.lunette(w/2,6.9,7.1,1.7,z-(z?-.03:.03),plaster,ochre,w/2+1.2)
    for(const s of sides) m.of(plaster,()=>{ const y=7.1+1.7*page(w/2/(w/2+1.2)); m.box(ochre,s*(w/2-.15),6.9,-d/2,.3,y-6.9,d) })
    m.book(w/2+1.2,-d-.8,1.1,7.1,1.7,4,.11)
    m.of(oak,()=>m.box(wood,0,6.98,-d/2+.15,.4,.3,d+2.3))
    return m
  },
  // Four folios piled carelessly. The spines are round and gilt, the pages are the walls.
  pile() {
    const m=new Reed('pile'),covers=[0x8c3f2e,0x2f7f78,0xb98236,0x5d4a72]
    let y=f
    m.footing(9.2,9,f)
    for(const [i,[w,d,h,x,yaw]] of ([[9,8.8,3.2,0,0],[8.4,8.2,2.7,.35,.05],[8,7.4,2.6,-.4,-.07],[6.6,6.2,2,.3,.12]] as const).entries()) {
      const c=covers[i],holes=i?lights(i<3?[-2.4,-.9,.6,2.1]:[-1.5,0,1.5],y+.62,.52,h-1.25):[door(-1.6,y+.14),...lights([.6,1.7,2.8],1.5,.55,1.5)]
      m.at(pose(x,0,-4.5,yaw),()=>m.at(pose(0,0,d/2),()=>{
        m.block(dressed,c,.1,y,-d/2,w+.5,.24,d+.5,.09)
        m.body(w-.4,d,y+.2,y+h-.2,holes,lights([-2,0,2],y+.7,.5,h-1.4),holes.filter(h=>!h.bare),chalk,cream)
        m.block(dressed,c,.1,y+h-.24,-d/2,w+.5,.24,d+.5,.09)
        // The spine.
        m.of(dressed,()=>m.upright(()=>m.patch(c,8,1,(u,v)=>[-w/2-.05-.75*sin(pi*u),mix(y+.02,y+h-.02,v),mix(-d-.2,.2,u)],.4)))
        for(const k of [.22,.5,.78]) if(fine()<2) m.of(bronze,()=>m.patch(gilt,8,1,(u,v)=>[-w/2-.1-.78*sin(pi*u),y+h*k+.16*(v-.5),mix(-d-.18,.18,u)],.5))
      }))
      y+=h
    }
    // A ribbon left between the pages hangs down the front.
    m.of(cloth,()=>m.patch(madder,3,6,(u,v)=>[2.6+.7*u+.12*sin(v*7),y-.1-5.4*v,.32+.5*sin(v*3.1)*.4+.14*v]))
    m.bundle(-2.2,y,-3.4,.16,2.3,6); m.bundle(2.2,y,-3.4,.16,2.3,6); m.bundle(-2.2,y,-6,.16,2.3,6); m.bundle(2.2,y,-6,.16,2.3,6)
    m.of(cloth,()=>{ for(const s of sides) m.patch(0xf3d79c,8,4,(u,v)=>{ const a=s>0?u:1-u; return [mix(-2.7,2.7,a),y+2.3-.35*sin(pi*a)*(1-.6*abs(2*v-1))+(s<0?-.02:0),mix(-2.8,-6.6,v)] }) })
    return m
  },
  // The roof is a scroll let half open. Its loose end makes the porch.
  scroll() {
    const m=new Reed('scroll'),[w,d]=plots.scroll,r=2.5,cy=3.9+r,cz=-d+r+1.2
    m.footing(w,d,f)
    m.body(w,d,f,3.9,[door(0,f+.14),...group(-2.7,1.4,1.6),...group(2.7,1.4,1.6)],[...lights([-3,-1,1,3],1.5,.6,1.5)],[...group(-2,1.5,1.5),...group(2,1.5,1.5)])
    const n=fine()>1?8:fine()?14:26,half=w/2+.55
    // Flat over the porch, then once and a half round.
    const curve=(t:number,o:number):[number,number]=>{
      if(t<.3) { const k=t/.3; return [3.95+.35*(1-k)**2+o,mix(3.1,cz,k)] }
      const a=(t-.3)/.7*tauOf, q=r*(1-.13*(t-.3)/.7)+o*-1
      return [cy-q*cos(a),cz-q*sin(a)]
    }
    for(const inner of [0,1]) m.of(leafing,()=>m.patch(inner?cream:papyrus,n,1,(u,v)=>{
      const [y,z]=curve(u,inner?0:-.14), s=inner?mix(half,-half,v):mix(-half,half,v)
      return [s,y,z]
    }))
    for(const s of sides) {
      m.at(pose(s*(half-.35),cy,cz,s*pi/2),()=>{
        m.of(chalk,()=>{ for(const [a,b,z] of [[r*.98,r*.8,.1],[r*.66,r*.5,.22],[r*.36,r*.2,.3]]) m.patch(cream,18,1,(u,v)=>[mix(a,b,v)*cos(2*pi*u),mix(a,b,v)*sin(2*pi*u),z]) })
        m.of(hollow,()=>m.patch(0x6b4522,18,1,(u,v)=>[mix(r*.98,.01,v)*cos(2*pi*u),mix(r*.98,.01,v)*sin(2*pi*u),0]))
        m.of(bronze,()=>m.patch(gilt,10,1,(u,v)=>[mix(r*.2,.01,v)*cos(2*pi*u),mix(r*.2,.01,v)*sin(2*pi*u),.5]))
      })
      m.of(plaster,()=>m.box(ochre,s*(w/2-.3),3.8,cz,.6,1.3,2*r*.8))
      m.bundle(s*(w/2-.3),0,2.4,.24,4,8)
    }
    m.block(oak,wood,0,3.86,2.4,w+.9,.2,.24)
    m.block(dressed,cream,0,3.7,-d/2,w+.3,.2,d+.3)
    for(const s of sides) for(const z of [-3.4,-5.8]) m.at(pose(s*w/2,0,z,s*pi/2),()=>m.slit(0,1.4,.01,.01))
    return m
  },
  // A reading desk: the whole roof slopes towards the street and has a ledge for the book.
  desk() {
    const m=new Reed('desk'),[w,d]=plots.desk,k=3.5
    m.footing(w,d,f)
    m.at(pose(0,0,-2.3),()=>m.body(w,d-2.3,f,3.7,[door(0,f+.14),...group(-3.4,1.5),...group(3.4,1.5)],lights([-2.4,0,2.4],1.5),[...group(-3,1.5),...group(3,1.5)]))
    for(const x of [-5,-1.75,1.75,5]) m.bundle(x,f,-.45,.3,3.4,8)
    m.block(dressed,cream,0,3.66,-d/2,w+.3,.3,d+.3,.05)
    m.body(w,d,3.9,7.2,[...group(-3.6,4.7,1.5),...group(0,4.7,1.5),...group(3.6,4.7,1.5)],lights([-3,-1,1,3],4.8,.6,1.5),[...group(-3,4.9,2),...group(3,4.9,2)])
    m.block(glaze,turquoise,0,3.98,.02,w+.06,.24,.1)
    const top=7.2,s=w/2+.5
    for(const x of [-w/2,w/2]) m.of(plaster,()=>{ const p:P[]=[[x,top,0],[x,top,-d],[x,top+k,-d],[x,top+.02,0]]; if(x<0) m.face(ochre,p[1],p[0],p[3],p[2]); else m.face(ochre,p[0],p[1],p[2],p[3]) })
    m.of(plaster,()=>m.face(ochre,[w/2,top,-d],[-w/2,top,-d],[-w/2,top+k,-d],[w/2,top+k,-d]))
    const y=(z:number)=>top+.1-z*k/d
    m.of(leafing,()=>m.patch(papyrus,fine()?1:6,fine()?1:4,(u,v)=>{ const z=mix(1,-d-.6,v); return [mix(-s,s,u),y(z)+.18,z] }))
    m.of(oak,()=>{ m.face(wood,[s,y(1),1],[-s,y(1),1],[-s,y(-d-.6),-d-.6],[s,y(-d-.6),-d-.6]); for(const x of [-s,s]) m.face(wood,...((x>0?[[x,y(1),1],[x,y(-d-.6),-d-.6],[x,y(-d-.6)+.18,-d-.6],[x,y(1)+.18,1]]:[[x,y(-d-.6),-d-.6],[x,y(1),1],[x,y(1)+.18,1],[x,y(-d-.6)+.18,-d-.6]]) as [P,P,P,P])) })
    m.block(oak,wood,0,y(1)-.1,1.05,w+1.2,.62,.24,.06)
    // The book lies open on it, small as a cushion for a giant.
    m.at(pose(-1.6,y(-3.6)+.3,-3.6),()=>m.book(2,-1.5,1.5,0,.5,3,.09,k/d,cream))
    m.roll(3.6,-d+1.6,.8,top+1,top+k+2.6,sand,plaster,14)
    return m
  },
  // A tower tied together at its corners, with a room for the wind on top.
  reeds() {
    const m=new Reed('reeds'),[w,d]=plots.reeds,h=11
    m.footing(w,d,f)
    m.body(w,d,f,h,[door(0,f+.14),...group(0,4.4,2.1),...group(0,8,1.8)],[...lights([-1.4,1.4],1.6),...group(0,4.4,2.1),...group(0,8,1.8)],group(0,8,1.8))
    for(const s of sides) for(const z of [0,-d]) m.bundle(s*w/2,0,z,.44,h+3.4,7)
    for(const y of [3.5,7.2]) { m.block(glaze,turquoise,0,y,-d/2,w+.16,.36,d+.16); m.block(dressed,cream,0,y+.36,-d/2,w+.3,.14,d+.3) }
    m.block(dressed,cream,0,h-.1,-d/2,w+.7,.3,d+.7,.06)
    for(let i=0;i<4;i++) m.at(pose(0,h+.2,-d/2,i*pi/2),()=>{ for(const x of [-1.6,0,1.6]) m.bundle(x,0,w/2-.2,.15,3,6) })
    m.block(dressed,cream,0,h+3.2,-d/2,w+1.3,.36,d+1.3,.08)
    m.at(pose(0,0,-d/2),()=>{
      m.drum(leafing,papyrus,0,0,[[h+3.5,w*.64],[h+4.2,w*.55],[h+5.6,w*.3],[h+6.6,w*.14],[h+7.4,w*.1],[h+7.7,w*.17],[h+8.2,.02]],12)
      m.drum(bronze,gilt,0,0,[[h+8,.1],[h+8.5,.24],[h+8.9,.05],[h+10,.02]],8)
    })
    return m
  },
  // One storey behind a colonnade, a stair of shelves to the roof, an awning to read under.
  court() {
    const m=new Reed('court'),[w,d]=plots.court
    m.footing(w,d,f)
    m.body(w,d,f,4,[door(1.2,f+.14),...group(3.9,1.5,1.6),...lights([-1.1],1.5,.6,1.6)],lights([-3,-1,1,3],1.5),[...group(-3,1.5),...group(3,1.5)],plaster,sand)
    m.block(dressed,cream,0,3.86,-d/2,w+.4,.24,d+.4,.05)
    // Each step of the outer stair is a case for scrolls.
    for(let i=0;i<20;i++) { const h=f+(i+1)*.19,x=-w/2+4.6-i*.33+.1; if(fine()<2) { m.block(lime,cream,x,0,.86,.35,h,1.5,.02) } }
    if(fine()>1) m.of(lime,()=>m.box(cream,-w/2+1.6,0,.86,5,2.4,1.5))
    const parapet=(x:number,z:number,l:number,t:number)=>m.block(plaster,ochre,x,4.05,z,l,.95,t,.06)
    parapet(1.2,-.15,w-2.4,.3); parapet(0,-d+.15,w,.3); parapet(-w/2+.15,-d/2,.3,d); parapet(w/2-.15,-d/2,.3,d)
    for(let i=0;i<6;i++) if(fine()<2) m.drum(clayInk,0xd98a52,-w/2+3+i*1.7,-.15,[[5,.1],[5.1,.24],[5.4,.28],[5.62,.2],[5.7,.24],[5.7,.01]],8)
    m.at(pose(1.8,4,-6.6),()=>{ m.at(pose(0,0,2.8),()=>m.body(6,5,0,3.1,[{x:-1.6,y:.1,w:.86,h:2.2,bare:true},...lights([.4,1.4],.9,.6,1.4)],lights([-1,1],.9,.6,1.4),lights([-1,1],.9,.6,1.4))); m.block(dressed,cream,0,3,.3,6.5,.24,5.5) })
    m.roll(3.3,-7.6,.95,7,9.6,sand,plaster,14)
    for(const x of [-5.3,-1.9]) for(const z of [-1.2,-7.8]) m.of(oak,()=>m.rod(wood,[x,4,z],[x,z<-3?7:6.3,z],.07,.06,6))
    m.of(cloth,()=>{ for(const s of sides) m.patch(0xe9b65e,10,5,(u,v)=>{ const a=s>0?u:1-u; return [mix(-5.7,-1.5,a),mix(6.25,7,v)-.5*sin(pi*v)-.12*sin(pi*a)-(s<0?.02:0),mix(-.8,-8.1,v)] }) })
    return m
  },
}

