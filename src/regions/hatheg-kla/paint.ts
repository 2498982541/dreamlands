import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { step } from '../../core/mesh.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'

export const zero:Vec3=[0,0,0]
export const tau=2*Math.PI
export const pose=(x:number,y:number,z:number,yaw=0,sx=1,sy=sx,sz=sx)=>
  new Matrix4().makeRotationY(yaw).scale(new Vector3(sx,sy,sz)).setPosition(x,y,z)

const u=new Vector3(),v=new Vector3(),n=new Vector3(),p=new Vector3(),color=new Color()

// A knife stroke follows the first edge of each facet. Keep world metres even
// when the instance carries the large scale of a distant rock face.
export class Paint {
  xyz:number[]=[]
  private tint:number[]=[]
  uv:number[]=[]

  tri(a:Vec3,b:Vec3,c:Vec3,rgb:number,light=1) {
    color.setHex(rgb).multiplyScalar(light)
    for(const q of [a,b,c]) {
      this.xyz.push(...q)
      this.tint.push(Math.min(1,color.r),Math.min(1,color.g),Math.min(1,color.b))
      this.uv.push(q[0],q[1])
    }
  }
  quad(a:Vec3,b:Vec3,c:Vec3,d:Vec3,rgb:number,light=1) {
    this.tri(a,b,c,rgb,light)
    this.tri(c,d,a,rgb,light)
  }
  grid(nx:number,ny:number,at:(s:number,t:number)=>Vec3,rgb:number,light=1) {
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) {
      const s=i/nx,t=j/ny,u=(i+1)/nx,v=(j+1)/ny
      const k=this.uv.length
      this.quad(at(s,t),at(u,t),at(u,v),at(s,v),rgb,light)
      this.uv.splice(k,12,s,t,u,t,u,v,u,v,s,v,s,t)
    }
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,rgb:number) {
    const a:Vec3=[x-w/2,y,z+d/2],b:Vec3=[x+w/2,y,z+d/2],c:Vec3=[x+w/2,y,z-d/2],e:Vec3=[x-w/2,y,z-d/2]
    const f:Vec3=[a[0],y+h,a[2]],g:Vec3=[b[0],y+h,b[2]],i:Vec3=[c[0],y+h,c[2]],j:Vec3=[e[0],y+h,e[2]]
    this.quad(a,b,g,f,rgb)
    this.quad(b,c,i,g,rgb,.88)
    this.quad(c,e,j,i,rgb)
    this.quad(e,a,f,j,rgb,.88)
    this.quad(f,g,i,j,rgb,1.12)
    this.quad(a,e,c,b,rgb,.55)
  }
  rod(a:Vec3,b:Vec3,r:number,end:number,rgb:number,sides=6) {
    const axis=new Vector3(...b).sub(new Vector3(...a)).normalize()
    const right=new Vector3(Math.abs(axis.y)>.9?1:0,Math.abs(axis.y)>.9?0:1,0).cross(axis).normalize()
    const across=axis.clone().cross(right)
    const pt=(i:number,q:Vec3,radius:number):Vec3=>new Vector3(...q)
      .addScaledVector(right,radius*Math.cos(i*tau/sides))
      .addScaledVector(across,radius*Math.sin(i*tau/sides)).toArray()
    for(let i=0;i<sides;i++){
      const l=pt(i,a,r),m=pt(i+1,a,r),h=pt(i,b,end),k=pt(i+1,b,end)
      this.quad(h,l,m,k,rgb)
      this.tri(a,m,l,rgb,.65)
      this.tri(b,h,k,rgb,1.12)
    }
  }
  oval(x:number,y:number,z:number,w:number,h:number,d:number,rgb:number,sides=7,rows=4) {
    const point=(i:number,j:number):Vec3=>{
      const a=i*tau/sides,t=(j/rows-.5)*Math.PI
      return [x+w*Math.sin(a)*Math.cos(t),y+h*Math.sin(t),z+d*Math.cos(a)*Math.cos(t)]
    }
    for(let j=0;j<rows;j++) for(let i=0;i<sides;i++) {
      const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1)
      if(j) this.tri(a,b,c,rgb,.63+.53*j/rows)
      if(j<rows-1) this.tri(c,d,a,rgb,.7+.53*j/rows)
    }
  }
  add(other:Paint,m:Matrix4) {
    for(let i=0;i<other.xyz.length/3;i++) {
      this.xyz.push(...p.fromArray(other.xyz,i*3).applyMatrix4(m))
      this.tint.push(other.tint[i*3],other.tint[i*3+1],other.tint[i*3+2])
      this.uv.push(other.uv[2*i],other.uv[2*i+1])
    }
  }
  geometry(scale=1) {
    // Long, thin triangles between adjacent cuts can flip when snapped.
    // Form their normals and metric charts on the actual packed lattice.
    const xyz=this.xyz.map(x=>Math.round(x/(step*scale))*step)
    const normals:number[]=[],flow:number[]=[],chart:number[]=[]
    const b=new Vector3(),c=new Vector3()
    for(let i=0;i<xyz.length;i+=9) {
      p.fromArray(xyz,i)
      b.fromArray(xyz,i+3)
      c.fromArray(xyz,i+6)
      u.subVectors(b,p).normalize()
      n.crossVectors(u,v.subVectors(c,p)).normalize()
      v.crossVectors(n,u)
      for(const q of [p,b,c]) {
        normals.push(...n)
        flow.push(...u,0)
        chart.push(u.dot(q)*scale,v.dot(q)*scale)
      }
    }
    const g=new BufferGeometry()
    for(const [name,data,size] of [['position',xyz,3],['normal',normals,3],
      ['flow',flow,4],['strokeUv',chart,2],['color',this.tint,3],['uv',this.uv,2]] as const)
      g.setAttribute(name,new Float32BufferAttribute(data,size))
    return g
  }
  surface(name:string,position:Vec3=zero) {
    return {name,position,ink:0,tone:1,geometry:this.geometry()}
  }
  instances(ctx:BakeContext,name:string,matrices:Matrix4[],cellSize:number,position:Vec3=zero) {
    ctx.mesh(this.surface(name,position),{repeated:true,cellSize})
    ctx.place(name,matrices)
  }
  authored(ctx:BakeContext,name:string,scale=1) {
    const surface={name,geometry:this.geometry(scale),position:zero,ink:0,tone:1}
    ctx.mesh(surface,{repeated:true,authored:true})
    ctx.place(name,[new Matrix4().makeScale(scale,scale,scale)])
  }
}

export function collider(ctx:BakeContext,name:string,g:BufferGeometry,placements:Matrix4[]) {
  const coords:number[]=[]
  const p=g.attributes.position
  for(const m of placements) for(let i=0;i<p.count;i++)
    coords.push(...u.fromBufferAttribute(p,i).applyMatrix4(m))
  ctx.collider(name,new BufferGeometry().setAttribute('position',new Float32BufferAttribute(coords,3)))
}
