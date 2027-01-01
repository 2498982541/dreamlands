import type { Vec3 } from '../../core/frames.ts'
import { bays, facing } from './castle.ts'
import { random } from '../../core/random.ts'
import { averted, dais, eye, hall, inner, nave, outer, porch, round as polished, seats } from './plan.ts'
import { abs, cos, floor, hypot, max, min, mix, PI, portal, round, sin, smooth, Stone, tau, type Frame } from './stone.ts'

// Marks for the painter of the halls.
export const wallInk=0, trimInk=1, floorInk=2, ringInk=3, paneInk=4

const count=24
export const doorway={south:{width:20,height:46},north:{width:24,height:58}}
// The wall seen from within: x runs to the visitor's right.
const within=(angle:number,r=inner):Frame=>(x,y,o)=>{
  const a=angle-x/inner
  return [sin(a)*(r-o),y,cos(a)*(r-o)]
}

// The room that is nearly all outdoors.
export function chamber() {
  const s=new Stone(), half=PI*inner/count, base=hall
  for(let i=0;i<count;i++) {
    const angle=tau*i/count, door=i===0 ? doorway.south : i===count/2 ? doorway.north : undefined
    const lower:Frame=(x,y,o)=>within(angle)(x,base+y,o)
    if(door) {
      // The way through is as deep as the wall.
      for(let o=0;o<3;o++) {
        const g=(2-o)*1.3
        s.tone=1-.1*o
        portal(s,lower,o ? door.width/2+g+1.3 : half,o ? door.height+g+1.5 : 70,{width:door.width+2*g,height:door.height+g},-o*1.4,1.5)
      }
      s.tone=.7
      const flat:Frame=(x,y,o)=>[-sin(angle+PI/2)*x,base+y,cos(angle)*(inner-4-o)]
      portal(s,(x,y,o)=>flat(x,y,-o*-1),door.width/2+.1,door.height+1,door,0,i ? outer-inner+5 : nave.from-inner+4.2)
    } else for(let o=0;o<4;o++) {
      const g=(3-o)*1.15, w=11, h=50
      s.tone=1-.12*o
      if(o<3) portal(s,lower,o ? w/2+g+1.2 : half,o ? h+g+3 : 70,{width:w+2*g,height:h+g,sill:o ? 2.4 : 2},-o*1.7,1.8)
      else {
        s.tone=.16
        s.face(lower(-w,1,-3.4),lower(w,1,-3.4),lower(w,h+6,-3.4),lower(-w,h+6,-3.4))
      }
    }
    s.tone=1
    const ledge=(y:number,out:number,h:number)=>{
      const p=[[y-h,0],[y-h*.5,out*.5],[y-h*.25,out*.55],[y,out],[y+h*.4,out],[y+h*.42,-.6]]
      for(let k=1;k<p.length;k++) for(const [a,b] of [[-half,0],[0,half]])
        s.face(lower(a,p[k-1][0],p[k-1][1]),lower(b,p[k-1][0],p[k-1][1]),lower(b,p[k][0],p[k][1]),lower(a,p[k][0],p[k][1]),a,k)
    }
    ledge(72,2.6,5)
    // A gallery nobody looks down from.
    for(const c of [-half/2,half/2]) {
      const at:Frame=(x,y,o)=>lower(c+x,74+y,o)
      portal(s,at,half/2,44,{width:6.6,height:33,sill:4},0,1.4)
      s.tone=.8
      portal(s,at,half/2,43,{width:4.8,height:30,sill:4},-1.4,3)
      s.tone=.1
      s.face(at(-half/2,0,-4.4),at(half/2,0,-4.4),at(half/2,42,-4.4),at(-half/2,42,-4.4))
      s.tone=1
    }
    ledge(120,2.2,4)
    const lit=abs(((angle-eye.angle+PI)%tau+tau)%tau-PI)<.01
    const y=122, top=338-base
    if(lit) for(let o=0;o<4;o++) {
      const g=(3-o)*1.5
      s.tone=1-.05*o
      portal(s,(x,k,q)=>lower(x,y+k,q),o ? eye.width/2+g+1.5 : half,o ? eye.y+eye.height-base-y+g+2 : top-y,
        {width:eye.width*.84+2*g,height:eye.height+g,sill:eye.y-base-y},-o*1.6,1.6)
    } else for(let o=0;o<2;o++) portal(s,(x,k,q)=>lower(x,y+k,q),half-(o ? .8 : 0),top-y-(o ? 4 : 0),{width:9-2*o,height:176-3*o,sill:10},-o*2,2)
    if(!lit) {
      s.tone=.12
      s.face(lower(-6,y+8,-4),lower(6,y+8,-4),lower(6,top-20,-4),lower(-6,top-20,-4))
    }
    s.tone=1
    ledge(top,3,6)
    // Clustered shafts that never seem to end, and the ribs they turn into.
    const a=angle+PI/count
    for(const [d,off,r] of [[0,0,2.3],[-2.5,.7,1.2],[2.5,.7,1.2]] as const) {
      const x=sin(a)*(inner-.4+off)+cos(a)*d, z=cos(a)*(inner-.4+off)-sin(a)*d
      const foot=off ? [] : [[base,3.6],[base+1.2,3.6],[base+1.6,3],[base+2.6,3.1],[base+3.4,2.4]] as [number,number][]
      s.turned(x,z,off ? 5 : 9,[...foot,[base+3.4,r],[base+118,r*.96],[base+118.4,r*1.35],[base+121,r*1.35],[base+121.4,r*.92],[338,r*.86],[339,r*1.7],[343,r*1.7]],{from:a+PI/2,to:a+PI*1.5})
    }
    const rows=16, spring=(v:number)=>[inner*cos(v*PI/2)**.8,338+104*sin(v*PI/2)] as const
    for(let k=0;k<rows;k++) {
      const [r0,y0]=spring(k/rows), [r1,y1]=spring((k+1)/rows), at=(r:number,h:number,d:number):Vec3=>[sin(a)*r+cos(a)*d,h,cos(a)*r-sin(a)*d]
      const w=1.5*(1-k/rows)+.3, x=w*.8*(1-(k+1)/rows)+.3
      s.tone=1-.6*k/rows
      s.face(at(r0-3,y0-2,w),at(r0-3,y0-2,-w),at(r1-3,y1-2,-x),at(r1-3,y1-2,x))
      s.face(at(r0,y0,w),at(r0-3,y0-2,w),at(r1-3,y1-2,x),at(r1,y1,x))
      s.face(at(r0-3,y0-2,-w),at(r0,y0,-w),at(r1,y1,-x),at(r1-3,y1-2,-x))
    }
    s.tone=1
  }
  s.sheet(72,14,(u,v)=>{
    const a=u*tau, r=inner*cos(v*PI/2)**.8
    return [sin(a)*r,338+104*sin(v*PI/2),cos(a)*r]
  },true,(_,v)=>.5*(1-.8*v))
  return s
}

