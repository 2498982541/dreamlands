import { band, corbels, crownwork, dome, foot, storey } from './towers.ts'
import { cliff, court, eye, flight, gate, hall, nave, outer, porch, prow, rib, rock, sill, stair, type Tier } from './plan.ts'
import { rockScale } from './scale.ts'
import { abs, cos, hypot, max, min, mix, PI, portal, sin, smooth, Stone, tau, type Frame } from './stone.ts'

export function crag(detail:number) {
  const s=new Stone(), nu=[640,256,128][detail], nv=[118,54,28][detail]
  const curve=(v:number)=>cliff*(.12*v+.88*v**2.3)
  // The packer cuts at half height. A row of corners waits for it there.
  let middle=0
  for(let j=1;j<nv;j++) if(abs(curve(j/nv)-cliff/2)<abs(curve(middle/nv)-cliff/2)) middle=j
  const deep=(v:number)=>Math.round(v*nv)===middle ? cliff/2 : curve(v)
  s.sheet(nu,nv,(u,v)=>{
    const a=u*tau, h=deep(max(0,1-v)), r=rock(a,h)/rockScale
    return [sin(a)*r,(-130-h)/rockScale,cos(a)*r]
  },false,(u,v)=>{
    const h=deep(1-v), {main,small}=rib(u*tau,h)
    // Out of the depth the stone comes black, and black it goes under again.
    return mix(.16,1,main*(.55+.45*small))*mix(.55,1,min(1,h/120))*(1-.86*smooth(2300,4600,h))
  },(u,v)=>{
    const {main,small}=rib(u*tau,deep(1-v))
    return .9*main**2*(.4+.6*small)-.35
  })
  return s
}

