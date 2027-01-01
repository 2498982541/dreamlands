import { bakedTerrain } from '../../../tools/world/runtime.ts'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import { axis, end, gate, height, join, lip, origin, smooth, width } from '../onyx-path/track.ts'

// The quarry as one solid. Living rock, then every block that was taken out of
// it or left behind, in the order in which it happened, then the ages.
export const west=-900
export const corner:Vec3=[-1132,-480,-986], unit=.8, levels=11
const lateral=2048*unit
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))

const rng=random('blocks of Kadath'), seeds=random('weather of ages')
const lattice=Float32Array.from({length:64**3},()=>seeds())
export function noise(x:number,y:number,z:number) {
  const i=Math.floor(x), j=Math.floor(y), k=Math.floor(z)
  let a=x-i, b=y-j, c=z-k
  a*=a*(3-2*a); b*=b*(3-2*b); c*=c*(3-2*c)
  const X=i&63, U=i+1&63, Y=(j&63)<<6, V=(j+1&63)<<6, Z=(k&63)<<12, W=(k+1&63)<<12, n=lattice
  const p=mix(mix(n[X|Y|Z],n[U|Y|Z],a),mix(n[X|V|Z],n[U|V|Z],a),b)
  return mix(p,mix(mix(n[X|Y|W],n[U|Y|W],a),mix(n[X|V|W],n[U|V|W],a),b),c)
}

const {sample}=bakedTerrain('build/assets/world')
export const ground=(x:number,z:number)=>sample('surface',x+origin[0],z+origin[2]).height-origin[1]

// --- the hill before the first cut -------------------------------------------
const rim=(x:number,z:number)=>mix(height(clamp(z,end,join)),0,smooth((-x-20)/130))-1
const profile=[[0,.62],[9,.9],[18,1],[30,.55],[42,-.08],[60,-1.5]]
function along(line:number[][],t:number) {
  let i=1
  while(i<line.length-1 && line[i][0]<t) i++
  const [a,p]=line[i-1], [b,q]=line[i]
  return p+(q-p)*(t-a)/(b-a)
}
const cell=2, wide=Math.ceil(lateral/cell)+2, foot=new Float32Array(wide*wide)
for(let j=0;j<wide;j++) for(let i=0;i<wide;i++) foot[j*wide+i]=ground(corner[0]+i*cell,corner[2]+j*cell)
// The highest ground within six metres. Broken rock must still cover it.
function swell(x:number,z:number) {
  const i=Math.round((x-corner[0])/cell), j=Math.round((z-corner[2])/cell)
  let top=-Infinity
  for(let v=Math.max(0,j-3);v<=Math.min(wide-1,j+3);v++) for(let u=Math.max(0,i-3);u<=Math.min(wide-1,i+3);u++) top=Math.max(top,foot[v*wide+u])
  return top+3
}
function hill(x:number,z:number) {
  const ox=Math.max(0,west-x), oz=Math.max(0,z-join,end-z), e=Math.hypot(ox,oz)
  // The desert comes within fifty metres of the western corner, and the way
  // down to the waste runs along the outer foot in the north.
  const north=mix(26+98*smooth(-x/153),31,smooth((-x-430)/170))
  const free=z<end ? mix(north,230,ox/(ox+oz)) : 230
  const u=e/free, low=smooth((-x-14)/70), floor=ground(x,z)
  const ridge=1-Math.abs(2*noise(x/88,3,z/88)-1), teeth=1-Math.abs(2*noise(x/44,9,z/44)-1)
  const peak=(20+116*ridge**1.4*(.4+.6*teeth)*(.35+.65*noise(x/190,6,z/190)*1.4)+5*noise(x/17,1,z/17))*low
  let h=rim(x,z)+(u<.27 ? peak*(.06+.94*smooth(u/.27)**1.1) : peak)
  if(u>=.27) {
    const s=(u-.27)/.73, bulk=Math.max(0,Math.sin(Math.PI*Math.min(1,s)))
    h=mix(h,floor-15,Math.min(1,s)**1.1)+bulk*low*(30*(noise(x/43,5,z/43)-.5)+15*(noise(x/15,2,z/15)-.5))
    if(s>1) h-=2*(e-free)
    // The ground of the map must not swell through the broken slopes.
    h=Math.max(h,swell(x,z)-30*smooth((s-.72)/.25)-2*Math.max(0,e-free))
  }
  if(z>end-6 && z<gate+6) {
    const side=x<axis(z) ? -1 : 1
    if(side>0 || z>join-2) {
      const bend=Math.hypot(1,axis(z+1)-axis(z-1))
      const room=side>0 && z>-60 && z<30 ? Math.max(width(z-12,1),width(z,1),width(z+12,1)) : width(z,side)
      const t=Math.max(0,(Math.abs(x-axis(z))-room)/bend)
      const fade=smooth((gate-z)/47)*smooth((z-end)/65)
      const crest=3+fade*(39+30*noise(z/41,side*7,4)+17*noise(z/12,side*3,t/14)+7*noise(z/4,1,t/5))
      const h1=height(z)+crest*along(profile,t)-Math.max(0,t-48)*6
      const cover=swell(x,z)-Math.max(0,t-30)*6
      h=Math.max(side<0 ? h : -1e3,h1,cover)
    }
  }
  return h
}
const relief=new Float32Array(wide*wide), steep=new Float32Array(wide*wide)
for(let j=0;j<wide;j++) for(let i=0;i<wide;i++) {
  const x=corner[0]+i*cell, z=corner[2]+j*cell
  relief[j*wide+i]=hill(x,z)
}
for(let j=0;j<wide;j++) for(let i=0;i<wide;i++) {
  const o=j*wide+i, a=Math.max(0,i-1), b=Math.min(wide-1,i+1), c=Math.max(0,j-1), d=Math.min(wide-1,j+1)
  steep[o]=Math.hypot(relief[j*wide+b]-relief[j*wide+a],relief[d*wide+i]-relief[c*wide+i])/cell/2
}
function grid(data:Float32Array,x:number,z:number) {
  const u=clamp((x-corner[0])/cell,0,wide-1.01), v=clamp((z-corner[2])/cell,0,wide-1.01)
  const i=Math.floor(u), j=Math.floor(v), o=j*wide+i
  return mix(mix(data[o],data[o+1],u-i),mix(data[o+wide],data[o+wide+1],u-i),v-j)
}