export const columns=Array.from({length:14},(_,i)=>[(i%2 ? 1 : -1)*15,nave.from+14+(i>>1)*20.6] as const)
// The dark hall and the end over the stairs.
export function dark() {
  const s=new Stone(), {half,from,top}=nave, y=hall, to=porch
  for(const side of ['e','w'] as const) {
    const wall:Frame=side==='e' ? (x,k,o)=>[-half+o,k,-x] : (x,k,o)=>[half-o,k,x]
    const [a,b]=side==='e' ? [-to,-from] : [from,to]
    bays(s,wall,a,b,2,top-24,10,{width:.44,height:.62,sill:.3,deep:1.5,rib:2,dark:.14})
    const p=[[top-27,0],[top-24,1.4],[top-23,1.4],[top-22,2.4],[top-20,2.4]]
    for(let i=1;i<p.length;i++) s.face(wall(a,p[i-1][0],p[i-1][1]),wall(b,p[i-1][0],p[i-1][1]),wall(b,p[i][0],p[i][1]),wall(a,p[i][0],p[i][1]),a,i)
  }
  // A pointed vault, with a rib over every pair of columns.
  const vault=(u:number,d=0):[number,number]=>{
    const t=(u-.5)*2, x=t*half
    return [x*(1-d/half),top-20+25*(1-abs(t)**1.7)-d]
  }
  s.sheet(22,20,(u,v)=>{ const [x,h]=vault(u); return [x,h,mix(from,to,v)] },false,()=>.36)
  for(let i=0;i<11;i++) {
    const z=from+3.7+i*20.6
    for(let j=0;j<18;j++) {
      const p=vault(j/18,2.2), q=vault((j+1)/18,2.2), P=vault(j/18), Q=vault((j+1)/18)
      s.face([p[0],p[1],z-1.1],[q[0],q[1],z-1.1],[q[0],q[1],z+1.1],[p[0],p[1],z+1.1])
      s.face([P[0],P[1],z+1.1],[p[0],p[1],z+1.1],[q[0],q[1],z+1.1],[Q[0],Q[1],z+1.1])
      s.face([p[0],p[1],z-1.1],[P[0],P[1],z-1.1],[Q[0],Q[1],z-1.1],[q[0],q[1],z-1.1])
    }
  }
  for(const [x,z] of columns) column(s,x,z,y)
  // North end: the door of the lit room. South end: the inside of the portal.
  const north:Frame=(x,k,o)=>[x,y+k,from+o]
  const {width,height}=doorway.south
  for(let o=0;o<4;o++) {
    const g=(3-o)*1.6
    portal(s,north,o ? width/2+g+1.6 : half,o ? height+g+2 : top+16-y,{width:width+2*g,height:height+g},2.4-o*1.4,1.5)
  }
  const south:Frame=(x,k,o)=>[-x,2+k,to-o]
  portal(s,south,half,top+14,{width:22,height:46},0,.4)
  return s
}
function column(s:Stone,x:number,z:number,y:number) {
  const r=3.1
  s.block(x-r*1.6,y,z-r*1.6,x+r*1.6,y+1.7,z+r*1.6,.16,'b')
  s.turned(x,z,20,[[y+1.7,r*1.5],[y+2.3,r*1.52],[y+2.8,r*1.4],[y+3.1,r*1.12],[y+3.7,r*1.26],[y+4.3,r*1.22],[y+4.6,r]])
  s.sheet(40,5,(u,v)=>{
    const a=u*tau, q=r*(1-.1*v)*(1-.09*(1-abs(sin(a*5))**.7))
    return [x+sin(a)*q,y+4.6+42*v,z+cos(a)*q]
  },false,u=>mix(.45,1,abs(sin(u*tau*5))),u=>.9*abs(sin(u*tau*5))-.4)
  const c=y+46.6
  s.turned(x,z,20,[[c,r*.92],[c+.4,r*1.1],[c+1,r*1.1],[c+1.4,r*.96],[c+4.4,r*1.5],[c+5,r*1.56],[c+5.2,r*1.4]])
  s.block(x-r*1.6,c+5.2,z-r*1.6,x+r*1.6,c+7.4,z+r*1.6,.2)
  s.turned(x,z,12,[[c+7.4,r*.9],[c+30,r*.7]])
}