// Battered walls on the edge of each terrace, down to the next.
export const wallScale=8
export function rampart(t:Tier,bottom:number,detail:number) {
  const s=new Stone(), k=wallScale, n=t.corners.length
  const at=(i:number)=>{ const [a,r]=t.corners[(i+n)%n]; return [sin(a)*r/k,cos(a)*r/k] as const }
  const top=t.y/k, low=bottom/k, h=top-low
  for(let i=0;i<n;i++) {
    const [x0,z0]=at(i), [x1,z1]=at(i+1), l=hypot(x1-x0,z1-z0), ux=(x1-x0)/l, uz=(z1-z0)/l
    const wall:Frame=(x,y,out)=>[x0+ux*x-uz*out,low+y,z0+uz*x+ux*out]
    const slope=(y:number)=>.085*(h-y)
    const q=(a:number,b:number,y:number,Y:number,o0:number,o1:number,tone=1)=>{
      s.tone=tone
      s.face(wall(a,y,o0),wall(b,y,o0),wall(b,Y,o1),wall(a,Y,o1),a,y)
    }
    // Tall blind recesses between piers, a string course, and the parapet.
    const bays=max(1,Math.round(l/(detail ? 7 : 3.4))), w=l/bays
    if(detail) q(0,l,0,h,slope(0),slope(h),.7)
    else for(let j=0;j<bays;j++) {
      const a=j*w, p=.55, y0=h*.1, y1=h*.82
      q(a,a+w,0,y0,slope(0),slope(y0),.75)
      q(a,a+p,y0,y1,slope(y0),slope(y1))
      q(a+p,a+w,y1,h,slope(y1),slope(h))
      q(a,a+p,y1,h,slope(y1),slope(h))
      q(a+p,a+w,y0,y1,slope(y0)-.62,slope(y1)-.62,.34+.1*(j%3))
      s.tone=.4
      s.face(wall(a+p,y0,slope(y0)),wall(a+w,y0,slope(y0)),wall(a+w,y0,slope(y0)-.62),wall(a+p,y0,slope(y0)-.62))
      s.face(wall(a+p,y0,slope(y0)),wall(a+p,y0,slope(y0)-.62),wall(a+p,y1,slope(y1)-.62),wall(a+p,y1,slope(y1)))
      s.face(wall(a+w,y0,slope(y0)-.62),wall(a+w,y0,slope(y0)),wall(a+w,y1,slope(y1)),wall(a+w,y1,slope(y1)-.62))
      s.face(wall(a+w,y1,slope(y1)),wall(a+p,y1,slope(y1)),wall(a+p,y1,slope(y1)-.62),wall(a+w,y1,slope(y1)-.62))
    }
    // The paving runs to a ring well inside the next foundation, a little lower
    // than the slabs of the court.
    const pave=()=>{
      const m=(outer+2)/k/hypot(x0,z0), o=(outer+2)/k/hypot(x1,z1), y=top-.04
      s.tone=.5
      s.face([x0,y,z0],[x1,y,z1],[x1*o,y,z1*o],[x0*m,y,z0*m])
    }
    // Where the forecourt comes in at the same height there is no parapet.
    if(t.y===court && z0>0 && z1>0 && max(abs(x0),abs(x1))*k<76) {
      pave()
      continue
    }
    q(-.2,l+.2,h-.55,h-.3,0,.5)
    q(-.2,l+.2,h-.3,h+.12,.5,.5)
    s.tone=1
    s.face(wall(-.2,h+.12,.5),wall(l+.2,h+.12,.5),wall(l,h+.12,-.4),wall(0,h+.12,-.4))
    s.face(wall(l,h+.12,-.4),wall(l,h-.06,-.4),wall(0,h-.06,-.4),wall(0,h+.12,-.4))
    if(detail<2) for(let x=.35,j=i;x<l-.7;x+=detail ? 2.6 : 1.3,j++) {
      const e=x+(detail ? 1.4 : .7), y=h+.12+(j%4 ? .62 : .95)
      s.face(wall(x,h+.12,.4),wall(e,h+.12,.4),wall(e,y,.4),wall(x,y,.4))
      s.face(wall(e,h+.12,-.05),wall(x,h+.12,-.05),wall(x,y,-.05),wall(e,y,-.05))
      s.face(wall(e,h+.12,.4),wall(e,h+.12,-.05),wall(e,y,-.05),wall(e,y,.4))
      s.face(wall(x,h+.12,-.05),wall(x,h+.12,.4),wall(x,y,.4),wall(x,y,-.05))
      s.face(wall(x,y,.4),wall(e,y,.4),wall(e,y,-.05),wall(x,y,-.05))
    }
    pave()
    // Round towers stand out at every third corner.
    if(i%3===0 && detail<2) {
      s.tone=.95
      s.turned(x0,z0,detail ? 7 : 12,[[low,3.3],[top-1.2,1.9],[top-.7,2.5],[top+.7,2.5],[top+.72,1.7]],{smoothly:!detail})
      s.tone=1
    }
  }
  return s
}