// --- cuts and blocks ----------------------------------------------------------
interface Work { cut:boolean; k:number; c:Vec3; h:Vec3; r:number[]; cone:boolean; lo:number; hi:number; tone:number }
const reach=14, bin=16, bins=Math.ceil(lateral/bin)
const works:Work[]=[], shelves:number[][]=Array.from({length:bins*bins},()=>[])
function add(w:Work) {
  const n=works.push(w)-1, {c,h,r}=w
  const span=[0,1,2].map(i=>Math.abs(r[i])*h[0]+Math.abs(r[3+i])*h[1]+Math.abs(r[6+i])*h[2]+reach)
  w.lo=c[1]-span[1]
  w.hi=c[1]+span[1]
  const at=(v:number,o:number)=>clamp(Math.floor((v-o)/bin),0,bins-1)
  for(let j=at(c[2]-span[2],corner[2]);j<=at(c[2]+span[2],corner[2]);j++)
    for(let i=at(c[0]-span[0],corner[0]);i<=at(c[0]+span[0],corner[0]);i++) shelves[j*bins+i].push(n)
}
function turned(yaw:number,pitch=0,roll=0) {
  const [a,b,c,d,e,f]=[Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch),Math.cos(roll),Math.sin(roll)]
  // rows are the block's own axes
  return [a*e+b*d*f,c*f,-b*e+a*d*f, -a*f+b*d*e,c*e,b*f+a*d*e, b*c,-d,a*c]
}
const plumb=()=>turned((rng()-.5)*.075,(rng()-.5)*.012,(rng()-.5)*.012)
function box(cut:boolean,lo:Vec3,hi:Vec3,k:number,r=plumb()) {
  const mid=(i:number)=>(lo[i]+hi[i])/2, half=(i:number)=>(hi[i]-lo[i])/2
  const c:Vec3=[mid(0),mid(1),mid(2)], h:Vec3=[half(0),half(1),half(2)]
  add({cut,k,c,h,r,cone:false,lo:0,hi:0,tone:rng()})
}
function block(cut:boolean,c:Vec3,h:Vec3,k:number,r:number[]) {
  add({cut,k,c,h,r,cone:false,lo:0,hi:0,tone:rng()})
}
function heap(x:number,y:number,z:number,r:number,h:number) {
  add({cut:false,k:1.6,c:[x,y,z],h:[r,h,r],r:turned(0),cone:true,lo:0,hi:0,tone:rng()})
}