// Three steps down into the round, and everything of the floor that is dull.
export function platform() {
  const s=new Stone(), n=96, inside=outer-3
  s.ink=floorInk
  s.turned(0,0,n,[[hall,dais+.72],[hall,inner+5]].map(([y,r])=>[y,r] as [number,number]).reverse())
  const g=s
  for(const [k,a] of [[2,.72],[1,.36],[0,0]] as const) {
    const top=polished+.18*(k+1), r=dais+a
    g.ink=wallInk
    g.tone=.5
    g.turned(0,0,n,[[top-.18,r],[top-.03,r]],{inward:true})
    g.tone=1
    g.bend=.8
    g.turned(0,0,n,[[top-.03,r],[top,r+.03]],{inward:true})
    g.bend=0
    g.ink=floorInk
    if(k<2) g.turned(0,0,n,[[top,r+.03],[top,r+.36]],{inward:true})
  }
  // Paving through the thickness of the wall.
  for(const [w,a,b] of [[doorway.south.width/2,inner-2,nave.from],[doorway.north.width/2,-inside-1,-inner+2]] as const)
    s.face([-w,hall-.004,b],[w,hall-.004,b],[w,hall-.004,a],[-w,hall-.004,a])
  return s
}
// The polish itself: one round, one long lane.
export function polish() {
  const s=new Stone()
  s.ink=floorInk
  s.face([-nave.half,hall,nave.to],[nave.half,hall,nave.to],[nave.half,hall,nave.from],[-nave.half,hall,nave.from])
  const n=72
  for(const [r0,r1,ink] of [[0,8,floorInk],[8,9.4,ringInk],[9.4,22,floorInk],[22,23,ringInk],[23,38,floorInk],[38,40.4,ringInk],[40.4,dais,floorInk]] as const) {
    s.ink=ink
    s.turned(0,0,n,[[polished,r1],[polished,r0]])
  }
  return s
}

