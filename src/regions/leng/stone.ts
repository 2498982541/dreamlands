import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { step } from '../../core/mesh.ts'
import { random } from '../../core/random.ts'

export type Point = readonly [number, number]
export type Frame = (x:number,y:number,z:number)=>Vec3
export const tau=2*Math.PI
export const zero:Vec3=[0,0,0]
export function at(x:number,y:number,z:number,a=0):Frame {
  const c=Math.cos(a),s=Math.sin(a)
  return (u,v,w)=>[x+c*u+s*w,y+v,z+c*w-s*u]
}
export function ring(n:number,point:(angle:number,i:number)=>Vec3) {
  return Array.from({length:n},(_,i)=>point(tau*i/n,i))
}

export const stone=0, shale=1, slab=2, snow=3, soot=4, lit=5, flame=6, fur=7, horn=8,
  gold=9, silk=10, ivory=11, stain=12, purple=13, thread=14, eye=15, pit=16, hem=17, relief=18, mural=20,
  board=21, tile=22, post=23, straw=24

const snap=(x:number)=>Math.round(x/step)*step
const axis=new Vector3(), b=new Vector3(), c=new Vector3(), origin=new Vector3()

export class Cut {
  private xyz:number[]=[]
  private normals:number[]=[]
  private flow:number[]=[]
  private chart:number[]=[]
  private tones:number[]=[]
  private uv:number[]=[]
  private index:number[]=[]
  map:Frame=at(0,0,0)

  // Chart each facet after it lands on the same lattice as the collider.
  face(points:Vec3[],kind:number,tone:number) {
    const p=points.map(q=>this.map(...q).map(snap))
    origin.fromArray(p[0])
    const n=b.fromArray(p[1]).sub(origin).cross(c.fromArray(p[2]).sub(origin))
    if (!n.lengthSq()) return
    n.normalize()
    if(p.length===4) {
      const other=new Vector3().fromArray(p[2]).sub(origin).cross(c.fromArray(p[3]).sub(origin))
      if(n.dot(other.normalize())<.96) {
        this.face(points.slice(0,3),kind,tone)
        this.face([points[0],points[2],points[3]],kind,tone)
        return
      }
    }
    const u=axis.set(0,1,0)
    if(Math.abs(n.y)>.84) u.set(1,0,0)
    if(kind===slab || kind>=relief) u.fromArray(p[1]).sub(origin)
    u.projectOnPlane(n).normalize()
    const v=c.crossVectors(n,u)
    const k=this.xyz.length/3
    for (const [i,q] of p.entries()) {
      this.xyz.push(...q)
      this.normals.push(...n)
      this.flow.push(...u,0)
      this.chart.push(u.dot(origin.fromArray(q)),v.dot(origin))
      this.tones.push(kind,tone)
      this.uv.push(+(i===1||i===2),+(i>=2))
    }
    this.index.push(k,k+1,k+2)
    if(p.length===4) this.index.push(k,k+2,k+3)
  }
  cap(rim:Vec3[],kind:number,tone:number) {
    for(let i=2;i<rim.length;i++) this.face([rim[0],rim[i-1],rim[i]],kind,tone)
  }
  join(a:Vec3[],b:Vec3[],kind:number,tone:number) {
    for(let i=0;i<a.length;i++) {
      const j=(i+1)%a.length
      this.face([a[i],a[j],b[j],b[i]],kind,tone)
    }
  }
  loft(rows:Vec3[][],kind:number,tone=1) {
    this.cap(rows[0],kind,tone)
    for(let i=1;i<rows.length;i++) this.join(rows[i-1],rows[i],kind,tone)
    this.cap(rows.at(-1)!,kind,tone)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,kind=stone,tone=1,bevel=0) {
    const rim=(v:number,r:number):Vec3[]=>[[x-r*w,v,z-r*d],[x+r*w,v,z-r*d],[x+r*w,v,z+r*d],[x-r*w,v,z+r*d]]
    const rows=[rim(y,.5),rim(y+h-bevel,.5)]
    if(bevel) rows.push(rim(y+h,.5-bevel/Math.min(w,d)))
    this.loft(rows,kind,tone)
  }
  oval(x:number,y:number,z:number,w:number,h:number,d:number,kind:number,tone=1,n=10) {
    const m=Math.ceil(n/2)
    this.loft(Array.from({length:m+1},(_,i)=>{
      const a=(.035+.93*i/m)*Math.PI,r=Math.sin(a)
      return ring(n,t=>[x+w*r*Math.sin(t),y-h*Math.cos(a),z+d*r*Math.cos(t)])
    }),kind,tone)
  }
  rod(a:Vec3,b:Vec3,r:number,s:number,kind:number,tone=1,n=8) {
    const p=new Vector3(...a),l=new Vector3(...b).sub(p).normalize()
    const u=(Math.abs(l.y)>.9 ? new Vector3(1,0,0) : new Vector3(0,1,0)).projectOnPlane(l).normalize()
    const v=new Vector3().crossVectors(l,u)
    this.loft([a,b].map((q,i)=>ring(n,t=>p.set(...q).addScaledVector(u,(i?s:r)*Math.cos(t))
      .addScaledVector(v,(i?s:r)*Math.sin(t)).toArray())),kind,tone)
  }
  geometry() {
    const g=new BufferGeometry()
    for(const [key,values,n] of [['position',this.xyz,3],['normal',this.normals,3],['flow',this.flow,4],
      ['strokeUv',this.chart,2],['inkTone',this.tones,2],['uv',this.uv,2]] as const)
      g.setAttribute(key,new Float32BufferAttribute(values,n))
    return g.setIndex(this.index)
  }
  emit(ctx:BakeContext,name:string,transforms=[new Matrix4()]) {
    ctx.mesh({name,geometry:this.geometry(),position:zero,ink:0,tone:1},{repeated:true,authored:true})
    ctx.place(name,transforms)
  }
  silhouette(ctx:BakeContext) {
    const geometry=this.geometry()
    geometry.deleteAttribute('inkTone')
    ctx.silhouette({name:'skyline',geometry,position:zero,ink:0,tone:.68})
  }
}

