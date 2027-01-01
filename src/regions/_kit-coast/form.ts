import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'

export const tau=2*Math.PI
export const sides=[-1,1]
export const pose=(x:number,y:number,z:number,yaw=0,w=1,h=w,d=w)=>
  new Matrix4().makeRotationY(yaw).scale(new Vector3(w,h,d)).setPosition(x,y,z)
export const zero:Vec3=[0,0,0]
export type P=Vec3
type Pigment=number|((u:number,v:number)=>number)
const vector=(p:P)=>new Vector3(...p)

export class Form {
  private xyz:number[]=[]
  private colour:number[]=[]
  private chart:number[]=[]
  private grain:number[]=[]
  private tone:number[]=[]
  private faces:number[]=[]
  private matrix=new Matrix4()
  rand:()=>number

  constructor(seed:string) { this.rand=random(seed) }
  get vertices() { return this.xyz.length/3 }

  at(m:Matrix4,draw:()=>void) {
    const parent=this.matrix
    this.matrix=parent.clone().multiply(m)
    draw()
    this.matrix=parent
  }

  // Split at a crease. The longitudinal parameter follows arc length on each rib.
  patch(c:Pigment,n:number,m:number,point:(u:number,v:number)=>P,bend=0) {
    const base=this.xyz.length/3, ink=new Color(), dir=new Vector3()
    let prev:Vector3[]=[], t=0
    for(let j=0;j<=m;j++) {
      const row=Array.from({length:n+1},(_,i)=>vector(point(i/n,j/m)).applyMatrix4(this.matrix))
      if(j) for(let i=0;i<=n;i++) t+=row[i].distanceTo(prev[i])/(n+1)
      let s=0
      for(let i=0;i<=n;i++) {
        const p=row[i], b=base+j*(n+1)+i, a=b-n-1
        if(i) s+=p.distanceTo(row[i-1])
        dir.subVectors(row[Math.min(n,i+1)],row[Math.max(0,i-1)]).normalize()
        this.xyz.push(...p)
        this.colour.push(...ink.setHex(typeof c==='number'?c:c(i/n,j/m)))
        this.chart.push(s,t)
        this.grain.push(...dir,bend)
        this.tone.push(0,.93+.07*this.rand())
        if(i && j) {
          if(!prev[i-1].equals(row[i-1])) this.faces.push(a-1,a,b-1)
          if(!prev[i].equals(p)) this.faces.push(a,b,b-1)
        }
      }
      prev=row
    }
  }

  face(ink:number,a:P,b:P,c:P,d:P=a) {
    this.patch(ink,1,1,(u,v)=>v ? u?c:d : u?b:a)
  }

  box(ink:number,x:number,y:number,z:number,w:number,h:number,d:number) {
    const a=x-w/2,b=x+w/2,f=z+d/2,k=z-d/2,t=y+h
    this.face(ink,[a,y,f],[b,y,f],[b,t,f],[a,t,f])
    this.face(ink,[b,y,k],[a,y,k],[a,t,k],[b,t,k])
    this.face(ink,[b,y,f],[b,y,k],[b,t,k],[b,t,f])
    this.face(ink,[a,y,k],[a,y,f],[a,t,f],[a,t,k])
    this.face(ink,[a,t,f],[b,t,f],[b,t,k],[a,t,k])
    this.face(ink,[a,y,k],[b,y,k],[b,y,f],[a,y,f])
  }

  turn(ink:Pigment,x:number,z:number,profile:number[][],n=12) {
    this.patch(ink,profile.length-1,n,(u,v)=>{
      const [y,r]=profile[Math.round(u*(profile.length-1))]
      return [x+r*Math.sin(tau*v),y,z-r*Math.cos(tau*v)]
    },.55)
  }

  oval(ink:Pigment,x:number,y:number,z:number,w:number,h:number,d:number,n=7) {
    this.patch(ink,Math.ceil(n/2),n,(u,v)=>{
      const s=u===1?0:Math.sin(Math.PI*u)
      return [x+w*s*Math.sin(tau*v),y-h*Math.cos(Math.PI*u),z-d*s*Math.cos(tau*v)]
    },.84)
  }

  tube(ink:Pigment,path:P[],radius:(t:number)=>number,n=6) {
    const p=path.map(vector), last=p.length-1
    const axis=p[1].clone().sub(p[0]).normalize()
    let a=new Vector3(0,0,1)
    if(Math.abs(axis.z)>.9) a.set(0,1,0)
    const rings=p.map((_,i)=>{
      const dir=p[Math.min(last,i+1)].clone().sub(p[Math.max(0,i-1)]).normalize()
      const b=a.clone().cross(dir).normalize()
      a=dir.cross(b).normalize()
      return {a,b}
    })
    this.patch(ink,last,n,(u,v)=>{
      const i=Math.round(u*last), {a,b}=rings[i], r=radius(u)
      return p[i].clone().addScaledVector(a,r*Math.cos(tau*v)).addScaledVector(b,r*Math.sin(tau*v)).toArray()
    },.74)
  }

  rod(ink:number,a:P,b:P,r:number,end=r,n=6) {
    this.tube(ink,[a,b],t=>t?end:r,n)
  }

  geometry() {
    const g=new BufferGeometry()
    for(const [name,data,size] of [['position',this.xyz,3],['color',this.colour,3],['strokeUv',this.chart,2],
      ['flow',this.grain,4],['inkTone',this.tone,2]] as const)
      g.setAttribute(name,new Float32BufferAttribute(data,size))
    g.setIndex(this.faces)
    g.computeVertexNormals()
    return g
  }
}

export function emit(ctx:BakeContext,name:string,model:Form,position:P=zero) {
  ctx.mesh({name,position,geometry:model.geometry(),ink:0,tone:1})
}
export function repeat(ctx:BakeContext,name:string,model:Form,poses:Matrix4[],cellSize=112,position:P=zero) {
  ctx.mesh({name,position,geometry:model.geometry(),ink:0,tone:1},{repeated:true,cellSize})
  ctx.place(name,poses)
}
export function custom(ctx:BakeContext,name:string,model:Form,position:P=zero) {
  ctx.mesh({name,position,geometry:model.geometry(),ink:0,tone:1},{repeated:true,authored:true})
  ctx.place(name,[pose(...position)])
}
export function horizon(ctx:BakeContext,model:Form) {
  ctx.silhouette({name:'offshore',position:zero,geometry:model.geometry(),ink:0,tone:1})
}
