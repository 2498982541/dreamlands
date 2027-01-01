import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'

export const { sin, cos, PI, hypot, max, min, abs, sqrt, exp, floor, round } = Math
export const tau=2*PI
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export function smooth(a:number,b:number,x:number) {
  const t=max(0,min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
export type Profile=readonly (readonly [height:number,radius:number])[]
export type Frame=(x:number,y:number,out:number)=>Vec3

const a=new Vector3(), b=new Vector3(), c=new Vector3(), n=new Vector3()

// Cut stone as triangles with a chart in metres, U along the courses.
export class Stone {
  xyz:number[]=[]
  normal:number[]=[]
  chart:number[]=[]
  look:number[]=[]
  flow:number[]=[]
  colour:number[]=[]
  ink=0
  tone=1
  tint:Vec3=[1,1,1]
  bend=0
  detail=0
  matrix?:Matrix4

  corner([x,y,z]:Vec3,[nx,ny,nz]:Vec3,u:number,v:number,t:Vec3,tone=this.tone,bend=this.bend) {
    a.set(x,y,z)
    n.set(nx,ny,nz)
    b.set(...t)
    if(this.matrix) {
      a.applyMatrix4(this.matrix)
      n.transformDirection(this.matrix)
      b.transformDirection(this.matrix)
    }
    this.xyz.push(a.x,a.y,a.z)
    this.normal.push(n.x,n.y,n.z)
    this.chart.push(u,v)
    this.look.push(this.ink,max(0,min(1,tone)))
    this.flow.push(b.x,b.y,b.z,bend)
    this.colour.push(...this.tint)
  }

  // Counterclockwise from outside, p to q along the course.
  face(p:Vec3,q:Vec3,r:Vec3,s:Vec3,u=0,v=0,tones?:readonly number[]) {
    a.set(...p)
    const e=b.set(...q).sub(a).clone()
    if(e.lengthSq()<1e-9) e.set(...r).sub(new Vector3(...s))
    const f=c.set(...s).sub(a).clone()
    if(f.lengthSq()<1e-9) f.set(...r).sub(new Vector3(...q))
    const N=e.clone().cross(f)
    if(N.lengthSq()<1e-12) return
    N.normalize()
    e.normalize()
    const up=N.clone().cross(e), t=e.toArray(), m=N.toArray(), o=new Vector3(...p)
    const put=(k:Vec3,i:number)=>{
      const d=new Vector3(...k).sub(o)
      this.corner(k,m,u+d.dot(e),v+d.dot(up),t,tones ? tones[i] : this.tone)
    }
    const area=(x:Vec3,y:Vec3,z:Vec3)=>new Vector3(...y).sub(new Vector3(...x)).cross(new Vector3(...z).sub(new Vector3(...x))).dot(N)>1e-7
    if(area(p,q,r)) { put(p,0); put(q,1); put(r,2) }
    if(area(p,r,s)) { put(p,0); put(r,2); put(s,3) }
  }

  // A bent sheet with smooth normals. U runs along the first index.
  sheet(nu:number,nv:number,at:(u:number,v:number)=>Vec3,flip=false,shade?:(u:number,v:number)=>number,bend?:(u:number,v:number)=>number,scale=1) {
    const p:Vector3[]=[], m:Vector3[]=[], uv:[number,number][]=[]
    const w=nu+1
    for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++) {
      p.push(new Vector3(...at(i/nu,j/nv)))
      m.push(new Vector3())
    }
    for(let j=0;j<nv;j++) for(let i=0;i<nu;i++) {
      const k=j*w+i
      for(const [x,y,z] of [[k,k+1,k+w+1],[k,k+w+1,k+w]]) {
        a.subVectors(p[y],p[x]).cross(b.subVectors(p[z],p[x]))
        for(const q of [x,y,z]) m[q].add(a)
      }
    }
    // A closed ring has no seam.
    for(let j=0;j<=nv;j++) if(p[j*w].distanceToSquared(p[j*w+nu])<1e-8) m[j*w+nu].copy(m[j*w].add(m[j*w+nu]))
    for(const N of m) if(N.lengthSq()>1e-18) N.normalize().multiplyScalar(flip ? -1 : 1)
    else N.set(0,1,0)
    // Lengths along the middle row and column keep the chart true and regular.
    const row=floor(nv*.4)*w
    let U=0
    const us=[0], vs=[0]
    for(let i=1;i<=nu;i++) us.push(U+=max(.001,p[row+i].distanceTo(p[row+i-1])))
    U=0
    const middle=floor(nu/2)
    for(let j=1;j<=nv;j++) vs.push(U+=max(.001,p[j*w+middle].distanceTo(p[(j-1)*w+middle])))
    for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++) uv.push([us[i]*scale,vs[j]*scale])
    const put=(i:number,j:number)=>{
      const k=j*w+i, t=p[j*w+min(nu,i+1)].clone().sub(p[j*w+max(0,i-1)])
      if(t.lengthSq()<1e-10) t.set(1,0,0)
      this.corner(p[k].toArray(),m[k].toArray(),(flip ? -1 : 1)*uv[k][0],uv[k][1],t.normalize().toArray(),
        shade ? shade(i/nu,j/nv) : this.tone,bend ? bend(i/nu,j/nv) : this.bend)
    }
    const tri=(q:[number,number][])=>{
      const [x,y,z]=q.map(([i,j])=>p[j*w+i])
      const N=y.clone().sub(x).cross(z.clone().sub(x))
      if(N.lengthSq()<1e-12) return
      const side=q.reduce((s,[i,j])=>s+m[j*w+i].dot(N),0)
      if(side<=0) return
      for(const [i,j] of q) put(i,j)
    }
    for(let j=0;j<nv;j++) for(let i=0;i<nu;i++) {
      if(flip) { tri([[i,j],[i+1,j+1],[i+1,j]]); tri([[i,j],[i,j+1],[i+1,j+1]]) }
      else { tri([[i,j],[i+1,j],[i+1,j+1]]); tri([[i,j],[i+1,j+1],[i,j+1]]) }
    }
  }

  // Mouldings: every step of the profile keeps its own edge.
  turned(x:number,z:number,sides:number,profile:Profile,{ from=0,to=tau,inward=false,smoothly=true }={}) {
    const s=inward ? -1 : 1
    let v=0
    for(let k=1;k<profile.length;k++) {
      const [y0,r0]=profile[k-1], [y1,r1]=profile[k], l=hypot(y1-y0,r1-r0)
      if(l<1e-6) continue
      const ny=(r0-r1)/l*s, nr=(y1-y0)/l*s
      for(let i=0;i<sides;i++) {
        const p=from+(to-from)*i/sides, q=from+(to-from)*(i+1)/sides, m=(p+q)/2
        const at=(t:number,r:number,y:number):Vec3=>[x+sin(t)*r,y,z+cos(t)*r]
        const N=(t:number):Vec3=>smoothly ? [sin(t)*nr,ny,cos(t)*nr] : [sin(m)*nr,ny,cos(m)*nr]
        const T=(t:number):Vec3=>[cos(t),0,-sin(t)]
        const R=max(r0,r1), quad:[Vec3,Vec3,number,number,Vec3][]=[
          [at(p,r0,y0),N(p),p*R,v,T(p)],[at(q,r0,y0),N(q),q*R,v,T(q)],
          [at(q,r1,y1),N(q),q*R,v+l,T(q)],[at(p,r1,y1),N(p),p*R,v+l,T(p)]]
        const list=inward ? [[0,2,1],[0,3,2]] : [[0,1,2],[0,2,3]]
        for(const f of list) {
          const [d,e,g]=f.map(i=>quad[i][0])
          if(hypot(d[0]-e[0],d[1]-e[1],d[2]-e[2])<1e-6 || hypot(g[0]-e[0],g[1]-e[1],g[2]-e[2])<1e-6 || hypot(g[0]-d[0],g[1]-d[1],g[2]-d[2])<1e-6) continue
          for(const i of f) {
            const [w,m,u,h,t]=quad[i]
            this.corner(w,m,inward ? -u : u,h,t)
          }
        }
      }
      v+=l
    }
  }

  // A squared block with worn arrises. Faces listed in `open` stay away.
  block(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,bevel=0,open='') {
    const [w,h,d]=[x1-x0,y1-y0,z1-z0], e=min(bevel,w*.4,h*.4,d*.4)
    const u=x0+z0, X0=x0+e, X1=x1-e, Y0=open.includes('b') ? y0 : y0+e, Y1=y1-e, Z0=z0+e, Z1=z1-e
    if(!open.includes('s')) this.face([X0,Y0,z1],[X1,Y0,z1],[X1,Y1,z1],[X0,Y1,z1],u,Y0)
    if(!open.includes('n')) this.face([X1,Y0,z0],[X0,Y0,z0],[X0,Y1,z0],[X1,Y1,z0],u,Y0)
    if(!open.includes('e')) this.face([x1,Y0,Z1],[x1,Y0,Z0],[x1,Y1,Z0],[x1,Y1,Z1],u,Y0)
    if(!open.includes('w')) this.face([x0,Y0,Z0],[x0,Y0,Z1],[x0,Y1,Z1],[x0,Y1,Z0],u,Y0)
    if(!open.includes('t')) this.face([X0,y1,Z1],[X1,y1,Z1],[X1,y1,Z0],[X0,y1,Z0],X0,Z0)
    if(!open.includes('b')) this.face([X0,y0,Z0],[X1,y0,Z0],[X1,y0,Z1],[X0,y0,Z1],X0,Z0)
    if(!e) return
    const bend=this.bend
    this.bend=.8
    if(!open.includes('t')) {
      this.face([X0,Y1,z1],[X1,Y1,z1],[X1,y1,Z1],[X0,y1,Z1],u)
      this.face([X1,Y1,z0],[X0,Y1,z0],[X0,y1,Z0],[X1,y1,Z0],u)
      this.face([x1,Y1,Z1],[x1,Y1,Z0],[X1,y1,Z0],[X1,y1,Z1],u)
      this.face([x0,Y1,Z0],[x0,Y1,Z1],[X0,y1,Z1],[X0,y1,Z0],u)
    }
    this.face([X1,Y0,z1],[x1,Y0,Z1],[x1,Y1,Z1],[X1,Y1,z1],0,Y0)
    this.face([x0,Y0,Z1],[X0,Y0,z1],[X0,Y1,z1],[x0,Y1,Z1],0,Y0)
    this.face([x1,Y0,Z0],[X1,Y0,z0],[X1,Y1,z0],[x1,Y1,Z0],0,Y0)
    this.face([X0,Y0,z0],[x0,Y0,Z0],[x0,Y1,Z0],[X0,Y1,z0],0,Y0)
    this.bend=bend
  }

  geometry() {
    const g=new BufferGeometry()
    const put=(name:string,data:number[],size:number)=>g.setAttribute(name,new Float32BufferAttribute(data,size))
    put('position',this.xyz,3)
    put('normal',this.normal,3)
    put('strokeUv',this.chart,2)
    put('inkTone',this.look,2)
    put('flow',this.flow,4)
    put('color',this.colour,3)
    // Join equal corners, the compiler counts them.
    const seen=new Map<string,number>(), index:number[]=[], keep:number[]=[]
    const count=this.xyz.length/3
    const lattice=(i:number,v:Vector3)=>v.fromArray(this.xyz,3*i).multiplyScalar(512).round()
    for(let i=0;i<count;i++) {
      // The lattice of the packed mesh can turn a sliver over.
      if(i%3===0) {
        lattice(i,a)
        lattice(i+1,b).sub(a).cross(lattice(i+2,c).sub(a))
        let agrees=false
        for(let k=0;k<3;k++) agrees||=b.dot(n.fromArray(this.normal,3*(i+k)))>.02*b.length()
        if(!agrees) { i+=2; continue }
      }
      const key=[...this.xyz.slice(3*i,3*i+3).map(v=>round(v*512)),...this.normal.slice(3*i,3*i+3).map(v=>round(v*200)),
        ...this.chart.slice(2*i,2*i+2).map(v=>round(v*200)),this.look[2*i],round(this.look[2*i+1]*255)].join()
      let k=seen.get(key)
      if(k===undefined) { seen.set(key,k=keep.length); keep.push(i) }
      index.push(k)
    }
    for(const [name,attribute] of Object.entries(g.attributes)) {
      const {array,itemSize}=attribute, out=new Float32Array(keep.length*itemSize)
      keep.forEach((i,k)=>{ for(let j=0;j<itemSize;j++) out[k*itemSize+j]=array[i*itemSize+j] })
      g.setAttribute(name,new Float32BufferAttribute(out,itemSize))
    }
    g.setIndex(index)
    return g
  }
  get triangles() { return this.xyz.length/9 }
}