export type Height=(x:number,z:number)=>number
export function scree(ctx:BakeContext,bed:Height,count:number,radius:number,avoid:(x:number,z:number)=>boolean) {
  const rng=random(ctx.site.id+' drift'),chips=new Cut()
  const low=ring(5,a=>[Math.sin(a),-.48,Math.cos(a)])
  const high=low.map(([x,,z]):Vec3=>[x*(.42+rng()*.52)+.2,.26+.43*rng(),z*.74])
  chips.join(low,high,stone,.73)
  chips.cap(high,stone,.73)
  const geometry=chips.geometry()
  geometry.deleteAttribute('inkTone')
  ctx.mesh({name:'scree',geometry,position:zero,ink:0,tone:.69},{repeated:true,cellSize:24})
  const poses=[]
  for(let i=0;i<count;i++) {
    const x=(2*rng()-1)*radius,z=(2*rng()-1)*radius
    if(avoid(x,z)) continue
    const w=.095+Math.pow(rng(),3)*(.22+.43*Math.abs(Math.sin(.28*x-.53*z)))
    poses.push(new Matrix4().makeRotationY(rng()*tau).scale(new Vector3(w,w*.62,w*(.6+rng())))
      .setPosition(x,bed(x,z),z))
  }
  ctx.place('scree',poses)
}

// Follow the same NE-SW diagonals as the clipmap. Let the edges sink into it.
export function apron(ctx:BakeContext,bed:Height,half:number,kind:number) {
  const g=new BufferGeometry(),xyz=[],uv=[],tones=[],flow=[],index=[]
  const hills=new Float32Array(137*137)
  const coord=(i:number)=>Math.sign(i)*Math.abs(i)**2*.222
  for(let j=-68;j<=68;j++) for(let i=-68;i<=68;i++)
    hills[(68+j)*137+i+68]=bed(coord(i),coord(j))
  ctx.texture('land',137,137,new Uint8Array(hills.buffer))
  const size=2*half+1, z0=Math.floor(ctx.site.origin[2])-ctx.site.origin[2]
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const x=i-half,z=j-half+z0
    const fade=Math.max(0,(Math.max(Math.abs(x),Math.abs(z))-half+7)/7)
    xyz.push(x,bed(x,z)+.047-.34*fade,z)
    uv.push(x,z)
    tones.push(kind,ctx.site.terrain!.sample(x,z,0).ground==='road'?.46:1)
    flow.push(1,0,0,0)
    if(i && j && !(ctx.site.id==='monastery' && Math.hypot(x+9,z)<5)) {
      const k=j*size+i
      index.push(k-size-1,k-1,k-size,k-size,k-1,k)
    }
  }
  g.setAttribute('position',new Float32BufferAttribute(xyz,3))
  g.setAttribute('strokeUv',new Float32BufferAttribute(uv,2))
  g.setAttribute('inkTone',new Float32BufferAttribute(tones,2))
  g.setAttribute('flow',new Float32BufferAttribute(flow,4))
  g.setIndex(index)
  g.computeVertexNormals()
  ctx.mesh({name:'apron',geometry:g,position:zero,ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('apron',[new Matrix4()])
}
