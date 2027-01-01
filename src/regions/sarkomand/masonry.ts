import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { step } from '../../core/mesh.ts'

export type Point=readonly [number,number]
export const tau=2*Math.PI
export const zero:Vec3=[0,0,0]
export const pose=(x:number,y:number,z:number,yaw=0)=>new Matrix4().makeRotationY(yaw).setPosition(x,y,z)
export const sides=[-1,1]
export const circle=(a:number,r:number,y=0):Vec3=>[r*Math.sin(a),y,r*Math.cos(a)]
const p=new Vector3(),u=new Vector3(),v=new Vector3(),n=new Vector3(),w=new Vector3()
const length=(a:Vec3,b:Vec3)=>Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])

export class Stone {
  frame=new Matrix4()
  xyz:number[]=[]
  index:number[]=[]
  private chart:number[]=[]
  private normals:number[]=[]
  private flow:number[]=[]
  private ink:number[]=[]

  // Wrap U around each course. Fold V over the bevel instead of starting a new chart.
  face(points:Vec3[],tone:number,uv?:Point[]) {
    const local=points.map(q=>p.set(...q).applyMatrix4(this.frame).divideScalar(step).round().multiplyScalar(step).toArray())
    p.set(...local[0])
    u.set(...local[1]).sub(p).normalize()
    n.crossVectors(u,v.set(...local[2]).sub(p)).normalize()
    if(local.length===4 && n.dot(v.cross(w.set(...local[3]).sub(p)).normalize())<.95) {
      this.face(points.slice(0,3),tone,uv?.slice(0,3))
      this.face([points[2],points[3],points[0]],tone,uv && [uv[2],uv[3],uv[0]])
      return
    }
    if(uv && uv[1][0]<uv[0][0]) u.negate()
    const k=this.xyz.length/3
    if(!uv && Math.abs(n.y)>.97) u.set(1,0,0).projectOnPlane(n).normalize()
    v.crossVectors(n,u)
    for(const [i,q] of local.entries()){
      this.xyz.push(...q)
      this.normals.push(...n)
      this.flow.push(...u,0)
      p.set(...q)
      this.chart.push(...(uv?uv[i]:[p.dot(u),p.dot(v)]))
      this.ink.push(0,tone)
    }
    for(let i=2;i<local.length;i++) this.index.push(k,k+i-1,k+i)
  }

  strip(rows:Vec3[][],tone:number,loop=true) {
    const size=rows[0].length
    const heights=rows.map(()=>0)
    for(let j=1;j<rows.length;j++) heights[j]=heights[j-1]+length(rows[j-1][0],rows[j][0])
    let left=0
    for(let i=0;i<(loop?size:size-1);i++){
      const k=(i+1)%size,right=left+length(rows[0][i],rows[0][k])
      for(let j=1;j<rows.length;j++) {
        const a=rows[j-1],b=rows[j],bottom=heights[j-1],top=heights[j]
        this.face([a[i],a[k],b[k],b[i]],tone,[[left,bottom],[right,bottom],[right,top],[left,top]])
      }
      left=right
    }
  }

  block(x:number,y:number,z:number,w:number,h:number,d:number,tone=.72,b=.08) {
    b=Math.min(b,.28*Math.min(w,h,d))
    const row=(level:number,r:number):Vec3[]=>{
      const a=w/2-r,c=d/2-r,t=b-r*.45
      return [[-a+t,c],[a-t,c],[a,c-t],[a,-c+t],[a-t,-c],[-a+t,-c],[-a,-c+t],[-a,c-t]]
        .map(([u,v])=>[x+u,level,z+v])
    }
    const low=row(y,0),top=row(y+h,b*.68)
    this.strip([low,row(y+h-b*.68,0),top],tone)
    this.face(top,tone)
    this.face(low.reverse(),tone)
  }