let tone=0
function shape(x:number,y:number,z:number) {
  let d=(y-grid(relief,x,z))/Math.hypot(1,1.2*grid(steep,x,z))
  tone=.5
  const i=clamp(Math.floor((x-corner[0])/bin),0,bins-1), j=clamp(Math.floor((z-corner[2])/bin),0,bins-1)
  const list=shelves[j*bins+i]
  for(let n=0;n<list.length;n++) {
    const w=works[list[n]]
    if(y<w.lo || y>w.hi) continue
    const {c,h,r}=w, a=x-c[0], b=y-c[1], e=z-c[2]
    let s
    if(w.cone) {
      const slope=h[1]/h[0], wave=2.2*(noise(x/5.3,y/5.3,z/5.3)-.5)+h[1]*.3*(noise(x/19,3,z/19)-.5)
      s=Math.max((b-h[1]-wave+slope*Math.hypot(a,e))/Math.hypot(1,slope),-1.2-b)
    } else {
      const u=Math.abs(r[0]*a+r[1]*b+r[2]*e)-h[0], v=Math.abs(r[3]*a+r[4]*b+r[5]*e)-h[1], t=Math.abs(r[6]*a+r[7]*b+r[8]*e)-h[2]
      const m=Math.max(u,v,t)
      s=m<0 ? m : Math.hypot(Math.max(0,u),Math.max(0,v),Math.max(0,t))
    }
    if(s>reach) continue
    if(w.cut) {
      const q=-s, k=w.k, f=Math.max(0,k-Math.abs(d-q))/k
      if(q>d) tone=w.tone
      d=Math.max(d,q)+f*f*k*.25
    } else {
      const k=w.k, f=Math.max(0,k-Math.abs(d-s))/k
      if(s<d) tone=w.tone
      d=Math.min(d,s)-f*f*k*.25
    }
  }
  return d
}

// How far from the walked line. The path swings far aside, so look around.
const route=Float64Array.from({length:Math.floor(gate)-end+1},(_,i)=>axis(end+i))
const level=Float64Array.from({length:route.length},(_,i)=>height(end+i))
export function distance(x:number,y:number,z:number) {
  let best=1e9
  for(let k=-42;k<=42;k+=6) {
    const i=clamp(Math.round(z-end)+k,0,route.length-1)
    const a=x-route[i], b=(y-level[i])*.8, c=z-end-i
    best=Math.min(best,a*a+b*b+c*c)
  }
  return Math.sqrt(best)
}

// South of the last cut the mountain itself stands six hundred metres over the
// path. There the wall keeps close, or the bare ground breaks through it.
const tight=(z:number)=>1-.92*smooth((z-325)/40)
const cliff=(t:number,z:number)=>.16+(.055*Math.max(0,t)+.0013*Math.min(60,Math.max(0,t))**2)*tight(z)
function passage(x:number,y:number,z:number,d:number) {
  if(z<end-8 || z>gate+20) return d
  const t=y-height(z), lean=cliff(t,z)
  // Metres from the slanting wall, not along the grid.
  const off=(side:number)=>{
    const at=(z:number)=>side*axis(z)+width(z,side)
    return (side*x-at(z)-lean)/Math.hypot(1,(at(z+1)-at(z-1))*.5)
  }
  const left=Math.min(off(-1),Math.max(lip(z)-14-x,z-join)), right=off(1)
  return Math.max(d,-Math.max(left,right,-.62-t))
}
// Below the lip the first fall is sheer. Then the ledges of the older cuts.
const sheer=(z:number)=>-98-9*noise(z/47,2,8)
function brink(x:number,y:number,z:number,d:number) {
  if(z<end-14 || z>join+14 || x<-60 || y<sheer(z)-14) return d
  const edge=x-lip(z)-.2-1.5*(noise(z/19,y/15,2)-.5)*smooth((height(z)-4-y)/9)+
    3.4*smooth((height(z)-9-y)/16)*smooth(noise(z/33,1,y/21)*2.6-1)
  const q=-Math.max(edge,sheer(z)-y,z-join,end-z,-34-x)
  const k=2.2, f=Math.max(0,k-Math.abs(d-q))/k
  return Math.max(d,q)+f*f*k*.25
}
// The worn slab under the walker's feet, broken off along the lip.
function slab(x:number,y:number,z:number,d:number) {
  if(z<end-4 || z>join+3 || x<-60) return d
  const h=height(z), inner=x-lip(z), broken=.7*(noise(z/1.9,2,5)-.5)+.5*(noise(z/6.3,7,5)-.5)
  const top=h-.03-.42*smooth((inner-.15)/.7)+.07*(noise(x/1.3,3,z/1.3)-.5)
  const s=Math.max(y-top,broken-inner-.09*Math.max(0,h-1-y),h-4.5-y,x-axis(z)-width(z,1)-3)
  return Math.min(d,s)
}

