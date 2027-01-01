import type { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { Stone, pose, type P } from '../_kit-oukranos/stone.ts'
import { tau, sides } from '../_kit-west/plan.ts'

export { Body, pose, seat, type P } from '../_kit-oukranos/stone.ts'
export { tau, sides, polar } from '../_kit-west/plan.ts'
export { horizon, emit } from '../_kit-coast/form.ts'
export const inputs=['src/regions/_kit-onyx/*.ts','src/regions/_kit-west/*.ts','src/regions/_kit-coast/form.ts',
  'src/regions/_kit-oukranos/stone.ts']
export const wall=0xd1d5de, trim=0xfffcfa, ink=0x737481, shadow=0x323441
export const gold=0xffc359, light=0xffea9a, inlaid=0xfef8e8, glass=0x141220, amber=0xff9941
export const flag=0x90939f, rough=0xc6c6c9, basalt=0xacb1be, timber=0xc49a7a, silk=0x9c5066, ivory=0xb0acba
const alloys=new Map([ [gold,1],[light,1],[inlaid,2],[glass,3],[amber,3],[flag,4],[rough,5],[basalt,6],
  [timber,7],[silk,8],[ivory,9],[0x498a9c,3],[0x7bffef,3],[0xb9ede9,3],[0xe9edf4,3],[0x340e26,3] ])
const {sin,cos,PI,hypot}=Math
export type Pt=[number,number]
type Width=number|((t:number)=>number)
type Warp=(x:number,y:number,z:number)=>P
const flat:Warp=(x,y,z)=>[x,y,z]
export const range=<T>(n:number,f:(i:number)=>T)=>Array.from({length:n},(_,i)=>f(i))
export function curve(a:Pt,b:Pt,c:Pt,d:Pt,n:number):Pt[] {
  return range(n+1,i=>{
    const t=i/n,u=1-t
    const at=(j:number)=>u**3*a[j]+3*u*u*t*b[j]+3*u*t*t*c[j]+t**3*d[j]
    return [at(0),at(1)]
  })
}

export class Onyx extends Stone {
  level:number
  constructor(level=0) { super('Inganok'); this.level=level }
  override patch(...a:Parameters<Stone['patch']>) {
    const k=typeof a[0]==='number'?alloys.get(a[0]):undefined
    if(k) this.inlay(k,()=>super.patch(...a))
    else super.patch(...a)
  }

  // A fillet has two facets. The ridge follows the reflected sky around a turn.
  line(path:Pt[],z:number,width:Width,c=gold,warp:Warp=flat,flip=false) {
    const n=path.length-1
    this.patch(c,2,n,(u,v)=>{
      const i=Math.round(v*n),[x,y]=path[i]
      const [x0,y0]=path[Math.max(0,i-1)],[x1,y1]=path[Math.min(n,i+1)]
      const w=Math.max(.016,typeof width==='number'?width:width(v))
      const f=(.5-u)*w*(flip?-1:1)/hypot(x1-x0,y1-y0)
      return warp(x+(y0-y1)*f,y+(x1-x0)*f,z+(u===.5?w*.42:0))
    },.79)
  }
  bow(a:Pt,b:Pt,c:Pt,d:Pt,z:number,w:Width,warp:Warp=flat,n=6,colour=gold,flip=false) {
    this.line(curve(a,b,c,d,n),z,w,colour,warp,flip)
  }
  leaf(x:number,y:number,dx:number,dy:number,z:number,w:number,warp:Warp=flat,c=gold) {
    this.line(range(5,i=>[x+dx*i/4,y+dy*i/4]),z,t=>w*(.03+sin(t*PI)**.86),c,warp)
  }
  flower(x:number,y:number,z:number,r:number,n=8,warp:Warp=flat) {
    for(let j=0;j<n;j++) {
      const a=tau*j/n,dx=r*sin(a),dy=r*cos(a)
      this.leaf(x,y,dx,dy,z,.43*r,warp,j%2?light:gold)
      if(!this.level) for(const s of sides)
        this.bow([x,y],[x+.32*dx-s*.38*dy,y+.32*dy+s*.38*dx],[x+.72*dx-s*.25*dy,y+.72*dy+s*.25*dx],[x+dx,y+dy],z+.018,r*.079,warp,5)
    }
    this.oval(light,...warp(x,y,z+.1*r),r*.21,r*.21,r*.15,7)
  }
  lotus(x:number,y:number,z:number,r:number,warp:Warp=flat) {
    this.leaf(x,y,0,r,z,.32*r,warp,light)
    for(const s of sides) {
      this.bow([x,y],[x-s*r*.02,y+r*.3],[x+s*r*.48,y+r*.29],[x+s*r*.5,y+r*.63],z,t=>r*(.017+.145*sin(PI*t)),warp)
      this.bow([x,y],[x+s*r*.15,y+r*.43],[x+s*r*.93,y-r*.09],[x+s*r*.81,y+r*.43],z,t=>r*(.025+.088*sin(t*PI)),warp)
    }
  }
  scroll(x:number,y:number,z:number,r:number,warp:Warp=flat) {
    for(const s of sides) {
      const a=s*r
      this.bow([x,y],[x+.02*a,y+.47*r],[x+.98*a,y+.34*r],[x+.94*a,y+.79*r],z,.095*r,warp)
      this.bow([x+.94*a,y+.79*r],[x+.92*a,y+1.22*r],[x+.29*a,y+1.05*r],[x+.53*a,y+.71*r],z,t=>r*(.074+.065*t),warp)
      this.leaf(x+.52*a,y+.69*r,.19*a,.14*r,z,.16*r,warp)
      this.bow([x+.25*a,y+.3*r],[x+.28*a,y+.73*r],[x-.02*a,y+.99*r],[x,y+1.36*r],z,t=>r*(.01+.145*sin(PI*t)),warp)
      this.leaf(x+.52*a,y+.41*r,.45*a,-.22*r,z,.142*r,warp)
    }
  }
  tree(x:number,y:number,z:number,w:number,h:number,rich=true) {
    const n=rich?3:2,step=(h-w)/n
    this.line([[x,y],[x,y+n*step]],z,w*.105,light)
    for(let j=0;j<n;j++) {
      const b=y+step*j
      if(rich) this.scroll(x,b,z,w*.94)
      else this.lotus(x,b,z,w*1.12)
      if(!this.level) for(const s of sides) {
        this.bow([x,b],[x+s*.63*w,b+.54*step],[x+s*w,b+.24*step],[x+s*w,b+step],z-.044,.058*w,flat,4)
        this.bow([x,b+step],[x+s*.48*w,b+.5*step],[x+s*w,b+.59*step],[x+s*w,b],z-.056,.058*w,flat,4)
      }
    }
    this.lotus(x,y+n*step,z,w)
  }

  panel(c:number,x:number,y:number,z:number,w:number,h:number) {
    this.face(c,[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z])
  }
  // An ogee in section as well as elevation, with a separate chart on each arris.
  reveal(r:number,sy:number,h:number,n:number,profile:number[][]) {
    const ring=(d:number,z:number)=>{
      const path=arch(r+d,sy,h+d*1.18,n)
      if(sy>0) {path.unshift([-r-d,0]);path.push([r+d,0])}
      return path.map(([x,y]):P=>[x,y,z])
    }
    let a=ring(profile[0][0],profile[0][1])
    for(const [d,z,c] of profile.slice(1)) {
      const b=ring(d,z)
      this.patch(c,a.length-1,1,(u,v)=>(v?b:a)[Math.round(u*(a.length-1))],.53)
      a=b
    }
  }
  tympanum(c:number,z:number,w:number,r:number,sy:number,h:number,top:number,n:number) {
    const arc=arch(r,sy,h,n)
    this.patch(c,2*n,1,(u,v)=>{
      const [x,y]=arc[Math.round(u*2*n)]
      return [x,v?top:y,z]
    })
    for(const s of sides) this.panel(c,s*(w+2*r)/4,0,z,w/2-r,top)
  }
  lancet(c:number,x:number,y:number,z:number,r:number,sy:number,h:number,n=4) {
    const arc=arch(r,sy,h,n)
    this.patch(c,n*2,1,(u,v)=>{
      const [a,b]=arc[Math.round(u*2*n)]
      return [x+a,y+(v?b:0),z]
    })
  }
  ring(c:number,x:number,y:number,z:number,r:number,h:number,n=16) {
    this.turn(c,x,z,[[y,r*.85],[y+h*.23,r],[y+h*.79,r],[y+h,r*.85]],n)
  }
  point(x:number,y:number,z:number,k:number) {
    const profile=this.level>1?[[0,.35],[.61,.21],[1,.32],[1.3,.12],[2.48,0]]:
      [[0,.405],[.155,.407],[.226,.257],[.335,.29],[.45,.163],[.587,.131],[.738,.273],[.934,.315],[1.084,.271],[1.259,.119],[1.379,.108],[1.454,.179],[1.52,.11],[2.48,0]]
    this.turn(gold,x,z,profile.map(([v,r])=>[y+k*v,r*k]),this.level?6:12)
  }
  pillar(x:number,y:number,z:number,r:number,h:number) {
    this.at(pose(x,y,z),()=>{
      if(this.level<2) this.column(trim,r,h,this.level?8:14)
      else this.turn(wall,0,0,[[0,r*1.4],[r,r],[h-r,r*.85],[h,r*1.48]],7)
      for(const k of [1.4*r,h-1.22*r]) this.ring(gold,0,k,0,1.24*r,.36*r,10)
      if(!this.level) for(let i=0;i<10;i++) this.at(pose(0,0,0,tau*i/10),()=>{
        this.line([[0,1.6*r],[0,h-2*r]],.96*r,.135*r,gold,(x,y,z)=>[x,y,z*(1-.17*y/h)])
        this.leaf(0,h-1.84*r,0,r*.94,r*1.19,.37*r)
      })
    })
  }
}
export function arch(r:number,sy:number,h:number,n:number):Pt[] {
  const half=curve([-r,sy],[-r,sy+.58*h],[-.31*r,sy+.61*h],[0,sy+h],n)
  return [...half,...half.slice(0,-1).reverse().map(([x,y]):Pt=>[-x,y])]
}

export function copies(ctx:BakeContext,name:string,poses:Matrix4[],build:(m:Onyx)=>void,cellSize=40) {
  const [geometry,...coarse]=range(4,i=>{
    const m=new Onyx(i)
    build(m)
    return m.geometry()
  })
  ctx.mesh({name,geometry,coarse,position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize})
  ctx.place(name,poses)
}