// The tower of the window, an eighth of its size. North and south stand open.
export const keepScale=8
export function donjon(detail:number) {
  const s=new Stone(), r=outer/keepScale, base=court/keepScale
  s.detail=detail
  const open=(a:number)=>abs(sin(a))<.12
  const lower={y:base,h:12.6-base,r,bays:24,width:.42,height:.8,sill:.02,orders:3,deep:.45,rib:.9,rows:[0,.31,.5,.59,.68,.82,1]}
  storey(s,{...lower,skip:open})
  for(const a of [0,PI]) {
    // Over both doors the wall goes on.
    const w=PI*r/24, wall:Frame=(x,y,o)=>[sin(a+x/r)*(r+o),y,cos(a+x/r)*(r+o)]
    s.face(wall(-w,11.4,0),wall(w,11.4,0),wall(w,12.6,0),wall(-w,12.6,0))
  }
  band(s,13,r,.9,1.3,48)
  storey(s,{y:13.4,h:18.4,r:r-.5,r2:r-.8,bays:24,width:.36,height:.84,orders:2,deep:.5,rib:.7})
  corbels(s,32.4,r-.8,1,1.5,72)
  band(s,32.6,r-.6,1.1,.9,48)
  crownwork(s,32.9,r+.3,.7,60,.4)
  s.turned(0,0,48,[[32.8,r],[32.9,r-1.8]])
  storey(s,{y:32.6,h:14.6,r:r-1.7,r2:r-1.9,bays:24,width:.42,height:.8,sill:.08,orders:2,deep:.5,rib:.6,skip:a=>[eye.angle,PI].some(e=>abs(((a-e+PI)%tau+tau)%tau-PI)<.1)})
  for(const a of [eye.angle,PI]) {
    const w=PI*(r-1.7)/24*1.02, d=(r-1.8)*cos(w/(r-1.8)), wall:Frame=(x,y,o)=>{
      return [sin(a)*(d+o)+cos(a)*x,y,cos(a)*(d+o)-sin(a)*x]
    }
    const k=keepScale
    for(let o=0;o<4;o++) {
      const g=(3-o)*.2
      s.tone=1-.1*o
      portal(s,(x,y,q)=>wall(x,y+32.6,q),o ? eye.width/k/2+g+.2 : w,o ? (eye.y+eye.height)/k-32.6+g+.25 : 14.6,
        {width:eye.width/k+2*g,height:eye.height/k+g,sill:eye.y/k-32.6},.6-.28*o,.28)
    }
    s.tone=1
  }
  band(s,47.6,r-1.9,1.3,1.6,48)
  storey(s,{y:48.2,h:15,r:r-2.8,r2:r-3.1,bays:20,width:.4,height:.82,orders:2,deep:.5,rib:.6})
  corbels(s,64,r-3.1,1.4,2,60)
  band(s,64.2,r-2.8,1.5,1,48)
  crownwork(s,64.7,r-1.4,.9,48,.4)
  s.turned(0,0,40,[[64.5,r-2],[64.6,r-5]])
  storey(s,{y:64.6,h:9,r:r-5,bays:20,width:.52,height:.76,orders:1,rib:.4})
  band(s,74.2,r-5,1.2,1.2,40)
  dome(s,0,0,74.6,r-4.7,20,'onion',24,.16,.08,.9)
  // Six stair towers climb the wall, each as far as it dared.
  for(const [a,h,q,kind] of [[.62,44,2.1,'gourd'],[-1.05,58,2.4,'onion'],[1.5,37,1.9,'mitre'],[2.5,68,2.3,'gourd'],[-2.62,51,2.6,'squat'],[-1.85,30,2,'onion']] as const) {
    const x=sin(a)*(r+.4), z=cos(a)*(r+.4)
    foot(s,q,.6,10,x,z,4)
    storey(s,{y:0,h,r:q,r2:q*.92,bays:7,width:.28,height:.9,sill:.05,orders:1,rib:.3},x,z,a)
    band(s,h+.4,q*.92,.6,.8,14,x,z)
    dome(s,x,z,h+.6,q,q*2.1,kind,9,.3,.1,.8)
  }
  return s
}

type Side='s'|'n'|'e'|'w'
export const facing=(side:Side,at:number):Frame=>side==='s' ? (x,y,o)=>[x,y,at+o] : side==='n' ? (x,y,o)=>[-x,y,at-o] :
  side==='e' ? (x,y,o)=>[at+o,y,-x] : (x,y,o)=>[at-o,y,x]