// Whatever is broken out of the rim, the hill behind it stays shut.
function shut(x:number,y:number,z:number,d:number) {
  const mouth=x-lip(z)+2.5
  if(x>-44 && z<join-reach || mouth>reach) return d
  const deep=5-1.6*smooth((x+44)/16), out=x>-44 ? z-join+deep : Math.max(west+5-x,z-join+5,end+5-z)
  if(out<-reach || out>30) return d
  return Math.min(d,Math.max(-out,x>-44 ? mouth : -reach,(y-grid(relief,x,z))/Math.hypot(1,1.2*grid(steep,x,z))))
}
export function weathered(x:number,y:number,z:number) {
  let d=passage(x,y,z,shape(x,y,z))
  d=shut(x,y,z,brink(x,y,z,d))
  if(Math.abs(d)<7) {
    const away=distance(x,y,z), calm=smooth((away-3)/14), far=smooth((away-30)/70)
    // Slabs come away along the bed, a hand deep or an arm deep.
    const bed=(y+5*noise(x/70,1,z/70))/3.7, layer=Math.floor(bed)
    const split=noise(x/24+layer*3.3,layer*7.7,z/24+layer*1.7)
    const flute=noise(x/2.7,y/41,z/2.7)*(1-far)*.75+noise(x/6.7,y/77,z/6.7)*1.45
    const mass=Math.max(0,noise(x/15,y/11,z/15)-.42)*4.4
    // Between two beds the rock cleaves upright, and each plate has its own fate.
    const plate=(w:number,deep:number,rare:number)=>{
      const u=x+.37*z+1.9*noise(x/9,layer,z/9), v=z-.29*x+1.9*noise(z/9,layer+9,x/9)
      const a=noise(Math.floor(u/w)*.71+layer*5.3,layer*2.9,Math.floor(v/w)*.83+.5)
      return deep*smooth((a-rare)/.2)
    }
    let worn=.8*smooth((split-.52)/.2)+mix(.9,.5,far)*(flute-.5)+mass*smooth((noise(x/37,y/40,z/37)-.47)/.25)
    if(far>0) worn+=far*plate(19,1.25,.55)
    if(far<1) worn+=(1-far)*(.42*(noise(x/1.7,y/1.1,z/1.7)-.5)+.3*(noise(x/4.1,y/2.3,z/4.1)-.5)+plate(3.1,.85,.45))
    // Beside the walker the stone may only draw back.
    d+=mix(.07*tight(z)+Math.max(0,worn)*tight(z),worn,calm)
  }
  return slab(x,y,z,d)
}
export const tint=(x:number,y:number,z:number)=>{ shape(x,y,z); return tone }

