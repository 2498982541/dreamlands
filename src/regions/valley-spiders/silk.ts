import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { ring, thread, zero } from '../leng/stone.ts'

const sides=3, tau=2*Math.PI
const axis=new Vector3(),across=new Vector3(),third=new Vector3(),radial=new Vector3()

// Threads as thin as silk. The normals point away from the thread, so that the
// shader can widen it to two pixels wherever it would be finer.
export class Silk {
  private xyz:number[]=[]
  private normals:number[]=[]
  private flow:number[]=[]
  private chart:number[]=[]
  private tones:number[]=[]
  private radii:number[]=[]
  private index:number[]=[]
  // seed tells the shader which threads go first with distance.
  strand(points:Vec3[],r:number,seed:number) {
    const base=this.xyz.length/3
    let run=17*seed
    for(const [i,p] of points.entries()) {
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
      axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      across.set(0,1,0)
      if(Math.abs(axis.y)>.9) across.set(1,0,0)
      across.projectOnPlane(axis).normalize()
      third.crossVectors(axis,across)
      if(i) run+=Math.hypot(...p.map((x,k)=>x-points[i-1][k]))
      for(let j=0;j<sides;j++) {
        radial.copy(across).multiplyScalar(Math.cos(j*tau/sides)).addScaledVector(third,Math.sin(j*tau/sides))
        this.xyz.push(p[0]+radial.x*r,p[1]+radial.y*r,p[2]+radial.z*r)
        this.normals.push(...radial.toArray())
        this.flow.push(...axis.toArray(),0)
        this.chart.push(run,j*.01)
        this.radii.push(r,0)
        this.tones.push(thread,seed)
      }
      if(i) for(let j=0;j<sides;j++) {
        const k=base+(i-1)*sides,l=(j+1)%sides
        this.index.push(k+j,k+l,k+sides+j,k+l,k+sides+l,k+sides+j)
      }
    }
  }
  emit(ctx:BakeContext,name:string) {
    const g=new BufferGeometry().setIndex(this.index)
    for(const [key,values,n] of [['position',this.xyz,3],['normal',this.normals,3],['flow',this.flow,4],
      ['strokeUv',this.chart,2],['inkTone',this.tones,2],['uv',this.radii,2]] as const) g.setAttribute(key,new Float32BufferAttribute(values,n))
    ctx.mesh({name,geometry:g,position:zero,ink:0,tone:1},{repeated:true,authored:true})
    ctx.place(name,[new Matrix4()])
  }
}

// The point of the rocks nearest to a thread that looks for a hold.
export function holds(rocks:BufferGeometry) {
  const p=rocks.attributes.position
  return ([x,y,z]:Vec3,out:Vec3=[0,0,0]):Vec3=>{
    let best=Infinity,at=0
    for(let i=0;i<p.count;i++) {
      if(p.getY(i)<1.5) continue
      const d=(p.getX(i)-x-out[0])**2+(p.getY(i)-y-out[1])**2+(p.getZ(i)-z-out[2])**2
      if(d<best) { best=d; at=i }
    }
    return [p.getX(at),p.getY(at),p.getZ(at)]
  }
}
const between=(a:Vec3,b:Vec3,t:number,sag:number):Vec3=>
  [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*sag*t*(1-t),a[2]+(b[2]-a[2])*t]
export const hung=(a:Vec3,b:Vec3,sag:number,n=8)=>Array.from({length:n+1},(_,i)=>between(a,b,i/n,sag))

// belly pushes the whole net out of its plane. torn is the sector that something has gone through.
export function orb(silk:Silk,fine:Silk,name:string,hub:Vec3,belly:Vec3,rim:Vec3[],turns:number,torn:readonly [number,number],hold:(p:Vec3,out:Vec3)=>Vec3) {
  const rng=random(name),count=rim.length
  const out=(p:Vec3):Vec3=>[(p[0]-hub[0])*.16,(p[1]-hub[1])*.16,(p[2]-hub[2])*.16]
  const lost=(i:number,t:number)=>i>=torn[0]&&i<torn[1]&&t>.38
  const point=(i:number,t:number)=>{
    const p=between(hub,rim[i%count],t,.33), w=t*(1-t)
    return [p[0]+belly[0]*w,p[1]+belly[1]*w,p[2]+belly[2]*w] as Vec3
  }
  for(let i=0;i<count;i++) {
    const wall=hold(rim[i],out(rim[i]))
    silk.strand(hung(rim[i],wall,.05*Math.hypot(...wall.map((x,k)=>x-rim[i][k])),5),.021,rng())
    silk.strand(hung(rim[i],rim[(i+1)%count],.16,5),.024,rng())
    const end=lost(i,1)?.46+.2*rng():1
    silk.strand(ring(9,(_,k)=>point(i,end*k/8)),.017,rng())
    if(end<1) {
      const p=point(i,end),l=1.2+2.1*rng()
      silk.strand(ring(6,(_,k)=>[p[0]+.13*Math.sin(k*.9+i),p[1]-l*k/5,p[2]+.1*k/5]),.013,rng())
    }
    for(let k=1;k<=turns*3;k++) {
      const at=(j:number)=>(k+.27*Math.sin(j*3+k*.4))/(turns*3+3)
      const t=at(i),u=at((i+1)%count)
      if(t<.07||lost(i,t)||lost(i+1,u)||rng()<.035) continue
      const a=point(i,t),b=point(i+1,u),l=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
      // The spiral draws the spokes together a little.
      const path=hung(a,b,.045*l,3).map((p,j)=>j%3?between(p,hub,.018,0):p)
      ;(k%3?fine:silk).strand(path,.009,rng())
      // Here and there one end has let go.
      if(k%3&&rng()<.03) fine.strand(ring(5,(_,j)=>[a[0]+.05*Math.sin(j+k),a[1]-l*.8*j/4,a[2]+.03*j]),.009,rng())
    }
  }
}