// A straight wall of bays, recessed twice.
export function bays(s:Stone,wall:Frame,from:number,to:number,y:number,h:number,count:number,{width=.46,height=.78,sill=.06,deep=1.6,orders=2,rib=1.6,dark=.1}={}) {
  const step=(to-from)/count, half=step/2, tone=s.tone
  for(let i=0;i<count;i++) {
    const c=from+step*(i+.5), at:Frame=(x,k,o)=>wall(c+x,y+k,o)
    for(let o=0;o<orders;o++) {
      const g=(orders-1-o)*.12*half
      s.tone=tone*(1-.14*o)
      portal(s,at,o ? half*width+g+.12*half : half,o ? h*(sill+height)+g*2 : h,{width:step*width+2*g,height:h*height+g,sill:h*sill},-o*deep,deep)
    }
    s.tone=tone*dark
    const w=half*width+.05, d=-orders*deep
    s.face(at(-w,h*sill,d),at(w,h*sill,d),at(w,h*(sill+height),d),at(-w,h*(sill+height),d))
    s.tone=tone
  }
  if(rib) for(let i=0;i<=count;i++) {
    const c=from+step*i, e=rib*.32
    s.bend=.7
    s.face(wall(c-e-.4,y,0),wall(c-e,y,rib),wall(c-e,y+h,rib),wall(c-e-.4,y+h,0))
    s.face(wall(c-e,y,rib),wall(c+e,y,rib),wall(c+e,y+h,rib),wall(c-e,y+h,rib))
    s.face(wall(c+e,y,rib),wall(c+e+.4,y,0),wall(c+e+.4,y+h,0),wall(c+e,y+h,rib))
    s.bend=0
  }
}
function moulding(s:Stone,wall:Frame,from:number,to:number,y:number,out:number,h:number) {
  const p=[[y-h,0],[y-h*.55,out*.5],[y-h*.3,out*.5],[y-h*.1,out],[y+h*.3,out],[y+h*.5,out*.7],[y+h*.52,-.4]]
  for(let i=1;i<p.length;i++) s.face(wall(from,p[i-1][0],p[i-1][1]),wall(to,p[i-1][0],p[i-1][1]),wall(to,p[i][0],p[i][1]),wall(from,p[i][0],p[i][1]),from,i)
}
function merlons(s:Stone,wall:Frame,from:number,to:number,y:number,thick:number,step=6.4,h=4.6) {
  const n=max(1,Math.round((to-from)/step)), w=(to-from)/n
  for(let i=0;i<n;i++) {
    const a=from+w*(i+.2), b=a+w*.6, k=y+h*(i%3===1 ? 1.35 : 1), e=.35
    const box=(o0:number,o1:number,u:number,v:number,y0:number,y1:number)=>{
      s.face(wall(u,y0,o1),wall(v,y0,o1),wall(v,y1,o1),wall(u,y1,o1),u,y0)
      s.face(wall(v,y0,o0),wall(u,y0,o0),wall(u,y1,o0),wall(v,y1,o0),u,y0)
      s.face(wall(v,y0,o1),wall(v,y0,o0),wall(v,y1,o0),wall(v,y1,o1),0,y0)
      s.face(wall(u,y0,o0),wall(u,y0,o1),wall(u,y1,o1),wall(u,y1,o0),0,y0)
    }
    box(-thick,0,a,b,y,k)
    s.bend=.7
    s.face(wall(a,k,0),wall(b,k,0),wall(b-e,k+.8,-e),wall(a+e,k+.8,-e))
    s.face(wall(b,k,-thick),wall(a,k,-thick),wall(a+e,k+.8,-thick+e),wall(b-e,k+.8,-thick+e))
    s.face(wall(b,k,0),wall(b,k,-thick),wall(b-e,k+.8,-thick+e),wall(b-e,k+.8,-e))
    s.face(wall(a,k,-thick),wall(a,k,0),wall(a+e,k+.8,-e),wall(a+e,k+.8,-thick+e))
    s.bend=0
    s.face(wall(a+e,k+.8,-e),wall(b-e,k+.8,-e),wall(b-e,k+.8,-thick+e),wall(a+e,k+.8,-thick+e))
  }
}
const grown=(at:Frame,from:number,depth:number,orders:number,s:Stone,half:number,top:number,{width,height}:{width:number;height:number})=>{
  for(let o=0;o<orders;o++) {
    const g=(orders-1-o)*1.5
    s.tone=1-.09*o
    portal(s,at,o ? width/2+g+1.5 : half,o ? height+g+1.8 : top,{width:width+2*g,height:height+g},from-o*depth,o===orders-1 ? depth+.4 : depth)
  }
  s.tone=1
}