export function inside(x:number,z:number,margin=0) {
  return x>west-margin && z>end-margin && z<join+margin && x<axis(clamp(z,end,join))+margin
}
export function wanted(x:number,y:number,z:number,r:number) {
  if(r>13 || inside(x,z,r+7)) return true
  const h=grid(relief,x,z)
  if(y-r*(1.5+2*grid(steep,x,z))>h+6) return false
  // The mountain climbs so steeply beside the path that the middle of a cell
  // can lie deep in it while its edge holds the cliff.
  const bend=Math.hypot(1,(axis(z+1)-axis(z-1))*.5)
  if(z>join && z<gate+6 && (Math.abs(x-axis(z))-width(z,Math.sign(x-axis(z))))/bend<14+r*1.8) return true
  const near=z>-600 && z<368 && Math.abs(x-axis(z))<90
  return y+r>Math.min(grid(foot,x,z)-(z>join ? 5 : 14)-r*.5,h)-(near ? 200*smooth((z+600)/64)*smooth((368-z)/40) : 0)
}
// The far side of the cliffs. Nobody on the path ever sees it.
export function behind(x:number,z:number) {
  if(z<end-6 || z>gate+6 || z>-70 && z<36) return false
  const side=x<axis(z) ? -1 : 1
  return (side>0 || z>join) && (Math.abs(x-axis(z))-width(z,side))/Math.hypot(1,axis(z+1)-axis(z-1))>21
}
// Rock that lies under the pavement of the path.
export function paved(x:number,y:number,z:number) {
  if(z<end || z>gate) return false
  const inner=x-(z>join ? lip(z) : lip(z)+1.6)
  return y<height(z)-.3 && y>height(z)-1.6 && inner>.5 && x<axis(z)+width(z,1)-.5
}
export function size(x:number,y:number,z:number) {
  const d=distance(x,y,z)
  if(behind(x,z)) return unit*8
  return d<7.5 ? unit : d<28 ? unit*2 : d<46 || inside(x,z,16) ? unit*4 : unit*8
}

// --- the work of the giants ---------------------------------------------------
// depth, then how far each floor stays back from the west, north, south and east
const floors=[
  [27,14,14,14,0],[59,58,38,30,0],[101,116,76,86,0],[149,166,136,118,36],[197,234,172,186,60],
  [251,268,230,212,106],[313,330,264,268,130],[380,352,302,290,164],[700,392,330,310,198],
]
for(const [k,[d,w,n,s,e]] of floors.entries()) {
  const x0=west+w, x1=-8-e, z0=end+n, z1=join-s
  box(true,[x0,-d,z0],[x1,460,z1],2.6,turned(0))
  if(k===8) continue
  const back=k ? floors[k-1] : [0,0,0,0,0]
  for(const side of [1,2,3,4]) {
    if(side===4 && e<30) continue
    const room=Math.max(5,(floors[k][side]-back[side])*.72)
    const [a,b]=side===1 || side===4 ? [z0,z1] : [x0,x1]
    for(let t=a+rng()*30;t<b-20;) {
      const run=Math.min(b-t,24+rng()**1.6*145), out=2+rng()**1.3*Math.min(44,room), deep=k<7 ? (rng()-.35)*13 : 0
      if(rng()<.76) {
        const y=-d-deep
        if(side===1) box(true,[x0-out,y,t],[x0+18,460,t+run],1.2+2.6*rng())
        if(side===4) box(true,[x1-18,y,t],[x1+out,460,t+run],1.2+2.6*rng())
        if(side===2) box(true,[t,y,z0-out],[t+run,460,z0+18],1.2+2.6*rng())
        if(side===3) box(true,[t,y,z1-18],[t+run,460,z1+out],1.2+2.6*rng())
      }
      t+=run*(.62+.7*rng())
    }
  }
}

const clear=(x:number,y:number,z:number,r:number)=>distance(x,y,z)>r+13
// Masses that nobody came back for.
const left:[Vec3,Vec3][]=[
  [[-168,-460,-104],[-98,-61,-52]],[[-262,-460,-150],[-190,-82,-86]],[[-330,-460,-96],[-268,-47,-22]],
  [[-196,-460,-250],[-128,-131,-176]],[[-498,-460,-168],[-414,-88,-96]],
  [[-900,-460,-330],[-742,-41,-236]],[[-792,-460,-560],[-694,-90,-470]],[[-660,-460,-864],[-566,-52,-730]],
  [[-414,-460,-812],[-318,-86,-688]],[[-246,-460,-790],[-150,-64,-706]],[[-640,-460,-690],[-560,-150,-610]],
  [[-96,-460,-470],[-34,-122,-392]],[[-134,-460,-690],[-70,-142,-604]],[[-700,-460,-250],[-620,-168,-160]],
]
for(const [lo,hi] of left) box(false,lo,hi,2)