// A seat for something twelve times a man's height. No two carvers agreed on the crown.
export function throne(kind:number) {
  const s=new Stone()
  const steps=[[7.4,6.8,1.1],[6.4,5.8,2.2],[5.5,5,3.2]] as const
  let y=0
  for(const [w,d,h] of steps) { s.block(-w,y,-d,w,h,d-.4*y,.14,'b'); y=h }
  // Seat, with a worn hollow.
  s.block(-4.1,y,-3.6,4.1,y+3.4,3.4,.18,'bt')
  s.sheet(12,8,(u,v)=>{
    const x=mix(-4,4,u), z=mix(3.3,-3.6,v)
    return [x,y+3.4-.38*exp2(x/2.6)*exp2((z-.4)/2.4)+.0001*z,z]
  },false,u=>.8+.2*abs(2*u-1))
  // Arms on carved beasts that have lost their heads to the graver.
  for(const m of [-1,1]) {
    const x=m*4.7
    s.block(x-.9,y,-3.4,x+.9,y+6.2,1.8,.16,'b')
    s.sheet(16,10,(u,v)=>{
      const a=u*tau, t=v*PI, r=sin(t)
      return [x+cos(a)*1.15*r,y+6.6+1.0*sin(a)*r,-.6-3.5*cos(t)+.2]
    },true)
    for(const p of [2.6]) {
      s.turned(x,p,12,[[y,1.5],[y+.5,1.5],[y+.8,1.1],[y+2.6,.86],[y+4.6,.95],[y+5.2,1.35],[y+5.8,1.35],[y+6.1,1.1],[y+6.6,1.55],[y+7.3,1.35],[y+7.8,.6],[y+7.95,.02]])
    }
  }
  // The back is the arch once more, hollowed, with a fan cut into it.
  const h=[17,20.5,18.4][kind], w=[8.8,7.8,9.6][kind]
  const back:Frame=(x,k,o)=>[x,y+3+k,-3.1+o]
  portal(s,back,w/2+.7,h,{width:w-1.6,height:h-2.4,sill:.9},0,.7)
  s.tone=.8
  portal(s,back,w/2,h-1,{width:w-2.8,height:h-3.8,sill:1.2},-.7,.5)
  s.tone=1
  s.sheet(44,10,(u,v)=>{
    const x=mix(-w/2+.3,w/2-.3,u), k=mix(1,h-1.2,v), a=Math.atan2(x,k-h*.36)
    return back(x,k,-1.25+.18*abs(sin(a*11))*smooth(.6,2.2,hypot(x,k-h*.36))+.3*exp2(hypot(x,k-h*.36)/1.1))
  },false,(u,v)=>{
    const x=mix(-w/2,w/2,u), k=mix(1,h-1.2,v)
    return mix(.4,1,abs(sin(Math.atan2(x,k-h*.36)*11)))
  })
  // Behind it, where nobody was meant to stand, the carver has cut what he would not
  // put before them: coils that close on an eye without a lid.
  const rear:Frame=(x,k,o)=>[-x,y+3+k,-5.1-o]
  portal(s,rear,w/2+.7,h,{width:w-.5,height:h-1.6,sill:.8},0,.5)
  const heart=h*.56
  const coils=(x:number,k:number)=>{
    const X=x*1.1, K=(k-heart)*.72, r=hypot(X,K), a=Math.atan2(X,K)
    const turned=abs(sin(a*(2.5+.5*kind)+2.6*Math.log(r+.25)+.35*sin(3*a+r)))
    const arms=(1-(1-turned)**2.2)*smooth(.75,1.5,r), scales=.10*abs(sin(r*7.5+2*sin(a*5)))*arms
    const ball=r<1 ? .62*Math.sqrt(1-r*r) : 0, rim=exp2((r-1.12)/.14)
    return {out:.46*arms*(1-.35*smooth(3,7,r))+scales+ball+.34*rim,lit:r<1 ? .9 : .30+.7*arms}
  }
  s.sheet(56,64,(u,v)=>{
    const x=mix(-w/2+.15,w/2-.15,u), k=mix(.6,h-.9,v)
    return rear(x,k,-.62+coils(x,k).out)
  },false,(u,v)=>coils(mix(-w/2,w/2,u),mix(.6,h-.9,v)).lit,(u,v)=>2*coils(mix(-w/2,w/2,u),mix(.6,h-.9,v)).lit-1.3)
  for(const m of [-1,1]) {
    const x=m*(w/2+.7)
    if(m>0) s.face(back(x,0,0),back(x,0,-2),back(x,h,-2),back(x,h,0))
    else s.face(back(x,0,-2),back(x,0,0),back(x,h,0),back(x,h,-2))
    s.turned(x,-4.1,10,[[y,1],[y+1,1],[y+1.3,.75],[y+h*.62,.68],[y+h*.63,1],[y+h*.66,1],[y+h*.67,.66],[y+h+3,.6],[y+h+3.3,1.05],[y+h+4,1.05],[y+h+4.4,.6]])
  }
  s.face(back(-w/2-.7,h,0),back(w/2+.7,h,0),back(w/2+.7,h,-2),back(-w/2-.7,h,-2))
  // Crowns: a pair of horns, a comb of flames, a broken disc.
  const tip=y+3+h
  if(kind===0) for(const m of [-1,1]) s.sheet(10,14,(u,v)=>{
    const a=u*tau, r=mix(.95,.05,v**.8)
    return [m*(.6+w*.62*sin(v*2.1))+cos(a)*r,tip-.4+6.4*v**1.15+sin(a)*r*.5,-4.1+sin(a)*r]
  },m<0)
  if(kind===1) for(let i=-3;i<=3;i++) s.sheet(8,10,(u,v)=>{
    const a=u*tau, r=.62*(1-v)**.7*(1+.4*sin(v*5))+.02
    return [i*1.12+.5*sin(v*4+i)+cos(a)*r,tip-.3+(5.4-.55*i*i*.9)*v,-4.1+sin(a)*r*.8]
  },true)
  if(kind===2) s.sheet(30,8,(u,v)=>{
    const a=mix(-2.5,1.7,u), b=v*tau, r=3.1+.62*cos(b)
    return [sin(a)*r,tip+2.6+cos(a)*r,-4.1+.62*sin(b)]
  },true)
  // Finials.
  for(const m of [-1,1]) s.turned(m*(w/2+.7),-4.1,10,[[y+h+4.4,.5],[y+h+5.2,.95],[y+h+6,.8],[y+h+6.7,.3],[y+h+8,.02]])
  return s
}
const exp2=(x:number)=>Math.exp(-x*x)

