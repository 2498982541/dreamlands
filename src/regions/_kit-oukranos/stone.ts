import { BoxGeometry, CylinderGeometry, Matrix4, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BakeContext } from '../../core/site.ts'
import { Form, pose, sides, type P } from '../_kit-coast/form.ts'

export const inputs=['src/regions/_kit-oukranos/*.ts','src/regions/_kit-coast/form.ts','src/regions/_kit-ulthar/*.ts',
  'src/regions/_kit-west/{coast,plan}.ts','src/flora/*.ts','build/world-patches.json']
export { pose,sides,type P }
export const white=0xfff9ee, pearl=0xf2eae4, ivory=0xffe8bf, gilding=0xfdb138, bronze=0x9e5432, shade=0x534456
export const pi=Math.PI

export class Stone extends Form {
  private inks:number[][]=[]
  private planes:number[]=[]

  override face(c:number,a:P,b:P,d:P,e:P=a) {
    this.planes.push(this.vertices)
    super.face(c,a,b,d,e)
  }

  inlay(index:number,draw:()=>void) {
    const start=this.vertices
    draw()
    this.inks.push([start,this.vertices,index])
  }

  override geometry() {
    const g=super.geometry()
    const {inkTone,position,normal,flow,strokeUv}=g.attributes
    // A mitre may split the face, never the course across it.
    const n=new Vector3(),p=new Vector3(),u=new Vector3(),v=new Vector3()
    for(const at of this.planes) {
      n.fromBufferAttribute(normal,at+1)
      if(Math.abs(n.y)>.999) u.set(1,0,0)
      else u.set(n.z,0,-n.x).normalize()
      v.crossVectors(n,u)
      for(let i=at;i<at+4;i++) {
        p.fromBufferAttribute(position,i)
        strokeUv.setXY(i,p.dot(u),p.dot(v))
        flow.setXYZ(i,u.x,u.y,u.z)
      }
    }
    for(const [start,end,ink] of this.inks) for(let i=start;i<end;i++) inkTone.setX(i,ink)
    return g
  }

  // All sizes include the arrises. Run the tread unbroken right out to the nosing.
  slab(c:number,x:number,y:number,z:number,w:number,h:number,d:number,b=.08) {
    b=Math.min(b,h*.32,d*.21,w*.21)
    const l=x-w/2,r=x+w/2,f=z+d/2,k=z-d/2,t=y+h
    const rim=(v:number,s:number):P[]=>[
      [l+b,v,f-s],[r-b,v,f-s],[r-s,v,f-b],[r-s,v,k+b],
      [r-b,v,k+s],[l+b,v,k+s],[l+s,v,k+b],[l+s,v,f-b],
    ]
    const a=rim(y,0),e=rim(t-b,0),q=rim(t,.72*b)
    for(let i=0;i<8;i++) {
      const j=(i+1)%8
      this.face(c,a[i],a[j],e[j],e[i])
      this.face(c,e[i],e[j],q[j],q[i])
      this.face(c,q[i],q[j],[x,t,z])
    }
    this.face(c,[l+b,y,k+b],[r-b,y,k+b],[r-b,y,f-b],[l+b,y,f-b])
  }

  // Battered jambs and a round-headed opening with a continuous soffit.
  arch(c:number,half:number,r:number,spring:number,rise:number,h:number,d:number,n=14) {
    const arc=(u:number,z:number):P=>[-r*Math.cos(pi*u),spring+rise*Math.sin(pi*u),z]
    for(const s of sides) {
      const f=s*d/2
      this.patch(c,n,1,(u,v)=>{
        const [x,y]=arc(s>0?u:1-u,f)
        return [x,v?h:y,f]
      })
      for(const k of sides) {
        const a=s*k>0?r:half,b=s*k>0?half:r
        this.face(c,[k*a,0,f],[k*b,0,f],[k*b,h,f],[k*a,h,f])
      }
      this.face(c,[s*r,0,-f],[s*r,0,f],[s*r,spring,f],[s*r,spring,-f])
      this.face(c,[s*half,0,f],[s*half,0,-f],[s*half,h,-f],[s*half,h,f])
    }
    this.patch(c,n,1,(u,v)=>arc(1-u,d*(.5-v)),.52)
    this.face(c,[-half,h,d/2],[half,h,d/2],[half,h,-d/2],[-half,h,-d/2])
  }