function sink(x:number,z:number) {
  let y=90
  for(let n=0;n<160 && y>-470;n++) {
    const d=shape(x,y,z)
    if(d<.12) return y
    y-=Math.max(.1,d*.8)
  }
  return -Infinity
}
function spot() {
  for(;;) {
    const x=west-6+rng()*890, z=end-6+rng()*(join-end+4)
    if(x>-16) continue
    const y=sink(x,z)
    if(y>-330 && y<6) return [x,y,z] as Vec3
  }
}
const ways=[[1,0],[-1,0],[0,1],[0,-1]] as const
function wall([x,y,z]:Vec3,up:number,far:number) {
  const [a,b]=ways[Math.floor(rng()*4)]
  for(let s=0;s<far;s+=1.2) if(shape(x+a*s,y+up,z+b*s)<0) return {x:x+a*s,z:z+b*s,a,b,s}
}
function edge([x,y,z]:Vec3,far:number) {
  const [a,b]=ways[Math.floor(rng()*4)]
  for(let s=0;s<far;s+=1.2) {
    if(shape(x+a*s,y+1.6,z+b*s)<0) return
    if(shape(x+a*s,y-2.4,z+b*s)>0) return {x:x+a*s,z:z+b*s,a,b}
  }
}
function many(count:number,make:()=>boolean|void) {
  for(let n=0,tries=0;n<count && tries<count*30;tries++) if(make()) n++
}
// The taken blocks, from a cathedral down to a cottage. They bite into the
// walls, into the floors and into each other.
for(const [count,least,most] of [[13,42,90],[62,17,42],[150,8,18],[230,4,8.5]]) many(count,()=>{
  const p=spot(), w=least+(most-least)*rng()**1.7, l=w*(.6+.75*rng()), t=Math.min(w,46)*(.5+.55*rng())
  if(rng()<.6) {
    const q=wall(p,t*rng()*.7+1,170)
    if(!q) return
    const y=p[1]+(rng()<.55 ? t*.5-.3 : t*(.5+rng())), bite=w*(.12+.5*rng())
    const x=q.x+q.a*(bite-w/2), z=q.z+q.b*(bite-w/2)
    if(!clear(x,y,z,w*.8)) return
    block(true,[x,y,z],q.a ? [w/2,t/2,l/2] : [l/2,t/2,w/2],.4+2*rng(),plumb())
    return true
  }
  const q=edge(p,120), y=p[1]-t/2+rng()*t*.24
  if(!q || !clear(q.x,y,q.z,w*.8)) return
  const bite=w*(.02+.4*rng())
  block(true,[q.x+q.a*(w/2-bite),y,q.z+q.b*(w/2-bite)],q.a ? [w/2,t/2+1,l/2] : [l/2,t/2+1,w/2],.4+2*rng(),plumb())
  return true
})
// Undercuts, low and black.
many(30,()=>{
  const p=spot(), q=wall(p,2,130), w=16+rng()*46, t=4+rng()*9, l=9+rng()*16
  if(!q || !clear(q.x,p[1],q.z,w*.6)) return
  block(true,[q.x+q.a*(l*.42),p[1]+t/2-.4,q.z+q.b*(l*.42)],q.a ? [l,t/2,w/2] : [w/2,t/2,l],.7,plumb())
  return true
})
// A block already freed on three sides. The wedge slots stand open behind it.
box(true,[-259,-104,-83],[-253,20,-20],.6)
box(true,[-262,-104,-92],[-194,20,-85.5],.6)
box(true,[-256,-107,-88],[-198,-101,-62],.8)

// The stair of the quarrymen. Every step is taller than a man, and it breaks off.
export const stair={lo:[-214,-112,-24] as Vec3,hi:[-40,4,10] as Vec3}
for(let i=0;i<30;i++) {
  if(i===17 || i===18 || i===24) continue
  const x=-46-i*5.3, y=-3.4-i*3.15, worn=(rng()-.5)*.5
  const w=17+3*rng()-(i>20 ? (i-20)*1.1 : 0)
  box(false,[x-5.9,y-(i>18 ? 26 : 150),join-w],[x+.4,y+worn,join+6],.5,turned((rng()-.5)*.03,(rng()-.5)*.02,(rng()-.5)*.035))
}
for(let i=0;i<17;i++) {
  const x=-640+i*8.4, y=-62-i*5.1
  if(i===11) continue
  box(false,[x-.5,y-70,-226],[x+9.2,y+(rng()-.5)*.8,-192-4*rng()],.8,turned((rng()-.5)*.04,0,(rng()-.5)*.03))
}

