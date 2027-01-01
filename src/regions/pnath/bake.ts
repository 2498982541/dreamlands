import { patches } from './lay.ts'
import type { Bake, BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { at, base, Body, pose, Relief, skyline, solid, tau, type P } from './relief.ts'
import { ladder } from './ladder.ts'
import { crag } from './crag.ts'
import { bones } from './plan.ts'

export { inputs } from './relief.ts'
const {sin,cos}=Math

function skull(s:Relief,x:number,z:number,size:number,angle:number,near:boolean) {
  const f=at(x,size*.105,z,angle)
  const p=(a:number,b:number,c:number)=>f(a*size,b*size,c*size)
  // Sink the orbital roof into the cranium and carry the cheek out past it.
  s.grid(near?20:8,near?12:5,(u,v)=>{
    const a=(u-.5)*tau,b=(v-.5)*2.91,h=sin(b)
    const w=sin(a)*cos(b),d=cos(a)*cos(b)
    const eye=Math.exp(-((Math.abs(w)-.43)**2+1.25*(h+.1)**2)*13)
    return p(.151*w*(1+Math.min(h,0)*.33),.17*h,d*(d>0?.131-.065*eye:.177))
  })
  s.bulb(0,-size*.105,size*.086,.092*size,.063*size,.062*size,near?9:5,.78,f)
  if(!near) return
  for(const hand of [-1,1]){
    s.bulb(.065*hand*size,-.014*size,.099*size,.047*size,.048*size,.019*size,8,.035,f)
    s.tube([p(.01*hand,.03,.139),p(.06*hand,.055,.133),p(.114*hand,.024,.091),
      p(.128*hand,-.043,.073),p(.085*hand,-.07,.123)],[.02,.023,.016,.019,.025].map(t=>t*size),6)
    for(let k=0;k<3;k++) s.bulb(hand*(.011+k*.023)*size,-.158*size,(.14-.006*k)*size,
      .014*size,.021*size,.017*size,5,.96,f)
  }
  s.tube([p(0,-.03,.132),p(0,-.093,.15)],[.01*size,.031*size],6,.06)
}

function cage(s:Relief,x:number,z:number,size:number,a:number,near:boolean) {
  const f=at(x,.057*size,z,a)
  const count=near?8:5
  for(let i=0;i<count;i++) {
    const v=i/(count-1),w=size*(.142+.126*sin(Math.PI*v*.88))
    const path=Array.from({length:near?13:7},(_,j)=>{
      const t=(j/(near?12:6)-.5)*3.98
      return f(w*sin(t),w*.87*cos(t),size*(v*.56-.28-.07*cos(t)))
    })
    s.tube(near&&i%4===1?path.slice(0,-Math.floor(3+4*Math.abs(sin(i+x*9)))):path,size*(near?.021:.028),near?size>1.6?12:7:3)
  }
  s.tube([f(0,.105*size,-.38*size),f(0,.217*size,-.056*size),f(0,.165*size,.26*size)],
    .048*size,near?7:4,.73)
}

function scatter(near:boolean) {
  const s=new Relief(),rng=random('bones of the waking world')
  const signed=()=>rng()-.5
  for(let i=0;i<86;i++){
    const x=6*signed(),z=6*signed(),scale=.65+1.19*rng(),f=at(x,.047*scale,z,rng()*tau)
    const tilt=signed()*.157
    const path=(v:number):P=>f(scale*.034*sin(5*v),tilt*v+.024*sin(6*v),v*scale*.64)
    // A third of them are snapped, and one looks into the hollow of the shaft.
    const cut=i%3===0?.10+.22*rng():.5
    const t=(near?[-.53,-.5,-.44,-.27,.12,.36,.47,.5]:[-.5,-.24,.36,.5]).filter(v=>v<cut)
    const all=near?[.031,.068,.064,.036,.029,.035,.066,.041]:[.06,.03,.033,.062]
    const r=all.slice(0,t.length)
    if(cut<.5) { t.push(cut,cut-.03,cut-.09); r.push(.033,.017,.012) }
    s.tube(t.map(path),r.map((d,k)=>d*scale*(near&&cut<.5&&k===t.length-3?1+.25*signed():1)),near?9:4,.62+.38*rng())
  }
  for(let i=0;i<11;i++) skull(s,6*signed(),6*signed(),.72+rng()*1.05,rng()*tau,near)
  for(let i=0;i<8;i++) cage(s,6*signed(),6*signed(),.82+rng()*(i===1?2.65:.78),rng()*tau,near)
  return s
}

function moving(ctx:BakeContext,name:string,s:Relief) {
  ctx.mesh({name,geometry:s.geometry(),position:base,ink:1,tone:1},{repeated:true,authored:true})
  ctx.place(name,name==='bone-floor' || name==='giant-bones'?[pose(0,0,0)]:patches.map(([x,z,a])=>pose(x,0,z,a)))
}
export const bake:Bake=async ctx=>{
  const floor=new Relief(),outline=new Relief(),shower=new Relief()
  floor.grid(150,150,(u,v)=>[168*(u-.5),.016,48-150*v],.10)
  moving(ctx,'bone-floor',floor)
  moving(ctx,'ivory',scatter(true))
  moving(ctx,'weathered-bones',scatter(false))
  const bank=new Relief()
  const rng=random('the refuse of all the world')
  for(let i=0;i<19;i++){
    const z=5-i*2.1,size=1.71+rng()*2.08
    const x=(i%4?1:-1)*(2.16+rng()*3.74)
    skull(bank,x,z,size,-Math.sign(x)*rng()*1.76,true)
    if(i%2) cage(bank,x+1.3,z+.5,1.8+rng()*2.76,rng()*3,true)
  }
  moving(ctx,'giant-bones',bank)
  ladder(ctx,false)
  const body=new Body()
  for(let i=0;i<10;i++){
    const s=new Relief(),blocks=[]
    crag({seed:'foot of the crag '+i,r:8.8,low:-9,high:78,top:.62,sheer:1.5,beds:15,sides:5+i%3,flat:.8,lean:[.01*(i%3-1),-.02]}).build(s,26)
    for(let j=-1;j<=1;j++){
      const x=(i-4.5)*8.4+84*j,z=-58+7*sin(i*2.7+j)
      blocks.push(pose(x,0,z,.06*i,1,1+.32*cos(i*2+j),1))
      solid(body,x,-6,z,10,53,8)
    }
    s.instances(ctx,'crag-root-'+i,blocks,1,256)
  }
  ctx.collider('crag',body.geometry())
  skull(shower,0,0,.97,3,true)
  shower.emit(ctx,'falling-skull')
  outline.grid(24,22,(u,v)=>{
    const x=116*(u-.5),z=52-110*v
    return [x,bones(x,z),z]
  },.42)
  skyline(ctx,outline)
}
