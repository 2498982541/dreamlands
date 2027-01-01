import { BufferGeometry, Float32BufferAttribute } from 'three'
import type { Vec3 } from '../../core/frames.ts'

// What a face is made of. paint.ts reads it back from uv.y.
export const rock=0, top=1, timber=2, iron=3, glass=4, lit=5, dark=6, pane=7, cloth=8, pale=9, plank=10
export type Kind=number

export interface Look { kind:Kind; seed?:number; tone?:number | readonly number[]; along?:Vec3; curve?:readonly [number,number] }
export const cross=([a,b,c]:Vec3,[x,y,z]:Vec3):Vec3=>[b*z-c*y,c*x-a*z,a*y-b*x]
export const minus=(a:Vec3,b:Vec3):Vec3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const dot=(a:Vec3,b:Vec3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit=(a:Vec3):Vec3=>{ const l=Math.hypot(...a); return [a[0]/l,a[1]/l,a[2]/l] }

// Flat faces only. curve tells for both side edges whether they stand free (1) or meet
// another column in a cleft (-1). The arris coordinate runs 0 to .9 across a quad and from
// rim to centre on a cap, so that the shader can follow an edge in metres.
export class Carving {
  private xyz:number[]=[]
  private normals:number[]=[]
  private flow:number[]=[]
  private chart:number[]=[]
  private tones:number[]=[]
  private uv:number[]=[]
  private colour:number[]=[]
  private index:number[]=[]

  get triangles() { return this.index.length/3 }

  private corner(p:Vec3,n:Vec3,u:Vec3,v:Vec3,tone:number,kind:number,edge:number,seed:number,size:number,curve:number) {
    this.xyz.push(...p)
    this.normals.push(...n)
    this.flow.push(...u,curve)
    this.chart.push(dot(u,p),dot(v,p))
    this.tones.push(0,tone)
    this.uv.push(p[1],kind+edge)
    this.colour.push(seed,Math.min(1,size/8),0)
  }

  private frame(normal:Vec3,along?:Vec3) {
    const n=unit(normal)
    const axis=along ?? (Math.abs(n[1])>.8 ? [1,0,0] : [0,1,0])
    const k=dot(axis,n)
    const u=unit([axis[0]-k*n[0],axis[1]-k*n[1],axis[2]-k*n[2]])
    return [n,u,cross(n,u)] as const
  }

  // a and b lie on one side edge of the arris coordinate each: a,d at 0 and b,c at .9.
  quad(a:Vec3,b:Vec3,c:Vec3,d:Vec3,{kind,seed=0,tone=1,along,curve=[1,1]}:Look) {
    const [n,u,v]=this.frame(cross(minus(b,a),minus(c,a)),along)
    const at=this.xyz.length/3
    const size=Math.hypot(...minus(b,a))
    const tones=typeof tone==='number' ? [tone,tone,tone,tone] : tone
    for(const [i,p] of [a,b,c,d].entries()) this.corner(p,n,u,v,tones[i],kind,i===1||i===2 ? .9 : 0,seed,size,curve[i===1||i===2 ? 1 : 0])
    this.index.push(at,at+1,at+2,at,at+2,at+3)
  }

  // A convex polygon round its centre.
  cap(rim:readonly Vec3[],{kind,seed=0,tone=1,along,curve=[1,1]}:Look) {
    const sum=[0,0,0]
    for(const p of rim) for(let i=0;i<3;i++) sum[i]+=p[i]/rim.length
    const centre:Vec3=[sum[0],sum[1],sum[2]]
    // A broken column may have a hollow corner. Weigh all of its edges.
    const area=[0,0,0]
    for(const [i,p] of rim.entries()) cross(minus(p,centre),minus(rim[(i+1)%rim.length],centre)).forEach((t,k)=>{ area[k]+=t })
    const [n,u,v]=this.frame([area[0],area[1],area[2]],along)
    const at=this.xyz.length/3
    const size=2*Math.hypot(...minus(rim[0],centre))
    const t=tone as number
    this.corner(centre,n,u,v,t,kind,.9,seed,size,curve[0])
    for(const p of rim) this.corner(p,n,u,v,t,kind,0,seed,size,curve[0])
    for(let i=0;i<rim.length;i++) this.index.push(at,at+1+i,at+1+(i+1)%rim.length)
  }

  geometry() {
    const g=new BufferGeometry()
    for(const [name,data,size] of [['position',this.xyz,3],['normal',this.normals,3],['flow',this.flow,4],
      ['strokeUv',this.chart,2],['inkTone',this.tones,2],['uv',this.uv,2],['color',this.colour,3]] as const)
      g.setAttribute(name,new Float32BufferAttribute(data,size))
    return g.setIndex(this.index)
  }
}

export class Body {
  xyz:number[]=[]
  quad(a:Vec3,b:Vec3,c:Vec3,d:Vec3) { this.xyz.push(...a,...b,...c,...a,...c,...d) }
  fan(rim:readonly Vec3[]) { for(let i=2;i<rim.length;i++) this.xyz.push(...rim[0],...rim[i-1],...rim[i]) }
  geometry() { return new BufferGeometry().setAttribute('position',new Float32BufferAttribute(this.xyz,3)) }
}