// Broken corners, and under them what fell.
const fallen:Vec3[]=[]
many(560,()=>{
  const p=spot(), q=edge(p,150)
  const s=1.6+rng()**2.4*10
  if(!q || !clear(q.x,p[1],q.z,s)) return
  block(true,[q.x+q.a*s*.55,p[1]+s*.24,q.z+q.b*s*.55],[s*(.6+rng()*.6),s*(.5+.6*rng()),s*(.7+rng())],.5+rng(),
    turned(rng()*6.3,(rng()-.5)*1.3,(rng()-.5)*1.3))
  const u=q.x+q.a*(3+s), v=q.z+q.b*(3+s), y=sink(u,v)
  if(y>-360 && y<p[1]-5) fallen.push([u,y,v])
  return true
})
for(const [i,[x,y,z]] of fallen.entries()) if(i%5<3 && clear(x,y,z,9)) {
  const r=4+rng()**1.7*15
  heap(x,y-.7,z,r,r*(.42+.2*rng()))
}
many(230,()=>{
  const p=spot(), q=wall(p,3.5,90)
  if(!q || !clear(q.x,p[1],q.z,24)) return
  const y=sink(q.x-q.a*2.4,q.z-q.b*2.4), r=5+rng()**1.6*24
  if(y<-340 || y>p[1]+4) return
  heap(q.x+q.a*r*.15,y-.8,q.z+q.b*r*.15,r,r*(.44+.24*rng()))
  return true
})
// Blocks as large as houses, wedged where they came to rest.
const houses:Vec3[]=[[-74,0,-30],[-120,0,-24],[-228,0,-36],[-150,0,-140],[-320,0,-120],[-60,0,-120],[-46,0,-300],[-58,0,-560]]
many(66,()=>{
  const p=houses.length ? houses.pop()! : fallen.length ? fallen.splice(Math.floor(rng()*fallen.length),1)[0] : spot()
  const s=2.6+rng()**1.5*11, y=sink(p[0],p[2])
  if(y<-340 || !clear(p[0],y,p[2],s*1.4)) return
  block(false,[p[0],y+s*(.35+.3*rng()),p[2]],[s*(.8+.5*rng()),s*(.55+.35*rng()),s*(.7+.6*rng())],.5,
    turned(rng()*6.3,(rng()-.5)*.8,(rng()-.5)*.8))
  return true
})
// The hill of the map stands close behind the cliffs. No cut may reach it.
function swells(x:number,y:number,z:number,r:number) {
  let top=-Infinity
  for(let a=-r;a<=r;a+=r/2) for(let b=-r;b<=r;b+=r/2) top=Math.max(top,ground(x+a,z+b))
  return top>y-.6
}
// Great squares in the cliffs of the path, above the reach of a rider.
for(let z=end+40;z<gate-60;z+=9+rng()*22) {
  const side=z<join+6 || rng()<.5 ? 1 : -1, w=3+rng()**1.6*13, t=w*(.6+.6*rng()), y=height(z)+4.6+t/2+rng()**1.7*22
  const bend=Math.atan((axis(z+1)-axis(z-1))*.5), deep=1.2+rng()*w*.4
  const off=width(z,side)+cliff(y-height(z),z), s=Math.hypot(1,Math.tan(bend))
  if(swells(axis(z)+side*(off+deep*s*.5),y-t/2,z,Math.max(w/2,deep/2)+1+9*(1-tight(z)))) continue
  block(true,[axis(z)+side*(off+(deep-4)*s),y,z],[4,t/2,w/2],.35+rng(),turned(bend+(rng()-.5)*.08,0,(rng()-.5)*.05))
}
for(let z=end+30;z<gate-50;z+=5+rng()*13) {
  const side=z<join+6 || rng()<.5 ? 1 : -1, s=1+rng()**2*5, y=height(z)+5+s+rng()*30
  const x=axis(z)+side*(width(z,side)+cliff(y-height(z),z))
  if(swells(x,y-s*1.2,z,s*1.2+9*(1-tight(z)))) continue
  block(true,[x,y,z],[s*(.5+rng()),s*(.6+rng()),s],.4,turned(rng()*6,rng()-.5,rng()-.5))
}
export { grid,relief,rng }
