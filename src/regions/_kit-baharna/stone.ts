import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { Body, cross, minus } from '../_kit-basalt/carving.ts'

export { Body }
export type P=Vec3
export type Point=readonly [number,number]
export const pi=Math.PI, half=pi/2
export const pose=(x:number,y:number,z:number,yaw=0,sx=1,sy=sx,sz=sx)=>
  new Matrix4().makeRotationY(yaw).scale(new Vector3(sx,sy,sz)).setPosition(x,y,z)
export function at(x:number,y:number,z:number,yaw=0) {
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return (u:number,h:number,v:number):P=>[x+c*u+s*v,y+h,z-s*u+c*v]
}
export type Frame=ReturnType<typeof at>
export const origin=at(0,0,0)
const dot=(a:P,b:P)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit=(a:P):P=>{const d=Math.hypot(...a);return [a[0]/d,a[1]/d,a[2]/d]}
const tint=new Color()
export type Paint=number|readonly [colour:number,kind:number,tone?:number]

// What a face is made of follows from its colour and its kind.
const made:Record<number,number>={0x776080:1,0x683433:6,0x9a5a34:6,0x593643:6,0x864728:7,0x814750:7,0xc1804d:7,0xc68341:7,
  0xca754a:8,0xffbb75:8,0x66547a:13,0x716948:15,0x984439:5,0x76394a:5,0xa34d33:5,0x635073:5,0x914859:5,0xb56c45:5,
  0x477447:12,0x356243:12,0x325d49:12,0xff3165:12,0xffb079:12}
function matterOf(rgb:number,kind:number) {
  const r=rgb>>16,b=rgb&255
  if(kind===1) return rgb===0xc37855?11:rgb===0xaa7271?9:1
  if(kind===2) return rgb===0x9a557b?14:2
  if(kind===3 || kind===4) return r-b>74?3:4
  if(kind===8) return 10
  if(kind===9) return 12
  if(kind===10) return 1
  if(kind===11) return 0
  return made[rgb] ?? 0
}

export class Stone {
  xyz:number[]=[]
  normal:number[]=[]
  flow:number[]=[]
  chart:number[]=[]
  ink:number[]=[]
  colour:number[]=[]
  uv:number[]=[]
  indices:number[]=[]

  // Run the brush along the bed on each face, including the soffits of arches.
  face(paint:Paint,rim:readonly P[],uv?:readonly Point[]) {
    const [rgb,kind,tone=1]=typeof paint==='number'?[paint,0]:paint
    tint.setHex(rgb)
    const [a,b,c]=rim
    const u=unit(minus(b,a)), n=unit(cross(u,minus(c,a))), v=cross(n,u)
    const j=this.xyz.length/3
    for(let i=0;i<rim.length;i++) {
      const p=rim[i]
      this.xyz.push(...p)
      this.normal.push(...n)
      this.flow.push(...u,0)
      this.chart.push(dot(p,u),dot(p,v))
      this.colour.push(tint.r,tint.g,tint.b)
      this.ink.push(matterOf(rgb,kind),tone)
      this.uv.push(uv?uv[i][0]:0,kind*32+(uv?uv[i][1]:0))
      if(i>=2) this.indices.push(j,j+i-1,j+i)
    }
  }
  quad(col:Paint,a:P,b:P,c:P,d:P) { this.face(col,[a,b,c,d]) }
  // Rim goes clockwise seen from below.
  band(col:Paint,lo:P[],hi:P[],cap=true) {
    for(let i=0;i<lo.length;i++) {
      const k=(i+1)%lo.length
      this.quad(col,lo[i],lo[k],hi[k],hi[i])
    }
    if(cap) { this.face(col,hi); this.face(col,lo.slice().reverse()) }
  }
  box(col:Paint,x:number,y:number,z:number,w:number,h:number,d:number,f=origin) {
    const row=(t:number)=>[f(x-w/2,t,z+d/2),f(x+w/2,t,z+d/2),f(x+w/2,t,z-d/2),f(x-w/2,t,z-d/2)]
    this.band(col,row(y),row(y+h))
  }
  lathe(col:Paint,x:number,z:number,profile:Point[],sides=12,f=origin) {
    const ring=([y,r]:Point)=>Array.from({length:sides},(_,i)=>{
      const a=i*2*pi/sides
      return f(x+r*Math.sin(a),y,z+r*Math.cos(a))
    })
    let prev=ring(profile[0])
    this.face(col,prev.slice().reverse())
    for(const step of profile.slice(1)) {
      const next=ring(step)
      this.band(col,prev,next,false)
      prev=next
    }
    this.face(col,prev)
  }
  rod(col:Paint,a:P,b:P,r:number,sides=6) {
    const axis=new Vector3(...minus(b,a)).normalize()
    const u=new Vector3(0,Math.abs(axis.y)<.9?1:0,Math.abs(axis.y)<.9?0:1).cross(axis).normalize()
    const v=axis.clone().cross(u)
    const rim=(p:P)=>Array.from({length:sides},(_,i)=>{
      const t=2*pi*i/sides
      return new Vector3(...p).addScaledVector(u,r*Math.cos(t)).addScaledVector(v,r*Math.sin(t)).toArray()
    })
    this.band(col,rim(a),rim(b))
  }
  get triangles() { return this.indices.length/3 }
  geometry() {
    const g=new BufferGeometry()
    for(const [name,values,n] of [['position',this.xyz,3],['normal',this.normal,3],['flow',this.flow,4],
      ['strokeUv',this.chart,2],['inkTone',this.ink,2],['uv',this.uv,2],['color',this.colour,3]] as const)
      g.setAttribute(name,new Float32BufferAttribute(values,n))
    return g.setIndex(this.indices)
  }
}

export function solid(body:Body,x:number,y:number,z:number,w:number,h:number,d:number,f=origin) {
  const row=(t:number)=>[f(x-w/2,t,z+d/2),f(x+w/2,t,z+d/2),f(x+w/2,t,z-d/2),f(x-w/2,t,z-d/2)]
  const a=row(y), b=row(y+h)
  body.fan(b)
  body.fan(a.slice().reverse())
  for(let i=0;i<4;i++) body.quad(a[i],a[(i+1)%4],b[(i+1)%4],b[i])
}

export const base:P=[0,0,0]
export function show(ctx:BakeContext,name:string,stone:Stone,position:P=base) {
  const geometry=stone.geometry().translate(-position[0],-position[1],-position[2])
  ctx.mesh({name,geometry,position,ink:0,tone:1},{repeated:true,authored:true})
  ctx.place(name,[pose(...position)])
}
export function repeat(ctx:BakeContext,name:string,stone:Stone,matrices:Matrix4[],cellSize=128) {
  ctx.mesh({name,geometry:stone.geometry(),position:base,ink:0,tone:1},{repeated:true,cellSize})
  ctx.place(name,matrices)
}
export function skyline(ctx:BakeContext,m:Stone) {
  ctx.silhouette({name:'skyline',geometry:m.geometry(),position:base,ink:0,tone:.62})
}