// Hanging webs, thread by thread: from post to arm, across the seat, from throne to throne.
// The chart holds the side of the thread and the way along it.
export function cobwebs() {
  const s=new Stone(), rng=random('webs of the empty thrones')
  function thread(points:Vec3[],heavy:number) {
    let along=rng()*9
    const wide=.006
    for(let i=1;i<points.length;i++) {
      const p=points[i-1], q=points[i], l=hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])
      if(l<.05) continue
      const t:Vec3=[(q[0]-p[0])/l,(q[1]-p[1])/l,(q[2]-p[2])/l], d=hypot(t[0],t[2])
      const side:Vec3=d>.3 ? [-t[2]/d,0,t[0]/d] : [1,0,0]
      const n:Vec3=[t[1]*side[2]-t[2]*side[1],t[2]*side[0]-t[0]*side[2],t[0]*side[1]-t[1]*side[0]], m:Vec3=[-n[0],-n[1],-n[2]]
      const at=(a:Vec3,k:number,v:number)=>s.corner([a[0]+side[0]*k*wide,a[1]+side[1]*k*wide,a[2]+side[2]*k*wide],m,k,v,t,heavy)
      at(p,-1,along); at(p,1,along); at(q,1,along+l)
      at(p,-1,along); at(q,1,along+l); at(q,-1,along+l)
      along+=l
    }
  }
  // A line that hangs from p to q, lower in the middle.
  const hung=(p:Vec3,q:Vec3,sag:number,n:number)=>Array.from({length:n+1},(_,i):Vec3=>{
    const t=i/n
    return [mix(p[0],q[0],t),mix(p[1],q[1],t)-4*sag*t*(1-t),mix(p[2],q[2],t)]
  })
  // a b above, d c below, hung with a belly.
  const drape=(a:Vec3,b:Vec3,c:Vec3,d:Vec3,sag:number,warps=9,wefts=7)=>{
    const top=hung(a,b,sag*.55,40), low=hung(d,c,sag*.9,40)
    const lines=Array.from({length:warps},(_,i)=>{
      const k=round(min(40,max(0,40*(i+(i%(warps-1) ? .8*(rng()-.5) : 0))/(warps-1))))
      return hung(top[k],low[round(min(40,max(0,k+7*(rng()-.5))))],.10*sag*rng(),24)
    })
    thread(top.filter((_,i)=>i%5===0),.95)
    thread(low.filter((_,i)=>i%5===0),.75)
    for(const line of lines) {
      // Here and there one has torn and only hangs.
      const torn=rng()<.22 ? 6+floor(12*rng()) : 25
      thread(line.slice(0,torn).filter((_,i)=>i%4===0),.35+.6*rng())
      if(torn<25) { const [x,y,z]=line[torn]; thread([[x,y,z],[x+.1,y-.8-rng(),z],[x,y-1.6-1.8*rng(),z+.1]],.6) }
    }
    for(let j=1;j<=wefts;j++) for(let i=1;i<warps;i++) {
      if(rng()<.24) continue
      const u=24*(j+.5*(rng()-.5))/(wefts+1), k=round(u), m=round(min(24,max(0,u+3*(rng()-.5))))
      thread(hung(lines[i-1][k],lines[i][m],.05+.05*sag*rng(),4),.1+.5*rng()**2)
    }
  }
  for(const [i,a] of seats.entries()) {
    const turn=a+(i===averted ? PI : 0), D=76, x=sin(a)*D, z=cos(a)*D
    // Seen from the throne: +z towards the centre.
    const at=(u:number,k:number,w:number):Vec3=>[x-cos(turn)*u-sin(turn)*w,hall+k,z+sin(turn)*u-cos(turn)*w]
    drape(at(-4.6,20,-3),at(4.6,17,-3),at(4.8,9.6,2.4),at(-4.8,9.4,2.4),3,12,9)
    drape(at(-5,16,-3),at(-4.8,9.9,2.6),at(-7,1.4,5),at(-6.4,5,-3.5),1.4)
    drape(at(4.8,9.9,2.6),at(5,15,-3),at(6.6,4,-3.6),at(7,1.2,5),1.6)
    drape(at(-4.7,9.8,2.7),at(4.7,9.8,2.7),at(5.4,3.3,4.4),at(-5.4,3.3,4.4),2.4,11,6)
    const next=seats[(i+1)%seats.length]
    if((i+1)%6===0) continue
    const p=(b:number,side:number,k:number,r:number):Vec3=>[sin(b)*r+cos(b)*side,hall+k,cos(b)*r-sin(b)*side]
    drape(p(a,5.6,19,79),p(next,-5.6,21,79),p(next,-6,6+i%3,78),p(a,6,4+i%4,78),7,17,9)
  }
  return s
}

// The pane: one plate just outside the wall and one just inside.
export function pane(r:number,inward:boolean) {
  const s=new Stone(), a=eye.angle
  const at:Frame=inward ? (x,y,o)=>[sin(a)*(r-o)-cos(a)*x,y,cos(a)*(r-o)+sin(a)*x] : (x,y,o)=>[sin(a)*(r+o)+cos(a)*x,y,cos(a)*(r+o)-sin(a)*x]
  s.ink=paneInk
  const w=eye.width*.62
  s.face(at(-w,eye.y-1,0),at(w,eye.y-1,0),at(w,eye.y+eye.height+3,0),at(-w,eye.y+eye.height+3,0),-w,0)
  return s
}
export { facing }