// Gate, titan courtyard and the outer walls of the dark hall, true to size.
export function ward() {
  const s=new Stone(), y=court
  const {near,far}=gate, half=46, opening={width:gate.width,height:gate.height}
  // The gatehouse: four recessed orders on either face, a tunnel between.
  const up=(f:Frame):Frame=>(x,k,o)=>f(x,k+y,o)
  grown(up(facing('s',far)),0,1.7,4,s,half,86,opening)
  grown(up(facing('n',near)),0,1.7,3,s,half,86,opening)
  const inside:Frame=(x,k,o)=>[x,k+y,far-6.8+o]
  s.tone=.55
  portal(s,inside,gate.width/2+.1,gate.height+1,opening,0,far-near-6.8-5.1+.2)
  s.tone=1
  for(const side of ['s','n'] as const) {
    const f=facing(side,side==='s' ? far : near)
    moulding(s,f,-half,half,y+gate.height+16,2.6,4)
    for(const x of [-33,-20,-7,6,19]) {
      s.tone=.12
      portal(s,(u,k,o)=>f(x+7+u,k+y+gate.height+19,o),4.2,14,{width:3.6,height:11,sill:1},.12,1.4)
      s.tone=1
    }
    moulding(s,f,-half-2,half+2,y+86,3.4,4)
    merlons(s,f,-half,half,y+88,3,7,5.6)
  }
  s.face([-half,y+88,far],[half,y+88,far],[half,y+88,near],[-half,y+88,near])
  // Court walls between the gatehouse and the front of the hall.
  const W=58, z0=porch+10, z1=near
  for(const side of [-1,1]) {
    const wall:Frame=(x,k,o)=>side<0 ? [-W+o,k,-x] : [W-o,k,x]
    const [a,b]=side<0 ? [-z1,-z0] : [z0,z1]
    bays(s,wall,a,b,y,44,5,{width:.5,height:.8,deep:2,rib:2.2})
    moulding(s,wall,a,b,y+45,2.4,3)
    bays(s,wall,a,b,y+46,17,10,{width:.44,height:.72,deep:1.2,orders:1,rib:1})
    moulding(s,wall,a,b,y+64,2.2,3)
    merlons(s,wall,a,b,y+65.5,2.4)
    const back:Frame=(x,k,o)=>wall(-x,k,-8-o)
    bays(s,back,-b,-a,y-1,66,5,{width:.4,height:.8,deep:1.4,orders:1})
    s.face(wall(a,y+65.5,0),wall(b,y+65.5,0),wall(b,y+65.5,-8),wall(a,y+65.5,-8))
    // Short returns to the gatehouse.
    const f=facing('n',near), g=facing('s',far), [p,q]=side<0 ? [half,W+8] : [-W-8,-half]
    s.face(f(p,y,0),f(q,y,0),f(q,y+65,0),f(p,y+65,0),p,0)
    s.face(g(-q,y-14,-9),g(-p,y-14,-9),g(-p,y+65,-9),g(-q,y+65,-9),p,0)
    s.face(f(p,y+65,0),f(q,y+65,0),f(q,y+65,9),f(p,y+65,9))
  }
  // Front of the hall with the huge arched portal.
  const front=up(facing('s',porch+10))
  grown(front,0,1.6,5,s,W,100,{width:22,height:46})
  s.tone=.5
  portal(s,(x,k,o)=>[x,k+y,porch+2+o],11.1,47,{width:22,height:46},0,2.3)
  s.tone=1
  moulding(s,front,-W,W,66,3,4)
  bays(s,front,-W,W,68,24,11,{width:.4,height:.78,deep:1.1,orders:1,rib:1.2})
  moulding(s,front,-W,W,94,3.2,4)
  merlons(s,front,-W,W,97,3,8,7)
  s.face([-W,y+97,porch+10],[W,y+97,porch+10],[W,y+97,porch-6],[-W,y+97,porch-6])
  // The arch into the night.
  grown((x,k,o)=>facing('n',-outer)(x,k+hall,o),0,1.4,4,s,17,79,{width:24,height:58})
  moulding(s,facing('n',-outer),-17,17,hall+68,2.4,3)
  // Flanks and roof of the hall behind it.
  const H=nave.half+9
  for(const side of ['e','w'] as const) {
    const wall=facing(side,H), [a,b]=side==='e' ? [-porch,-outer+8] : [outer-8,porch]
    bays(s,wall,a,b,y-1,62,10,{width:.42,height:.84,deep:2.2,rib:5})
    moulding(s,wall,a,b,y+63,3,4)
    bays(s,wall,a,b,y+65,24,20,{width:.4,height:.74,deep:1,orders:1,rib:1.4})
    moulding(s,wall,a,b,y+91,3,4)
    merlons(s,wall,a,b,y+93,2.4)
  }
  s.face([-H,y+93,porch],[H,y+93,porch],[H,y+93,outer-14],[-H,y+93,outer-14])
  const rear=facing('n',porch-6)
  for(const [p,q] of [[-W,-H],[H,W]]) s.face(rear(p,y,0),rear(q,y,0),rear(q,y+97,0),rear(p,y+97,0),p,0)
  for(let i=0;i<5;i++) {
    const z=152+i*37
    s.turned(0,z,16,[[y+92,12],[y+93.4,11.2],[y+93.8,10]])
    storey(s,{y:y+93,h:15+4*(i%2),r:10,bays:10,width:.4,height:.74,orders:1,rib:.8},0,z)
    band(s,y+109+4*(i%2),10,1.4,1.8,20,0,z)
    dome(s,0,z,y+110+4*(i%2),10.6,20+6*(i%2),i%2 ? 'onion' : 'squat',14,.2,.1,.8)
  }
  return s
}

