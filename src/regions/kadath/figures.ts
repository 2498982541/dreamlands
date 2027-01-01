import { readFileSync } from 'node:fs'
import { BufferGeometry, Float32BufferAttribute, Matrix4 } from 'three'
import { step } from '../../core/mesh.ts'
import { fine, giant } from './scale.ts'

// Cast by sculpt/build.sh.

// A few slivers of thinned cloth turn over on the lattice. They get corners of their own.
export function mend(g:BufferGeometry) {
  const index=Array.from(g.index!.array), data=Object.fromEntries(Object.entries(g.attributes).map(([name,a])=>[name,Array.from(a.array)]))
  const {position,normal,strokeUv:chart}=data
  const grain=(i:number)=>[0,1,2].map(k=>Math.round(position[3*i+k]/step)*step)
  const from=(i:number,j:number)=>[0,1].map(k=>chart[2*j+k]-chart[2*i+k])
  for(let i=0;i<index.length;i+=3) {
    const [a,b,c]=index.slice(i,i+3), o=grain(a), e=grain(b).map((x,k)=>x-o[k]), f=grain(c).map((x,k)=>x-o[k])
    const n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]], l=Math.hypot(...n)
    const [u,v]=from(a,b), [U,V]=from(a,c)
    if(!l || u*V-v*U && [a,b,c].some(j=>n[0]*normal[3*j]+n[1]*normal[3*j+1]+n[2]*normal[3*j+2]>0)) continue
    const start=chart.slice(2*a,2*a+2), wide=Math.hypot(...e), high=Math.hypot(...f)
    for(const [k,j] of [a,b,c].entries()) {
      index[i+k]=position.length/3
      for(const [name,list] of Object.entries(data)) {
        const size=g.attributes[name].itemSize
        if(name==='normal') list.push(...n.map(x=>x/l))
        else if(name==='strokeUv') list.push(start[0]+(k===1 ? wide : 0),start[1]+(k===2 ? high : 0))
        else list.push(...list.slice(size*j,size*j+size))
      }
    }
  }
  const out=new BufferGeometry()
  for(const [name,list] of Object.entries(data)) out.setAttribute(name,new Float32BufferAttribute(list,g.attributes[name].itemSize))
  out.setIndex(index)
  return out
}

interface Part { ink:number; both:boolean; vertices:number; triangles:number }
function cast(path:string,keep:(ink:number)=>boolean,scale:number) {
  const bytes=readFileSync(path), size=bytes.readUInt32LE(0)
  const {parts}=JSON.parse(bytes.toString('utf8',4,4+size)) as {parts:Part[]}
  let at=bytes.byteOffset+4+size
  const take=<T>(Kind:new(b:ArrayBuffer,o:number,n:number)=>T,n:number)=>{ const a=new Kind(bytes.buffer as ArrayBuffer,at,n); at+=4*n; return a }
  const position:number[]=[], normal:number[]=[], chart:number[]=[], share:number[]=[], look:number[]=[], flow:number[]=[], index:number[]=[]
  for(const {ink,vertices:n,triangles} of parts) {
    const xyz=take(Float32Array,3*n), axes=take(Float32Array,3*n), uv=take(Float32Array,2*n), arm=take(Float32Array,3*n), tone=take(Float32Array,n), faces=take(Uint32Array,3*triangles)
    if(!keep(ink)) continue
    const base=position.length/3, t=new Float32Array(3*n)
    // U of the chart as a direction on the surface.
    for(let i=0;i<faces.length;i+=3) {
      const [a,b,c]=[faces[i],faces[i+1],faces[i+2]]
      const s=uv[2*b]-uv[2*a], S=uv[2*c]-uv[2*a], v=uv[2*b+1]-uv[2*a+1], V=uv[2*c+1]-uv[2*a+1], d=Math.sign(s*V-S*v)
      for(let k=0;k<3;k++) {
        const e=(V*(xyz[3*b+k]-xyz[3*a+k])-v*(xyz[3*c+k]-xyz[3*a+k]))*d
        t[3*a+k]+=e; t[3*b+k]+=e; t[3*c+k]+=e
      }
    }
    for(let i=0;i<n;i++) {
      let [x,y,z]=t.subarray(3*i,3*i+3)
      const [X,Y,Z]=axes.subarray(3*i,3*i+3), d=x*X+y*Y+z*Z
      x-=d*X; y-=d*Y; z-=d*Z
      if(Math.hypot(x,y,z)<1e-9) [x,y,z]=Math.abs(Y)<.9 ? [Z,0,-X] : [1,0,0]
      const l=Math.hypot(x,y,z)
      flow.push(x/l,y/l,z/l,0)
      look.push(ink,tone[i])
    }
    for(const v of xyz) position.push(v*scale)
    for(const v of axes) normal.push(v)
    for(const v of uv) chart.push(v*scale)
    for(const v of arm) share.push(v)
    for(const v of faces) index.push(v+base)
  }
  const g=new BufferGeometry()
  for(const [name,data,size] of [['position',position,3],['normal',normal,3],['strokeUv',chart,2],['color',share,3],['inkTone',look,2],['flow',flow,4]] as const)
    g.setAttribute(name,new Float32BufferAttribute(data,size))
  g.setIndex(index)
  return mend(g)
}

export const casts='build/models/kadath/'
export const herald=()=>cast(casts+'herald.bin',()=>true,fine)
export const bearer=()=>cast(casts+'bearer.bin',()=>true,giant)
export const smaller=new Matrix4().makeScale(1/fine,1/fine,1/fine)
