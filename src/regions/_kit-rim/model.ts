import { Matrix4, Vector3 } from 'three'
import type { Bake, BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { at, base, Body, origin, pose, repeat, show, skyline, solid, Stone,
  type Frame, type P } from '../_kit-baharna/stone.ts'
import { pi, sides } from './plan.ts'

export { at, origin, pose, solid, type Frame, type P }
export const inputs=['src/regions/_kit-rim/*.ts','src/regions/_kit-baharna/stone.ts','src/regions/_kit-basalt/carving.ts','src/flora/*.ts']
export const frame=(f:Frame,x:number,y:number,z:number,yaw=0):Frame=>{
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return (a,b,d)=>f(x+c*a+s*d,y+b,z-s*a+c*d)
}
export const matrix=(f:Frame)=>{
  const o=new Vector3(...f(0,0,0))
  const axis=(p:P)=>new Vector3(...p).sub(o)
  return new Matrix4().makeBasis(axis(f(1,0,0)),axis(f(0,1,0)),axis(f(0,0,1))).setPosition(o)
}

export class Form extends Stone {
  // Cut all twelve edges, including the short returns on a door reveal.
  block(c:number,x:number,y:number,z:number,w:number,h:number,d:number,f=origin,b=.065) {
    const e=Math.min(b,w*.28,h*.28,d*.28)
    const ring=(v:number)=>{
      const a=w/2,k=d/2
      return [[e-a,k],[a-e,k],[a,k-e],[a,e-k],[a-e,-k],[e-a,-k],[-a,e-k],[-a,k-e]]
        .map(([u,t])=>f(x+u,y+v,z+t))
    }
    const lo=ring(e),hi=ring(h-e)
    this.band(c,lo,hi,false)
    for(const top of [false,true]) {
      const a=w/2-e,k=d/2-e
      const rim=[[-a,k],[a,k],[a,-k],[-a,-k]].map(([u,t])=>f(x+u,top?y+h:y,z+t))
      const r=top?hi:lo
      this.face(c,top?rim:rim.slice().reverse())
      for(let i=0;i<4;i++) {
        const j=(i+1)%4
        const q=[r[i*2],r[i*2+1],rim[j],rim[i]],t=[r[i*2+1],r[j*2],rim[j]]
        this.face(c,top?q:q.reverse())
        this.face(c,top?t:t.reverse())
      }
    }
  }
  // A return profile, including the inner wall. Do not cap the bore.
  hollow(c:number,x:number,z:number,rings:number[][],n:number,f=origin) {
    const row=([h,r]:number[])=>Array.from({length:n},(_,i)=>f(x+r*Math.sin(2*pi*i/n),h,z+r*Math.cos(2*pi*i/n)))
    let last=row(rings[0])
    for(const step of rings.slice(1)) {
      const next=row(step)
      this.band(c,last,next,false)
      last=next
    }
  }
  cable(c:number,a:P,b:P,sag:number,r:number,n=8) {
    let p=a
    for(let i=1;i<=n;i++) {
      const t=i/n
      const q:P=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])-4*t*(1-t)*sag,a[2]+t*(b[2]-a[2])]
      this.rod(c,p,q,r,5)
      p=q
    }
  }
}

export class Works {
  ctx:BakeContext
  rng:()=>number
  sky=new Form()
  body=new Body()
  forms=new Map<string,Form>()
  copies=new Map<string,{part:Form; poses:Matrix4[]}>()
  constructor(ctx:BakeContext) {
    this.ctx=ctx
    this.rng=random(ctx.site.id)
  }
  part(name:string) {
    if(!this.forms.has(name)) this.forms.set(name,new Form())
    return this.forms.get(name)!
  }
  put(name:string,m:Matrix4,draw:(p:Form)=>void) {
    if(!this.copies.has(name)) {
      const part=new Form()
      draw(part)
      this.copies.set(name,{part,poses:[]})
    }
    this.copies.get(name)!.poses.push(m)
  }
  effect(name:string,part:Form,p:P=base) {show(this.ctx,name,part,p)}
  floor(name:string,c:number,x:number,y:number,z:number,w:number,h:number,d:number,f=origin) {
    this.part(name).block(c,x,y,z,w,h,d,f)
    solid(this.body,x,y,z,w,h,d,f)
  }
  finish() {
    for(const [name,part] of this.forms)
      this.ctx.mesh({name,geometry:part.geometry(),position:base,ink:0,tone:1})
    for(const [name,{part,poses}] of this.copies) repeat(this.ctx,name,part,poses)
    skyline(this.ctx,this.sky)
    this.ctx.collider('body',this.body.geometry())
  }
}
export const build=(draw:(w:Works)=>void):Bake=>async ctx=>{
  const w=new Works(ctx)
  draw(w)
  w.finish()
}

// A broken bed, a projecting lip and a worn upper face. The same cut continues into the talus.
export function crag(w:Works,name:string,c:number,i:number,m:Matrix4) {
  w.put(name+'-'+i,m,p=>{
    const rng=random(name+i),n=11
    const edge=Array.from({length:n},()=>.78+.35*rng())
    let last:P[]=[]
    const shift=.19+rng()*.28
    for(const [y,s] of [[-.65,.93],[.06,1.1],[.38,.99],[.43,.91],[.51,1],[.77,.9],[.91,.74],[1,.51]]) {
      const row=edge.map((r,k):P=>{
        const a=k*2*pi/n
        const b=r*s*(.95+.1*rng()),x=b*Math.sin(a),z=b*Math.cos(a)
        return [x+shift*y,y-.19*x+.07*z+.03*rng(),z*.76]
      })
      if(last.length) {
        for(let j=0;j<n;j++) {
          const k=(j+1)%n
          p.face(c,[last[j],last[k],row[k]])
          p.face(c,[last[j],row[k],row[j]])
        }
      } else for(let j=0;j<n;j++) p.face(c,[row[(j+1)%n],row[j],[-.65*shift,-.75,0]])
      last=row
    }
    for(let j=0;j<n;j++) p.face(c,[last[j],last[(j+1)%n],[shift,1.06,0]])
  })
}

export function outcrops(w:Works,name:string,c:number,level:(x:number,z:number)=>number,clumps:number[][]) {
  for(const [i,[x,z,size]] of clumps.entries()) {
    const r=w.rng
    const a=r()*pi*2
    crag(w,name,c,i%10,pose(x,level(x,z)-.18*size,z,a,size,(.8+r()*.62)*size,size))
    if(size>1) solid(w.body,x,level(x,z)-size*.5,z,1.38*size,1.1*size,size)
    for(const s of sides) for(let j=0;j<3;j++) {
      const b=a+j*.85*s+r(),d=size*(1.1+.7*r()),k=Math.min(size*.46,.22+.41*r())/(1+j*.7)
      const u=x+d*Math.cos(b),v=z+d*Math.sin(b)
      crag(w,name,c,(i+j)%10,pose(u,level(u,v)-.12*k,v,b,k,k*.66,k))
    }
  }
}