// Forecourt on its prow, the sill of the north, and where shantaks stand.
export function decks() {
  const s=new Stone(), {half,end}=prow, y=court
  const slab=(x0:number,x1:number,z0:number,z1:number,h:number,size:number,tone:number)=>{
    const nx=max(1,Math.round((x1-x0)/size)), nz=max(1,Math.round((z1-z0)/size))
    for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) {
      const a=mix(x0,x1,i/nx), b=mix(x0,x1,(i+1)/nx), c=mix(z0,z1,j/nz), d=mix(z0,z1,(j+1)/nz)
      s.tone=tone*(.82+.18*(((i*7+j*13)%5)/4))
      s.face([a,h,d],[b,h,d],[b,h,c],[a,h,c],a+17*j,c+5*i)
    }
    s.tone=1
  }
  slab(-half,half,gate.far-6.8,end,y,12.4,.9)
  slab(-gate.width*.5,gate.width*.5,gate.near,gate.far-6.8,y,8,.7)
  slab(-58,58,porch+10,gate.near,y,11.6,.75)
  slab(-11,11,porch,porch+10,y,5,.8)
  slab(-nave.half,nave.half,stair.foot,porch,y,5.2,.8)
  const {half:w,to}=sill
  slab(-w,w,-to,-inner0,hall,8,.95)
  // Walls under them.
  const skirt=(wall:Frame,a:number,b:number,top:number,low:number)=>{
    moulding(s,wall,a,b,top-1.6,1.6,2.6)
    const n=max(1,Math.round((b-a)/16))
    bays(s,wall,a,b,low,top-3-low,n,{width:.42,height:.86,sill:.03,deep:2,rib:3,orders:1,dark:.2})
    s.face(wall(a,top-3,0),wall(b,top-3,0),wall(b,top-1.6,0),wall(a,top-1.6,0))
    s.bend=.8
    s.face(wall(a,top-.24,1.1),wall(b,top-.24,1.1),wall(b,top,.86),wall(a,top,.86))
    s.bend=0
    s.face(wall(a,top,.86),wall(b,top,.86),wall(b,top,0),wall(a,top,0))
  }
  skirt(facing('s',end),-half,half,y,-150)
  skirt(facing('e',half),-end,-gate.far+9,y,-150)
  skirt(facing('w',half),gate.far-9,end,y,-150)
  merlons(s,facing('s',end),-half,-13,y,2.2,8,3.6)
  merlons(s,facing('s',end),13,half,y,2.2,8,3.6)
  merlons(s,facing('e',half),-end+2,-gate.far-2,y,2.2,8,3.6)
  merlons(s,facing('w',half),gate.far+2,end-2,y,2.2,8,3.6)
  skirt(facing('n',-to),-w,w,hall,court-30)
  skirt(facing('e',w),outer-6,to,hall,court-30)
  skirt(facing('w',w),-to,-outer+6,hall,court-30)
  merlons(s,facing('e',w),outer+3,to-26,hall,2,7,3)
  merlons(s,facing('w',w),-to+26,-outer-3,hall,2,7,3)
  return s
}
const inner0=outer-4