// Half width and lean from foot to tip. No mason of the waking world cut this arch.
export const arch=[[0,.40,0],[.12,.42,0],[.31,.46,-.02],[.5,.5,0],[.59,.36,.03],[.68,.43,.05],[.82,.34,.12],[.93,.15,.2],[1,0,.28]] as const
export function span(v:number) {
  for(let i=1;i<arch.length;i++) if(v<=arch[i][0]) {
    const [a,w,l]=arch[i-1], [b,x,m]=arch[i], t=(v-a)/(b-a)
    return [mix(w,x,t),mix(l,m,t)] as const
  }
  return [0,arch.at(-1)![2]] as const
}

// Signed room inside the same arch for a point in widths and heights.
export const archGLSL=`
float within(vec2 q) {
  vec3 a=vec3(0.,.40,0.);
  if(q.y<0. || q.y>1.) return -1.;
  ${arch.slice(1).map(([v,w,l])=>`if(q.y<=${v.toFixed(3)}) { vec3 b=vec3(${v.toFixed(3)},${w.toFixed(3)},${l.toFixed(3)}); vec3 c=mix(a,b,(q.y-a.x)/(b.x-a.x)); return c.y-abs(q.x-.5*c.z); }
  a=vec3(${v.toFixed(3)},${w.toFixed(3)},${l.toFixed(3)});`).join('\n  ')}
  return -1.;
}`
export interface Opening { width:number; height:number; sill?:number }
// One order of a wall: a plate from -half to half with the alien arch cut out,
// its reveal down to the next order behind. `back` closes it.
export function portal(s:Stone,at:Frame,half:number,top:number,{width,height,sill=0}:Opening,front:number,depth:number,rows:readonly number[]=arch.map(r=>r[0]),back=false) {
  const row=(v:number)=>{
    const [w,l]=span(v)
    return [l*width*.5-w*width,l*width*.5+w*width,sill+v*height] as const
  }
  if(sill>0) s.face(at(-half,0,front),at(half,0,front),at(half,sill,front),at(-half,sill,front),-half,0)
  for(let i=1;i<rows.length;i++) {
    const [a,b,y]=row(rows[i-1]), [c,d,z]=row(rows[i])
    s.face(at(-half,y,front),at(a,y,front),at(c,z,front),at(-half,z,front),-half,y)
    s.face(at(b,y,front),at(half,y,front),at(half,z,front),at(d,z,front),b,y)
    const bend=s.bend
    s.bend=.5
    s.face(at(a,y,front),at(a,y,front-depth),at(c,z,front-depth),at(c,z,front),front,y)
    s.face(at(b,y,front-depth),at(b,y,front),at(d,z,front),at(d,z,front-depth),front,y)
    s.bend=bend
    if(back) s.face(at(a,y,front-depth),at(b,y,front-depth),at(d,z,front-depth),at(c,z,front-depth),a,y)
  }
  if(sill>0) s.face(at(row(0)[0],sill,front),at(row(0)[1],sill,front),at(row(0)[1],sill,front-depth),at(row(0)[0],sill,front-depth))
  const y=sill+height
  if(top>y) s.face(at(-half,y,front),at(half,y,front),at(half,top,front),at(-half,top,front),-half,y)
}
