import { Matrix4, Vector3 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { drop, pebbles, pick, scatter, seat, stones, type Bed } from '../_kit-rock/rocks.ts'
import { at, base, pose, repeat, skyline, Stone, type Frame, type P } from '../_kit-baharna/stone.ts'

export { at, base, pose, repeat, skyline, type P }
export { Body, solid } from '../_kit-baharna/stone.ts'
export const inputs=['src/regions/pnath/{plan,relief,crag}.ts','src/regions/_kit-rock/rocks.ts','src/regions/_kit-baharna/stone.ts','src/regions/_kit-basalt/carving.ts']
export const tau=2*Math.PI
const {sin,cos}=Math
const identity=at(0,0,0)
const vector=(p:P)=>new Vector3(...p)
const distance=(a:P,b:P)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export type Profile=readonly (readonly [height:number,radius:number])[]

export class Relief extends Stone {
  // Metres to one unit of the packed model, as given to instances.
  unit=1
  // One seam under a roll. Course lengths follow the surface, including the return at a lip.
  grid(w:number,h:number,point:(u:number,v:number,i:number,j:number)=>P,
      tone:number|((u:number,v:number)=>number)=1,ink=0) {
    const start=this.xyz.length/3,first=this.indices.length
    let row:P[]=[],rise=0
    for(let j=0;j<=h;j++){
      const last=row,v=j/h
      row=Array.from({length:w+1},(_,i)=>point(i/w,v,i,j))
      if(j) rise+=row.reduce((sum,p,i)=>sum+distance(p,last[i]),0)/(w+1)
      let run=0
      for(let i=0;i<=w;i++){
        const p=row[i],k=this.xyz.length/3
        if(i) run+=distance(p,row[i-1])
        this.xyz.push(...p)
        this.chart.push(run,rise)
        this.ink.push(ink,typeof tone==='number'?tone:tone(i/w,v))
        this.colour.push(1,1,1)
        this.uv.push(run,rise)
        if(i && j) this.indices.push(k-w-2,k-w-1,k,k-w-2,k,k-1)
      }
    }
    const a=new Vector3(),b=new Vector3(),n=new Vector3()
    for(let j=0;j<=h;j++) for(let i=0;i<=w;i++){
      const k=start+j*(w+1)+i
      const delta=(lo:number,hi:number)=>a.fromArray(this.xyz,3*hi).sub(b.fromArray(this.xyz,3*lo)).normalize()
      const u=delta(i?k-1:k,i<w?k+1:k)
      this.flow.push(...u,0)
      n.copy(u).cross(delta(j?k-w-1:k,j<h?k+w+1:k)).normalize()
      this.normal.push(...n)
    }
    this.upright(first)
  }

  // Across a sharp break the mean of the neighbours can look into the stone.
  // Such a face gets corners of its own.
  private upright(first:number) {
    const p=[0,1,2].map(()=>new Vector3()),n=new Vector3(),e=new Vector3(),m=new Vector3()
    for(let i=first;i<this.indices.length;i+=3) {
      const k=this.indices.slice(i,i+3)
      // Judge it as it will lie on the packed lattice.
      k.forEach((q,j)=>p[j].fromArray(this.xyz,3*q).multiplyScalar(512/this.unit).round())
      n.copy(p[1]).sub(p[0]).cross(e.copy(p[2]).sub(p[0])).normalize()
      if(!(n.lengthSq()>.5) || k.every(q=>m.fromArray(this.normal,3*q).dot(n)>.02)) continue
      for(const [j,q] of k.entries()) {
        this.indices[i+j]=this.xyz.length/3
        for(const [list,size] of [[this.xyz,3],[this.chart,2],[this.ink,2],[this.colour,3],[this.uv,2],[this.flow,4]] as const)
          list.push(...list.slice(size*q,size*q+size))
        this.normal.push(...n)
      }
    }
  }

  turn(profile:Profile,n:number,tone:number,f=identity,angle=Math.PI) {
    this.grid(n,profile.length-1,(u,_v,_i,j)=>{
      const [y,r]=profile[j],a=(2*u-1)*angle
      return f(sin(a)*r,y,cos(a)*r)
    },tone)
  }

  // A parallel frame keeps the section from twisting at the haunches of an arch.
  tube(points:P[],r:number|readonly number[],sides:number,tone=1,ink=0) {
    const axis=vector(points[1]).sub(vector(points[0])).normalize()
    const along=Math.abs(axis.y)<.9?new Vector3(0,1,0):new Vector3(1,0,0)
    const across=new Vector3(),p=new Vector3()
    this.grid(sides,points.length-1,(u,_v,i,j)=>{
      if(!i) {
        axis.copy(vector(points[Math.min(points.length-1,j+1)])).sub(vector(points[Math.max(0,j-1)])).normalize()
        along.projectOnPlane(axis).normalize()
        across.crossVectors(axis,along)
      }
      const d=typeof r==='number'?r:r[j]
      return p.set(...points[j]).addScaledVector(along,d*cos(u*tau)).addScaledVector(across,d*sin(u*tau)).toArray()
    },tone,ink)
  }

  bulb(x:number,y:number,z:number,w:number,h:number,d:number,n=10,tone=1,f=identity,ink=0) {
    this.grid(n,Math.ceil(n*.65),(u,v)=>{
      const a=u*tau,t=(v-.5)*2.8
      return f(x+w*cos(t)*sin(a),y+h*sin(t),z+d*cos(t)*cos(a))
    },tone,ink)
  }

  block(x:number,y:number,z:number,w:number,h:number,d:number,b:number,tone=1,f:Frame=identity,ink=0) {
    const ring=(dy:number,inset:number)=>{
      const l=w/2-inset,t=d/2-inset,c=b-inset*.55
      return [[-l+c,t],[l-c,t],[l,t-c],[l,-t+c],[l-c,-t],[-l+c,-t],[-l,-t+c],[-l,t-c]]
        .map(([u,v])=>f(x+u,y+dy,z+v))
    }
    const rows=[ring(0,b),ring(b,0),ring(h-b,0),ring(h,b)]
    const start=this.ink.length
    const shade=[0xffffff,0,tone] as const
    this.face(shade,rows[0].slice().reverse())
    for(let i=1;i<4;i++) this.band(shade,rows[i-1],rows[i],false)
    this.face(shade,rows[3])
    for(let i=start;i<this.ink.length;i+=2) this.ink[i]=ink
  }

  rock(seed:number,n=18,w=1,h=1,d=1,f=identity,tone=.82) {
    const fold=(t:number)=>Math.sign(t)*Math.abs(t)**.57
    this.grid(n,Math.ceil(n*.77),(u,v)=>{
      const a=tau*u,s=(v-.5)*3.03
      const stratum=sin(19*v+seed+sin(a+seed)*.9)
      const size=fold(cos(s))*(.93+.108*sin(3*a+seed)+.05*sin(7*a-seed+v)+.034*stratum)
      return f(w*(size*fold(sin(a))+.24*v*sin(seed)),h*(fold(sin(s))+.08*sin(a+seed)+.036*sin(4*a+seed+2*v)),
        d*(size*fold(cos(a))+.21*v*cos(seed)))
    },tone)
  }

  emit(ctx:BakeContext,name:string,position:P=base) {
    ctx.mesh({name,geometry:this.geometry(),position,ink:0,tone:1})
  }

  // Large forms stay within one quantisation box and retain metre charts.
  instances(ctx:BakeContext,name:string,places:Matrix4[],scale=1,cellSize=128) {
    const geometry=this.geometry().scale(1/scale,1/scale,1/scale)
    ctx.mesh({name,geometry,position:base,ink:0,tone:1},{repeated:true,cellSize})
    const factor=new Vector3(scale,scale,scale)
    ctx.place(name,places.map(m=>m.clone().scale(factor)))
  }
}

// A few stones and their chips round every given place, as wide as its scale.
export function scree(ctx:BakeContext,locations:Matrix4[]) {
  const bed:Bed={},rng=random(ctx.site.id+' scree')
  for(const {elements:m} of locations) {
    const size=Math.hypot(m[0],m[2])
    for(let i=0;i<8;i++) {
      const a=2.4*i+rng(),d=size*(.12+.3*i*rng()),name=pick(i<2?stones:pebbles,rng)
      drop(bed,name,seat(name,m[12]+d*sin(a),m[13]+.08,m[14]+d*cos(a),size*(i?i<2?.22:.05+.08*rng():.42),rng))
    }
  }
  scatter(ctx,bed,{prefix:'scree-',cellSize:48,solid:99})
}

// The bed of a fire that has burnt long: coals heaped up, glowing where they lie deepest.
export function embers(ctx:BakeContext,spots:readonly (readonly [x:number,y:number,z:number,r:number])[]) {
  const s=new Relief(),bed:Bed={},rng=random(ctx.site.id+' embers')
  for(const [x,y,z,r] of spots) {
    s.grid(22,7,(u,v)=>{
      const a=u*tau,k=r*(1-v)*(1+.13*sin(5*a+x)+.08*sin(11*a+z)),h=r*(.30*v**.7+.045*sin(9*a+13*v)*sin(17*v+x))
      return [x+k*sin(a),y-.05+h,z+k*cos(a)]
    },(_u,v)=>.18+.82*v)
    for(let i=0;i<13;i++) {
      const a=i*tau/13+.3*rng(),d=r*(1.02+.32*rng()),name=pick(i%3?stones:pebbles,rng)
      drop(bed,name,seat(name,x+d*sin(a),y,z+d*cos(a),r*(i%3?.17+.12*rng():.08),rng))
    }
  }
  s.emit(ctx,'lava-embers')
  scatter(ctx,bed,{prefix:'hearth-',cellSize:96,solid:99})
}
