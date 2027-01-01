import { Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { ink, type Shell, type Stuff } from './shell.ts'

export type Style='timber'|'ochre'|'stone'|'pink'|'green'|'shingle'|'shutters'|'gallery'
export const styles:Style[]=['timber','ochre','stone','pink','green','shingle','shutters','gallery']
export interface House {
  x:number; y:number; z:number; yaw:number // foot of the front wall, face to +Z
  w:number; d:number; storeys:number; style:Style; fronted:boolean // gable to the street
  pitch:number; jetty:number; lean:number; seed:number; open:[left:boolean,right:boolean]; drop:number // metres of masonry below the sill
  pend:number // an arched passage to the yard: 0 none, 2 in the middle, -1 and 1 to a side
}
export interface Yield {
  put(name:string,m:Matrix4):void
  solid(m:Matrix4,x:number,y:number,z:number,w:number,h:number,d:number):void
  roof(m:Matrix4,x:number,y:number,z:number,half:number,rise:number,length:number,along:boolean):void
  perch(kind:'ridge'|'sill'|'step',p:Vector3):void
}
const walls:Record<Style,[number,Stuff][]>={
  timber:[[0xeadfc6,'plaster'],[0xe6d2b0,'plaster'],[0xdfd8cb,'plaster']], ochre:[[0xc69a5a,'plaster'],[0xb98350,'plaster']],
  stone:[[0xa39a8c,'rubble'],[0xb0a48f,'rubble']], pink:[[0xcf9484,'plaster'],[0xd8aa9a,'plaster']],
  green:[[0xa3b184,'plaster'],[0x93a58a,'plaster']], shingle:[[0x7f614b,'shingle'],[0x73604f,'shingle']],
  shutters:[[0xdcc68c,'plaster'],[0xdcd3bd,'plaster']], gallery:[[0xe3d2b3,'plaster'],[0xcfb48d,'plaster']],
}
const roofs=[0x9a4a34,0x8c4636,0xa8583e,0x7c4437,0xa04f38,0x95583f,0x874b3d,0x6f4a41]
export const storey=2.55, sole=2.7

export function raise(s:Shell,h:House,out:Yield) {
  const {w,d,style,fronted,pitch,jetty}=h, rng=s.rng
  const pick=<T,>(list:readonly T[])=>list[Math.floor(rng()*list.length)]
  const [tint,kind]=pick(walls[style]), tiles=pick(roofs), oak=rng()<.4?0x5b4232:ink.oak
  const timbered=style==='timber'||style==='green'||style==='pink'&&rng()<.5
  const site=new Matrix4().makeRotationY(h.yaw).setPosition(h.x,h.y,h.z)
  const top=sole+(h.storeys-1)*storey, bow=(rng()-.5)*.035
  const warp=(p:Vector3)=>{
    const y=Math.max(0,p.y)
    p.x+=h.lean*y+bow*y*Math.sin(p.z*.5)
    p.z+=.006*y*(1+Math.sin(h.seed))
    p.y+=y>1?.05*Math.sin(p.x*.8+h.seed)*Math.min(1,y/4):0
  }
  function put(name:string,x:number,y:number,z:number,yaw=0,size=1) {
    const p=new Vector3(x,y,z)
    warp(p)
    out.put(name,site.clone().multiply(new Matrix4().makeRotationY(yaw).scale(new Vector3(size,size,size)).setPosition(p)))
  }
  function perch(what:'ridge'|'sill'|'step',x:number,y:number,z:number) {
    const p=new Vector3(x,y,z)
    warp(p)
    out.perch(what,p.applyMatrix4(site))
  }
  const px=h.pend===2?0:h.pend*(w/2-1.15), pw=.72
  const front=(j:number)=>jetty*j, hw=w/2, side=(j:number)=>hw+(j&&jetty?.1*j:0)
  const back=-d

  s.stand(site,warp,()=>{
    const wall=(a:[number,number],b:[number,number],y0:number,y1:number,t=tint,k:Stuff=kind,g=1)=>
      s.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],t,k,undefined,g)
    function ring(j:number,y0:number,y1:number,t?:number,k?:Stuff,grow=0) {
      const a=side(j)+grow,f=front(j)+grow,b=back-grow
      if(j||!h.pend) {
        wall([-a,f],[a,f],y0,y1,t,k)
        wall([a,b],[-a,b],y0,y1,t,k,.95)
      } else for(const [l,r] of [[-a,px-pw],[px+pw,a]]) {
        wall([l,f],[r,f],y0,y1,t,k)
        wall([r,b],[l,b],y0,y1,t,k,.95)
      }
      wall([a,f],[a,b],y0,y1,t,k,.97)
      wall([-a,b],[-a,f],y0,y1,t,k,.97)
    }
    // Masonry to the waist, always. The hill shows how much of it.
    ring(0,-h.drop,.55,ink.stone,'rubble',.09)
    const a=hw+.09
    for(const [p,q] of [[[-a,.09],[a,.09]],[[a,.09],[a,back-.09]],[[a,back-.09],[-a,back-.09]],[[-a,back-.09],[-a,.09]]] as [number,number][][]) {
      const i=.09/a
      if(h.pend&&p[1]===q[1]) continue
      s.quad([p[0],.55,p[1]],[q[0],.55,q[1]],[q[0]*(1-i),.62,q[1]>0?0:back],[p[0]*(1-i),.62,p[1]>0?0:back],ink.pale,'ashlar')
    }
    if(h.pend) passage()
    const lower:[number,Stuff]=style==='shingle'?[ink.pale,'rubble']:[tint,kind]
    ring(0,.55,sole,...lower)
    for(let j=1;j<h.storeys;j++) {
      const y=sole+(j-1)*storey, z=front(j), x=side(j)
      ring(j,y,y+storey)
      if(jetty) {
        const zp=front(j-1),xp=side(j-1)
        s.quad([-x,y,zp-.1],[x,y,zp-.1],[x,y,z],[-x,y,z],oak,'timber',undefined,.55)
        s.box(0,y-.11,z-.02,2*x+.1,.27,.2,oak,'timber','flrtu')
        for(let i=0;i<Math.round(w/1.15);i++) {
          const u=(i+.5)/Math.round(w/1.15)*w-hw
          if(j===1 || i%2) put('bracket',u,y-.02,zp)
        }
        for(const k of [-1,1]) s.quad(...(k>0?[[x,y,back],[x,y,z],[xp-.05,y-.02,z],[xp-.05,y-.02,back]]:[[-x,y,z],[-x,y,back],[.05-xp,y-.02,back],[.05-xp,y-.02,z]]) as [Vec3,Vec3,Vec3,Vec3],oak,'timber',undefined,.6)
      }
    }
    facade()
    roof()
  })

  // Vaulted from street to yard. The earth itself is the floor.
  function passage() {
    const f=.09,b=back-.09,spring=1.95,n=6, low=-h.drop
    const arc=(i:number)=>[px-pw*Math.cos(Math.PI*i/n),spring+.55*Math.sin(Math.PI*i/n)]
    s.quad([px-pw,low,f],[px-pw,low,b],[px-pw,spring,b],[px-pw,spring,f],ink.stone,'rubble',undefined,.8)
    s.quad([px+pw,low,b],[px+pw,low,f],[px+pw,spring,f],[px+pw,spring,b],ink.stone,'rubble',undefined,.8)
    for(let i=0;i<n;i++) {
      const [x0,y0]=arc(i),[x1,y1]=arc(i+1)
      s.quad([x0,y0,f],[x0,y0,b],[x1,y1,b],[x1,y1,f],ink.stone,'rubble',undefined,.62)
      s.quad([x0,y0,f],[x1,y1,f],[x1,sole,f],[x0,sole,f],ink.pale,'ashlar',i/n)
      s.quad([x1,y1,b],[x0,y0,b],[x0,sole,b],[x1,sole,b],ink.pale,'ashlar',i/n)
    }
  }

  function frame(y:number,z:number,x:number,height:number,openings:[number,number][],cross:boolean) {
    s.beam(-x,y+.1,x,y+.1,z,.2,.06,oak)
    s.beam(-x,y+height-.1,x,y+height-.1,z,.18,.06,oak)
    for(const k of [-1,1]) s.beam(k*(x-.1),y+.2,k*(x-.1),y+height-.19,z,.2,.065,oak)
    const cuts=[-x+.2,...openings.flatMap(([c,r])=>[c-r-.12,c+r+.12]),x-.2]
    for(const c of cuts.slice(1,-1)) s.beam(c,y+.2,c,y+height-.19,z,.14,.055,oak)
    for(let i=0;i<cuts.length;i+=2) {
      const a=cuts[i],b=cuts[i+1]
      if(b-a<.45) continue
      if(rng()<.55) s.beam(a,y+.22,b,y+height-.22,z,.13,.05,oak)
      else s.beam(b,y+.22,a,y+height-.22,z,.13,.05,oak)
    }
    for(const [c,r] of openings) {
      s.beam(c-r-.05,y+.8,c+r+.05,y+.8,z,.12,.05,oak)
      if(cross) {
        s.beam(c-r,y+.2,c+r,y+.76,z,.12,.045,oak)
        s.beam(c-r,y+.76,c+r,y+.2,z,.12,.045,oak)
      } else for(const t of [-.33,.33]) s.beam(c+t*r*2,y+.2,c+t*r*2,y+.76,z,.11,.045,oak)
    }
  }

  function facade() {
    const turn=Math.abs(h.pend)===1?-h.pend:rng()<.5?-1:1, doorX=turn*Math.max(.9,hw-1.15), z0=front(0)
    if(h.pend!==2) {
      put(pick(['door-oak','door-oak','door-red','door-green']),doorX,.02,z0,0,1)
      out.solid(site,doorX,-.6,z0+.42,1.6,.45,.84)
      out.solid(site,doorX,-.6,z0+.62,1.75,.28,1.24)
      if(rng()<.35) put('lantern',doorX-turn*.95,2,z0)
      if(rng()<.6) perch('step',doorX-turn*.4,0,z0+.35)
    }
    if(h.pend) put('lantern',px+pw+.28,2.05,z0)
    const room=h.pend?0:2*hw-2.3, u=doorX-turn*(1.15+room/2)
    if(room>1.4) {
      const n=room>2.7?3:2
      put(style==='stone'||style==='shingle'?'window-s':'window-'+n,u,1.02,z0)
      if(style==='shutters'&&n===2) put('shutter-blue',u,1.02,z0)
      if(rng()<.35) perch('sill',u,1.02,z0+.2)
      else if(rng()<.4) put('flowers',u,1.02,z0)
    }
    const bays:[number,number][]=room>1.4?[[doorX,.68],[u,room>2.7?.8:.56]]:[[doorX,.68]]
    if(timbered&&!h.pend) frame(.55,z0,hw,sole-.55,bays.sort((a,b)=>a[0]-b[0]),false)
    for(let j=1;j<h.storeys;j++) {
      const y=sole+(j-1)*storey, z=front(j), x=side(j), openings:[number,number][]=[]
      if(style==='gallery') { gallery(y,z,x); continue }
      const oriel=style==='ochre'&&j===1&&w>4.6 || style==='timber'&&j===1&&rng()<.25&&w>5.2
      const wide=w>6.4
      for(const c of wide?[-w*.25,w*.25]:[(rng()-.5)*(w-4)*.4]) {
        if(oriel&&(!wide||c<0)) { put('oriel',c,y+.24,z); openings.push([c,1.2]); continue }
        const n=wide?2+Math.floor(rng()*1.6):w>5?3+Math.floor(rng()*2):2, name=style==='stone'?'window-s':'window-'+Math.min(4,n)
        put(name,c,y+.84,z)
        openings.push([c,(style==='stone'?1:Math.min(4,n)*.5)*.5+.08])
        if(style==='shutters'&&n===2 || n===2&&rng()<.22) put(style==='shutters'?'shutter-blue':'shutter-green',c,y+.84,z)
        const r=rng()
        if(r<.24) put('flowers',c,y+.84,z)
        else if(r<.4) perch('sill',c+(rng()-.5)*.5,y+.84,z+.2)
      }
      if(timbered && !oriel) frame(y+.12,z,x,storey-.12,openings,rng()<.6)
    }
    for(let j=0;j<h.storeys;j++) {
      const y=j?sole+(j-1)*storey+.84:1.05
      if(j||!h.pend) for(const c of w>6?[-w*.24,w*.22]:[(rng()-.5)*w*.3]) if(rng()<.6) put(rng()<.5?'window-2':'window-1',c,y,back,Math.PI)
      for(const k of [-1,1]) {
        if(!h.open[k<0?0:1]) { if(j&&rng()<.3) put('window-1',k*side(j),y,-d*(.3+.4*rng()),k*Math.PI/2); continue }
        const at=d>7.4?[-d*.24,-d*.72]:[-d*(.3+.3*rng())]
        for(const u of at) if(rng()<.85) {
          const n=rng()<.6?2:1
          put(n===2?'window-2':'window-1',k*side(j),y,u,k*Math.PI/2)
          if(n===2&&rng()<.4) put(style==='shutters'?'shutter-blue':'shutter-green',k*side(j),y,u,k*Math.PI/2)
          else if(rng()<.3) put('flowers',k*side(j),y,u,k*Math.PI/2)
        }
        if(timbered) s.at(k*side(j),0,(front(j)-d)/2,k*Math.PI/2,()=>{
          const half=(front(j)+d)/2, low=j?sole+(j-1)*storey:.55, high=j?storey:sole-.55
          s.beam(-half,low+.1,half,low+.1,0,.2,.06,oak)
          s.beam(-half,low+high-.1,half,low+high-.1,0,.18,.06,oak)
          for(const e of [-half+.1,half-.1]) s.beam(e,low,e,low+high,0,.2,.06,oak)
          for(const u of at) for(const e of [-.68,.68]) {
            const v=(front(j)-d)/2-u, c=k*v+e
            s.beam(c,low+.2,c,low+high-.19,0,.13,.05,oak)
          }
          s.beam(-half+.2,low+.2,-half+1.1,low+high-.2,0,.13,.045,oak)
          s.beam(half-1.1,low+high-.2,half-.2,low+.2,0,.13,.045,oak)
        })
      }
    }
  }

  function gallery(y:number,z:number,x:number) {
    const f=z+.95
    s.box(0,y+.02,z+.47,2*x+.1,.14,1.05,oak,'timber','flrtu')
    s.box(0,y+1.0,f,2*x,.1,.12,ink.beam,'timber')
    s.box(0,y+storey-.2,f,2*x+.1,.2,.16,oak,'timber')
    const n=Math.round(w/1.7)
    for(let i=0;i<=n;i++) {
      const u=(i/n-.5)*(2*x-.16)
      s.box(u,y+.14,f,.14,storey-.3,.14,ink.beam,'timber','fblr')
      if(i<n) for(const [a,b] of [[u,u+.5],[u+(2*x-.16)/n,u+(2*x-.16)/n-.5]]) s.rod([a,y+storey-.8,f],[b,y+storey-.2,f],.055,ink.beam,'timber',.055,4)
    }
    for(let i=0;i<Math.round(2*x/.26);i++) s.box((i+.5)*.26-x,y+.15,f,.07,.86,.05,ink.beam,'timber','fblr')
    for(const k of [-1,1]) {
      s.box(k*(x-.05),y+1,z+.47,.1,.1,.9,ink.beam,'timber')
      for(let i=0;i<3;i++) s.box(k*(x-.05),y+.15,z+.2+i*.27,.05,.86,.07,ink.beam,'timber','fblr')
      put('bracket',k*(x-.2),y+.02,z,0,1.3)
      put('window-2',k*w*.26,y+.84,z)
    }
    s.quad([-x,y+storey-.02,z],[x,y+storey-.02,z],[x,y+storey-.02,f],[-x,y+storey-.02,f],oak,'timber',undefined,.5)
    if(rng()<.8) perch('sill',(rng()-.5)*w*.7,y+1.1,f)
  }

  function roof() {
    const n=h.storeys-1, x=side(n), f=front(n)+(style==='gallery'&&n?.95:0), depth=f-back
    const half=fronted?x:depth/2, length=fronted?depth:2*x, rise=half*pitch
    const cz=(f+back)/2, L=length+.7, ends=L/2, over=.42, sag=.1+.16*rng(), y0=top
    const hip=[rng()<.22?.34:0,rng()<.3?.4:0]
    s.at(0,0,cz,fronted?0:Math.PI/2,()=>{
      const N=4, slope=rise/half
      const crest=(z:number)=>y0+rise-sag*(1-(z/ends)**2)
      const kneeX=half*.72, eaveX=half+over, dip=.1
      const kneeY=(z:number)=>y0+(half-kneeX)*slope-dip+(crest(z)-y0-rise)*.3, eaveY=y0-over*slope*.62
      const cut=(e:number)=>1-e/.72
      const c=hip.map(e=>e*rise*.75)
      for(const k of [-1,1]) {
        const flip=(p:Vec3[]):Vec3[]=>k>0?p:p.map(([a,b,e])=>[-a,b,e] as Vec3).reverse().map((_,i,q)=>q[(i+q.length-2)%q.length])
        for(let i=0;i<N;i++) {
          const z0=-ends+L*i/N, z1=z0+L/N, g=.9+.2*rng(), sd=rng()
          s.poly(flip([[eaveX,eaveY,z1],[eaveX,eaveY,z0],[kneeX,kneeY(z0),z0],[kneeX,kneeY(z1),z1]]),tiles,'tile',sd,g)
          const upper:Vec3[]=[[kneeX,kneeY(z1),z1],[kneeX,kneeY(z0),z0]]
          if(i===0&&hip[1]) upper.push([kneeX*(1-cut(hip[1])),kneeY(z0)+(crest(z0)-kneeY(z0))*cut(hip[1]),z0],[0,crest(z0+c[1]),z0+c[1]])
          else upper.push([0,crest(z0),z0])
          if(i===N-1&&hip[0]) upper.push([0,crest(z1-c[0]),z1-c[0]],[kneeX*(1-cut(hip[0])),kneeY(z1)+(crest(z1)-kneeY(z1))*cut(hip[0]),z1])
          else upper.push([0,crest(z1),z1])
          s.poly(flip(upper),tiles,'tile',sd,g)
          // Boards below, then the thick edge of the tiles.
          s.poly(flip([[eaveX,eaveY-.13,z0],[eaveX,eaveY-.13,z1],[half*.9,y0+.1*half*slope-.24,z1],[half*.9,y0+.1*half*slope-.24,z0]]),oak,'timber',sd,.55)
          s.poly(flip([[eaveX,eaveY-.13,z1],[eaveX,eaveY-.13,z0],[eaveX,eaveY,z0],[eaveX,eaveY,z1]]),tiles,'plaster',sd,.7)
        }
        for(const [e,z] of [[hip[0],ends],[hip[1],-ends]]) {
          const o=Math.sign(z), q=cut(e), tip:Vec3=[kneeX*(1-q),kneeY(z)+(crest(z)-kneeY(z))*q,z]
          const line:Vec3[]=[[eaveX,eaveY,z],[kneeX,kneeY(z),z],tip]
          const turn=(p:Vec3[])=>flip(o>0?p:[p[1],p[0],p[3],p[2]])
          for(let i=0;i<2;i++) {
            const [ax,ay]=line[i],[bx,by]=line[i+1]
            // Along the gable: the board, and its soffit back to the wall.
            s.poly(turn([[bx,by-.34,z],[ax,ay-.3,z],[ax,ay+.02,z],[bx,by+.02,z]]),oak,'timber')
            s.poly(turn([[ax,ay-.1,z],[bx,by-.1,z],[bx,by-.1,z-o*.5],[ax,ay-.1,z-o*.5]]),oak,'timber',0,.5)
          }
        }
      }
      for(const [i,z] of [ends,-ends].entries()) if(hip[i]) {
        const o=i?-1:1, q=cut(hip[i]), px=kneeX*(1-q), py=kneeY(z)+(crest(z)-kneeY(z))*q
        s.poly([[-o*px,py,z],[o*px,py,z],[0,crest(z-o*c[i]),z-o*c[i]]],tiles,'tile')
        // Deep enough to close the underside of the hip, or one looks up through it.
        s.box(0,py-.14,z-o*.24,2*px,.16,.5,oak,'timber','fbu')
      }
      const r0=-ends+c[1], r1=ends-c[0]
      for(let i=0;i<N;i++) {
        const a=r0+(r1-r0)*i/N, b=r0+(r1-r0)*(i+1)/N, ya=crest(a), yb=crest(b)
        s.quad([.17,ya-.1,b],[.17,ya-.1,a],[0,ya+.1,a],[0,yb+.1,b],ink.ridge,'tile')
        s.quad([-.17,ya-.1,a],[-.17,yb-.1,b],[0,yb+.1,b],[0,ya+.1,a],ink.ridge,'tile')
      }
      for(let u=r0+.7;u<r1-.3;u+=1.1) {
        const m=fronted?[0,u]:[u,0]
        perch('ridge',m[0],crest(u)+.09,cz+m[1]*(fronted?1:-1))
      }
      // Gables.
      for(const [i,sg] of [1,-1].entries()) {
        const z=sg*length/2, q=cut(hip[i]), e=hip[i]
        const p:Vec3[]=[[-half,y0,z],[half,y0,z],[kneeX,kneeY(z)-.05,z],...e?[[kneeX*(1-q),kneeY(z)+(crest(z)-kneeY(z))*q-.05,z],[-kneeX*(1-q),kneeY(z)+(crest(z)-kneeY(z))*q-.05,z]] as Vec3[]:[[0,crest(z)-.06,z]] as Vec3[],[-kneeX,kneeY(z)-.05,z]]
        s.poly(sg>0?p:p.map(([a,b,c])=>[-a,b,c] as Vec3),tint,kind)
        if(sg>0 && timbered) {
          s.beam(-half+.1,y0+.08,half-.1,y0+.08,z,.2,.06,oak)
          s.beam(0,y0+.1,0,y0+rise*.86,z,.15,.05,oak)
          s.beam(-.05,y0+.2,-half*.42,y0+rise*.5,z,.13,.045,oak)
          s.beam(half*.42,y0+rise*.5,.05,y0+.2,z,.13,.045,oak)
          s.beam(-half*.5,y0+rise*.42,half*.5,y0+rise*.42,z,.14,.055,oak)
        }
      }
    })
    out.roof(site,0,y0,cz,half+over,rise,L,fronted)
    if(fronted) {
      if(style==='shutters'||rng()<.12) put('round',0,y0+rise*.22,f)
      else if(!timbered||rise<3.2) put(half>2.7?'window-2':'window-1',0,y0+.55,f)
      else put('window-1',0,y0+.5,f+.03)
    }
    // Dormers stand a third of the way up the slope.
    const up=.3
    const count=fronted?(d>8&&rng()<.55?1:0):w>6?2:rng()<.85?1:0
    for(let i=0;i<count;i++) {
      const y=y0+rise*up, out_=half*(1-up)
      if(fronted) { const k=rng()<.5?-1:1; put('dormer',k*(out_+.12),y+.12,cz-d*.08+(rng()-.5)*1.5,k*Math.PI/2) }
      else {
        const u=count>1?(i-.5)*w*.5:(rng()-.5)*w*.2
        put('dormer',u,y+.12,cz+out_+.12)
        if(rng()<.4) perch('ridge',u,y+2.17,cz+out_)
      }
    }
    // Stacks of stone that no two masons agreed on.
    const stacks=1+Number(rng()<.55)+Number(w*d>58)
    for(let i=0;i<stacks;i++) {
      const t=(i+.5)/stacks-.5+(rng()-.5)*.24, off=(rng()-.5)*half*.9
      const cx=fronted?off:t*(length-1.6), z=fronted?cz+t*(length-1.6)-.5:cz+off-half*.15
      const across=.62+.3*rng(), along=.8+.55*rng(), tip=y0+rise+.7+1.25*rng(), foot=y0+Math.max(0,(1-Math.abs(fronted?cx:z-cz)/half)*rise-1.4)
      const crook=(rng()-.5)*.16
      s.within(new Matrix4().set(1,crook,0,cx-crook*foot, 0,1,0,0, 0,crook*.6,1,z-crook*.6*foot, 0,0,0,1),()=>{
        s.box(0,foot,0,along,tip-foot,across,rng()<.3?ink.brick:ink.stone,'rubble','fblr')
        s.box(0,tip-.02,0,along+.2,.16,across+.2,ink.pale,'ashlar')
        s.box(0,tip-.45,0,along+.1,.1,across+.1,ink.stone,'ashlar')
      })
      put(along>1.12?'pots-4':along>.95?'pots-3':'pots-2',cx+crook*(tip-foot),tip+.12,z+crook*.6*(tip-foot),0,along>1.12?.8:1)
      if(rng()<.12) perch('ridge',cx+crook*(tip-foot)+along/2,tip+.14,z)
    }
  }

  const n=h.storeys-1
  for(const [l,r] of h.pend?[[-hw-.09,px-pw],[px+pw,hw+.09]]:[[-hw-.09,hw+.09]]) out.solid(site,(l+r)/2,-h.drop,back/2,r-l,h.drop+sole,d+.18)
  if(n) out.solid(site,0,sole-.1,(front(n)+back)/2,2*side(n),n*storey+.1,front(n)-back)
}