// Giants' stair, and beside it the one for whoever else might come.
export function steps() {
  const s=new Stone(), {foot:z0,head,west,east,risers,tread,landing}=stair, W=nave.half
  const count=9, rise=(hall-court)/count, run=(z0-head)/count
  for(let i=0;i<count;i++) {
    const y=court+rise*(i+1), a=z0-run*i, b=i===count-1 ? head-.01 : a-run, bevel=.18
    s.tone=.62
    s.face([-W,y-rise,a],[west-1,y-rise,a],[west-1,y-bevel,a],[-W,y-bevel,a],i*7,0)
    s.bend=.9
    s.tone=1
    s.face([-W,y-bevel,a],[west-1,y-bevel,a],[west-1,y,a-bevel],[-W,y,a-bevel],i*7,0)
    s.bend=0
    s.tone=.85
    s.face([-W,y,a-bevel],[west-1,y,a-bevel],[west-1,y,b],[-W,y,b],i*7,0)
  }
  let z=z0, y=court
  const h=(hall-court)/risers, bevel=.03
  for(let i=0;i<risers;i++) {
    const next=y+h, rest=(i+1)%Math.ceil(risers/4)===0 && i<risers-1 ? landing : 0, back=z-tread-rest
    s.tone=.45
    s.face([west,y,z],[east,y,z],[east,next-bevel,z],[west,next-bevel,z],i*3,0)
    s.tone=1
    s.bend=.8
    s.face([west,next-bevel,z],[east,next-bevel,z],[east,next,z-bevel],[west,next,z-bevel],i*3,0)
    s.bend=0
    s.tone=.86
    s.face([west,next,z-bevel],[east,next,z-bevel],[east,next,back],[west,next,back],i*3,0)
    z=back
    y=next
  }
  s.tone=.86
  if(z>head) s.face([west,y,z],[east,y,z],[east,y,head],[west,y,head])
  // Strings on both sides of the narrow flight.
  for(const [a,b] of [[west-1,west],[east,W]]) {
    const n=26
    for(let i=0;i<n;i++) {
      const p=mix(z0+.8,head,i/n), q=mix(z0+.8,head,(i+1)/n), u=flight(p)+1.05, v=flight(q)+1.05
      s.tone=.8
      s.face([b,min(u,v)-3.4,p],[b,min(u,v)-3.4,q],[b,v,q],[b,u,p],-p,0)
      s.face([a,min(u,v)-3.4,q],[a,min(u,v)-3.4,p],[a,u,p],[a,v,q],p,0)
      s.tone=1
      s.face([a,u,p],[b,u,p],[b,v,q],[a,v,q],0,-p)
    }
    s.face([a,court-1,z0+.8],[b,court-1,z0+.8],[b,court+1.05,z0+.8],[a,court+1.05,z0+.8])
  }
  s.tone=1
  return s
}

