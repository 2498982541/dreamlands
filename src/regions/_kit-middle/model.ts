import { BoxGeometry, Matrix4, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Bake, BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { Form, pose, zero, type P } from '../_kit-coast/form.ts'
import { pi, sides } from './plan.ts'

export { pose, zero, type P }
export const inputs=['src/regions/_kit-middle/*.ts','src/regions/_kit-coast/form.ts',
  'src/regions/_kit-ulthar/{shell,parts}.ts','docs/world/locations.json','content/world/harbours.json']

export class Shape extends Form {
  private planes:number[]=[]
  private materials:[number,number,number][]=[]
  ink(index:number,draw:()=>void) {
    const start=this.vertices
    draw()
    this.materials.push([index,start,this.vertices])
  }
  override face(c:number,a:P,b:P,d:P,e:P=a) {
    this.planes.push(this.vertices)
    super.face(c,a,b,d,e)
  }

  override geometry() {
    const g=super.geometry()
    const {position,normal,flow,strokeUv,inkTone}=g.attributes
    for(const [index,start,end] of this.materials)
      for(let i=start;i<end;i++) inkTone.setX(i,index)
    const u=new Vector3(),v=new Vector3(),p=new Vector3()
    // Coplanar blocks share one origin, including separate runs either side of a reveal.
    for(const i of this.planes) {
      u.fromBufferAttribute(flow,i)
      v.fromBufferAttribute(normal,i+1).cross(u).normalize()
      for(let j=i;j<i+4;j++) {
        p.fromBufferAttribute(position,j)
        strokeUv.setXY(j,p.dot(u),p.dot(v))
        flow.setXYZW(j,u.x,u.y,u.z,0)
      }
    }
    return g
  }

  // A bevelled perimeter and two smaller end courses. Keep the broad faces planar.
  block(c:number,x:number,y:number,z:number,w:number,h:number,d:number,bevel=.065) {
    const b=Math.min(bevel,w*.21,h*.21,d*.21),u=w/2-b,v=d/2-b
    const corners=[[-1,1],[1,1],[1,-1],[-1,-1]]
    const ring=(t:number,e:number)=>corners.flatMap(([i,j])=>{
      const a:P=[x+i*(u+e),t,z+j*v], f:P=[x+i*u,t,z+j*(v+e)]
      return i===j?[f,a]:[a,f]
    })
    const lo=ring(y+b,b),hi=ring(y+h-b,b)
    const foot=ring(y,0),crown=ring(y+h,0)
    for(let i=0;i<8;i++) {
      const k=(i+1)%8
      this.face(c,lo[i],lo[k],hi[k],hi[i])
      if(i%2) {
        this.face(c,foot[i],foot[k],lo[k],lo[i])
        this.face(c,hi[i],hi[k],crown[k],crown[i])
      } else {
        this.face(c,foot[i],lo[k],lo[i])
        this.face(c,hi[i],hi[k],crown[i])
      }
    }
    this.face(c,crown[0],crown[2],crown[4],crown[6])
    this.face(c,foot[6],foot[4],foot[2],foot[0])
  }

  arch(c:number,x:number,y:number,z:number,r:number,rise:number,thick:number,d:number,n=16) {
    const p=(i:number,b:number,k:number):P=>{
      const a=pi*i
      return [x+Math.cos(a)*(r+b),y+Math.sin(a)*(rise+b),z+k*d/2]
    }
    for(const k of sides) {
      this.patch(c,n,1,(u,v)=>p(k>0?1-u:u,thick*v,k))
      this.patch(c,n,1,(u,v)=>p(k>0?u:1-u,k>0?thick:0,2*v-1))
    }
  }
}

export const body=(x:number,y:number,z:number,w:number,h:number,d:number,a=0)=>
  new BoxGeometry(w,h,d).applyMatrix4(pose(x,y+h/2,z,a))

export class Works {
  ctx:BakeContext
  rand:()=>number
  distant:Form
  solids:BufferGeometry[]=[]
  private surfaces=new Map<string,Shape>()
  constructor(ctx:BakeContext) {
    this.ctx=ctx
    this.distant=new Form(ctx.site.id)
    this.rand=random(ctx.site.id)
  }
  part(name:string) {
    if(!this.surfaces.has(name)) this.surfaces.set(name,new Shape(name))
    return this.surfaces.get(name)!
  }
  solid(x:number,y:number,z:number,w:number,h:number,d:number,a=0) {
    this.solids.push(body(x,y,z,w,h,d,a))
  }
  repeat(name:string,model:Form,placements:Matrix4[],span=160) {
    // Centre the first cell on the town so one courtyard needs one draw per material.
    const b=span/2
    const shift=new Matrix4().makeTranslation(b,b,b)
    this.ctx.mesh({name,geometry:model.geometry(),position:[-b,-b,-b],ink:0,tone:1},{repeated:true,cellSize:span})
    this.ctx.place(name,placements.map(m=>shift.clone().multiply(m)))
  }
  effect(name:string,draw:(f:Shape)=>void,position:P=zero) {
    const f=new Shape(name)
    draw(f)
    this.ctx.mesh({name,position,geometry:f.geometry(),ink:0,tone:1},{repeated:true,authored:true})
    this.ctx.place(name,[pose(...position)])
  }
  finish() {
    for(const [name,f] of this.surfaces)
      this.ctx.mesh({name,geometry:f.geometry(),position:zero,ink:0,tone:1})
    this.ctx.silhouette({name:'horizon',geometry:this.distant.geometry(),position:zero,ink:0,tone:1})
    if(this.solids.length) this.ctx.collider('walls',mergeGeometries(this.solids.map(g=>{
      for(const key of Object.keys(g.attributes)) if(key!=='position') g.deleteAttribute(key)
      return g
    })))
  }
}
export const build=(make:(w:Works)=>void):Bake=>async ctx=>{
  const w=new Works(ctx)
  make(w)
  w.finish()
}

export function ramp(w:Works,name:string,c:number,a:P,b:P,width:number,depth=.4) {
  const v=new Vector3(...b).sub(new Vector3(...a))
  const m=pose(a[0]+v.x/2,a[1]+v.y/2,a[2]+v.z/2,Math.atan2(v.x,v.z))
    .multiply(new Matrix4().makeRotationX(-Math.atan2(v.y,Math.hypot(v.x,v.z))))
  const f=w.part(name)
  f.at(m,()=>f.block(c,0,-depth,0,width,depth,v.length()))
  w.solids.push(body(0,-depth,0,width,depth,v.length()).applyMatrix4(m))
}
