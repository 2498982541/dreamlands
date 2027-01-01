import { Matrix4, type BufferGeometry } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { Model, shade, sides, tau } from '../celephais/kit/model.ts'
import { pose } from '../hatheg-kla/paint.ts'

export { shade, sides, tau, pose }
export const white=0xfffbf3, shell=0xe0dee1, ash=0xbabac6, slate=0x75768a, dark=0x292639
export const half=Math.PI/2

export class Stone extends Model {
  block(x:number,y:number,z:number,w:number,h:number,d:number,c=white) {
    this.box(shade,x,y+h/2,z,w,h,d,c)
  }
  lathe(profile:number[][],n=24,c=white) {
    this.turn(shade,0,0,profile,n,c)
  }
  face(a:Vec3,b:Vec3,c:Vec3,d:Vec3,rgb:number) {
    this.quad(shade,a,b,c,d,rgb)
  }
  geometry() { return this.surfaces()[0].geometry }

  // A spandrel cut all the way through, with the spring set by the neighbouring piers.
  arch(width:number,spring:number,r:number,top:number,d:number,n:number,rise=r) {
    const w=width/2,b=d/2
    const point=(i:number,z:number):Vec3=>{
      const a=i*Math.PI/n
      return [-r*Math.cos(a),spring+rise*Math.sin(a),z]
    }
    if(w>r) for(const s of sides) this.block(s*(w+r)/2,spring,0,w-r,top-spring,d,shell)
    for(let i=0;i<n;i++) {
      const a=point(i,b),e=point(i+1,b),f=point(i,-b),g=point(i+1,-b)
      const c=i%3?shell:white
      this.face(a,e,[e[0],top,b],[a[0],top,b],c)
      this.face(g,f,[a[0],top,-b],[e[0],top,-b],c)
      this.face(f,g,e,a,ash)
    }
    this.face([-r,top,b],[r,top,b],[r,top,-b],[-r,top,-b],white)
  }
  archivolt(r:number,y:number,w:number,n:number,d:number,c=white) {
    this.patch(shade,n,3,(u,v)=>{
      const a=u*Math.PI,k=(v>.5?r+w:r)
      return [-k*Math.cos(a),y+k*Math.sin(a),v===0||v===1?0:d]
    },c,.6)
  }
  drum(y:number,r:number,h:number,n:number,lit:boolean,detail:boolean) {
    const a=Math.PI/n, pitch=2*r*Math.sin(a),gap=pitch*.37
    const base=r*Math.cos(a)
    this.lathe([[y,r*.76],[y+h,r*.76],[y+h,0]],n,lit?0x89756a:slate)
    for(let i=0;i<n;i++) this.at(r*Math.sin(i*2*a),y,r*Math.cos(i*2*a),i*2*a,()=>{
      if(detail) {
        this.lathe([[0,pitch*.178],[.22,pitch*.178],[.32,pitch*.113],[h-gap-.74,pitch*.097],
          [h-gap-.54,pitch*.145],[h-gap-.37,pitch*.145]],10)
      } else this.block(0,0,0,pitch*.23,h-gap-.42,pitch*.21,shell)
    })
    if(detail) for(let i=0;i<n;i++) {
      const t=(2*i+1)*a
      this.at(base*Math.sin(t),y,base*Math.cos(t),t,()=>this.arch(pitch,h-gap-.49,gap,h,.58,8))
    }
    this.lathe([[y+h-.65,r*.76],[y+h-.65,r+.32],[y+h-.36,r+.32],[y+h-.19,r+.47],
      [y+h,r+.47],[y+h,0]],n*2)
  }
  dome(y:number,r:number,h:number,n:number,detail:boolean) {
    const stops=detail?9:4
    this.patch(shade,stops,n,(u,v)=>{
      const a=tau*v,f=u*1.48,k=r*Math.cos(f)
      return [k*Math.sin(a),y+h*Math.sin(f),-k*Math.cos(a)]
    },shell,.7)
    this.lathe([[y-.39,r*1.05],[y+.15,r*1.05],[y+.24,r*.98]],n)
    const tip=y+h
    this.lathe([[tip-h*.04,r*.14],[tip+.19,r*.14],[tip+.27,r*.057],[tip+.27+r*.21,0]],12)
    if(detail) for(let i=0;i<n;i+=3) this.at(0,y,0,i*tau/n,()=>{
      this.patch(shade,stops,2,(u,v)=>{
        const a=u*1.43,k=(1-Math.abs(v*2-1))*.1
        return [(.5-v)*.22,(h+k)*Math.sin(a),(r+k)*Math.cos(a)]
      },white,.36)
    })
  }
}

export function surface(name:string,geometry:BufferGeometry,position:Vec3=[0,0,0]) {
  return {name,geometry,position,ink:0,tone:1}
}
export function custom(ctx:BakeContext,name:string,g:BufferGeometry) {
  ctx.mesh(surface(name,g),{repeated:true,authored:true})
  ctx.place(name,[new Matrix4()])
}

export function repeat(ctx:BakeContext,name:string,mats:Matrix4[],cell:number,build:(m:Stone,detail:boolean)=>void) {
  for(const near of [true,false]) {
    const id=near?name:'far-'+name
    const m=new Stone(id)
    build(m,near)
    ctx.mesh(surface(id,m.geometry()),{repeated:true,cellSize:cell})
    ctx.place(id,mats)
  }
}