  turn(profile:Point[],tone:number,count=20) {
    const rows=profile.map(([r,y])=>Array.from({length:count},(_,i)=>circle(tau*i/count,r,y)))
    this.strip(rows,tone)
    this.face(rows[0].reverse(),tone)
    this.face(rows.at(-1)!,tone)
  }

  paving(profile:Point[],tone:number,n:number) {
    const rows=profile.map(([r,y])=>Array.from({length:n},(_,i)=>circle(tau*i/n,r,y)))
    for(let i=0;i<n;i++) {
      const k=(i+1)%n
      for(let j=1;j<rows.length;j++) {
        const a=rows[j-1],b=rows[j]
        this.face([a[i],a[k],b[k],b[i]],tone)
      }
    }
  }

  arc(profile:Point[],tone:number,n=64,start=0,end=tau) {
    const rows=profile.map(([r,y])=>Array.from({length:n+1},(_,i)=>circle(start+(end-start)*i/n,r,y)))
    this.strip(rows,tone,false)
  }

  arch(radius:number,spring:number,rise:number,width:number,depth:number,tone:number,start=0,end=Math.PI) {
    const bevel=Math.min(width*.19,.12)
    const section:Point[]=[[0,-depth*.5+bevel],[bevel,-depth*.5],[width-bevel,-depth*.5],
      [width,-depth*.5+bevel],[width,depth*.5-bevel],[width-bevel,depth*.5],[bevel,depth*.5],[0,depth*.5-bevel]]
    const n=Math.ceil((end-start)*radius/.68)
    const rows=Array.from({length:n+1},(_,i)=>{
      const a=start+(end-start)*i/n
      return section.slice().reverse().map(([d,z]):Vec3=>[(radius+d)*Math.cos(a),spring+(rise+d)*Math.sin(a),z])
    })
    this.strip(rows,tone)
    this.face(rows[0].reverse(),tone)
    this.face(rows[n],tone)
  }

  // The collision plane joins the midpoints of successive nosings.
  flight(body:Stone,width:number,height:number,depth:number,steps:number,base:number) {
    const line=(z:number,y:number):Vec3[]=>[[-width/2,y,-z],[width/2,y,-z]]
    const rows=[line(0,base)]
    const h=height/steps,d=depth/steps
    for(let i=0;i<steps;i++){
      const y=(i+1)*h
      rows.push(line(i*d,y-.045),line(i*d+.058,y),line((i+1)*d,y))
    }
    this.strip(rows,.69,false)
    const ramp=[line(0,base),line(0,.06),line(depth,height)]
    body.frame=this.frame
    body.strip(ramp,1,false)
    for(let i=0;i<2;i++) for(const [g,path] of [[this,rows],[body,ramp]] as const) {
      const top=path.slice(1).map(r=>r[i])
      const bottom=top.map(([x,,z]):Vec3=>[x,base,z])
      for(let j=1;j<top.length;j++) if(top[j-1][2]!==top[j][2]) {
        const side=[bottom[j-1],bottom[j],top[j],top[j-1]]
        g.face(i?side:side.reverse(),.52)
      }
    }
  }

  geometry() {
    const g=new BufferGeometry().setIndex(this.index)
    for(const [name,data,size] of [['position',this.xyz,3],['normal',this.normals,3],['strokeUv',this.chart,2],
      ['flow',this.flow,4],['inkTone',this.ink,2]] as const) g.setAttribute(name,new Float32BufferAttribute(data,size))
    return g
  }
  emit(ctx:BakeContext,name:string,placements?:Matrix4[],cellSize=96) {
    ctx.mesh({name,geometry:this.geometry(),position:zero,ink:0,tone:1},placements?{repeated:true,cellSize}:undefined)
    if(placements) ctx.place(name,placements)
  }
  horizon(ctx:BakeContext) {
    ctx.silhouette({name:'strata-skyline',geometry:this.geometry(),position:zero,ink:0,tone:1})
  }
  solid(ctx:BakeContext,name:string) {
    ctx.collider(name,this.geometry())
  }
}