  mould(c:number,r:number,spring:number,rise:number,w:number,d:number,n=16) {
    const arc=(u:number,v:number,z:number):P=>[-(r+v)*Math.cos(pi*u),spring+(rise+v)*Math.sin(pi*u),z]
    this.patch(c,n,1,(u,v)=>arc(u,v*w,d))
    this.patch(c,n,1,(u,v)=>arc(1-u,0,d*(1-v)),.5)
    this.patch(c,n,1,(u,v)=>arc(u,w,d*(1-v)),.5)
    for(const s of sides) this.slab(c,s*(r+w/2),0,d*.45,w,spring,d*1.1,.05)
  }

  pane(c:number,r:number,spring:number,rise:number,z=0) {
    this.patch(c,10,1,(u,v)=>[-r*Math.cos(pi*u),v*(spring+rise*Math.sin(pi*u)),z])
  }

  // Rings include the turned bases, necks, abaci and the entasis of the shaft.
  column(c:number,r:number,h:number,n=16) {
    this.slab(c,0,0,0,2.94*r,.55*r,2.94*r)
    this.turn(c,0,0,[[.51*r,1.34*r],[.73*r,1.38*r],[.88*r,1.14*r],[1.18*r,1.09*r],
      [1.3*r,1.22*r],[1.52*r,1.17*r],[1.59*r,r],[.34*h,.964*r],[h-2.1*r,.78*r],
      [h-2*r,.94*r],[h-1.81*r,.88*r],[h-1.74*r,.81*r],[h-r,1.16*r],
      [h-.93*r,1.31*r],[h-.71*r,1.29*r],[h-.47*r,1.51*r]],n)
    this.slab(c,0,h-.48*r,0,3.2*r,.48*r,3.2*r)
  }
}

export class Body {
  private parts:BufferGeometry[]=[]

  add(g:BufferGeometry,m=new Matrix4()) {
    const part=g.index?g.toNonIndexed():g.clone()
    for(const key in part.attributes) if(key!=='position') part.deleteAttribute(key)
    this.parts.push(part.applyMatrix4(m))
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,m=new Matrix4()) {
    this.add(new BoxGeometry(w,h,d).translate(x,y+h/2,z),m)
  }
  post(x:number,y:number,z:number,r:number,h:number,n=10) {
    this.add(new CylinderGeometry(r,r,h,n).translate(x,y+h/2,z))
  }
  face(corners:P[]) {
    const form=new Form('soffit')
    for(let i=2;i<corners.length;i++) form.face(0,corners[0],corners[i-1],corners[i])
    this.add(form.geometry())
  }
  bake(ctx:BakeContext) { ctx.collider('masonry',mergeGeometries(this.parts)) }
}

export function stair(m:Stone,body:Body,c:number,x:number,y:number,z:number,w:number,h:number,length:number,yaw=0) {
  const count=Math.round(h/.18),rise=h/count,run=length/count
  const mat=pose(x,y,z,yaw)
  m.at(mat,()=>{
    for(let i=0;i<count;i++) {
      const z=-(i+.5)*run
      m.slab(c,0,-.22,z,w,(i+1)*rise+.22,run,.041)
      body.box(0,-.22,z,w,(i+1)*rise+.22,run,mat)
    }
  })
}

export function seat(ctx:BakeContext,name:string,m:Form,position:P) {
  const geometry=m.geometry().translate(...new Vector3(...position).negate().toArray())
  ctx.mesh({name,geometry,position,ink:0,tone:1})
}

// Authored instances share one light response across all cells, even at dusk.
export function sources(ctx:BakeContext,name:string,m:Form,matrices:Matrix4[]) {
  ctx.mesh({name,position:[0,0,0],geometry:m.geometry(),ink:0,tone:1},{repeated:true,authored:true})
  ctx.place(name,matrices)
  const transforms=new Float32Array(matrices.length*16)
  matrices.forEach((mat,i)=>mat.toArray(transforms,16*i))
  ctx.texture(name,16,matrices.length,new Uint8Array(transforms.buffer))
}
