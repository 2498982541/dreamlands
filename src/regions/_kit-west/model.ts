import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, Float32BufferAttribute, LatheGeometry, Matrix4,
  Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Vec3 } from '../../core/frames.ts'
import type { Bake, BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { strokes } from '../../../tools/bake/strokes/index.ts'

export const inputs=['src/regions/_kit-west/*.ts']
export const pose=(x:number,y:number,z:number,a=0,s=1)=>
  new Matrix4().makeRotationY(a).scale(new Vector3(s,s,s)).setPosition(x,y,z)
const up=new Vector3(0,1,0)
export const block=(x:number,y:number,z:number,w:number,h:number,d:number,a=0)=>
  new BoxGeometry(w,h,d).applyMatrix4(pose(x,y+h/2,z,a))

export function grid(cols:number,rows:number,point:(u:number,v:number)=>Vec3) {
  const p:number[]=[],ix:number[]=[]
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
    const k=p.length/3
    p.push(...point(i/cols,j/rows))
    if(i && j) ix.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(p,3))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}

// Which ink, and with it which material of the site, a colour of the model stands for.
let inks=new Map<number,number>()

export class Parts {
  pieces:BufferGeometry[]=[]
  add(c:number,g:BufferGeometry) {
    const n=g.attributes.position.count
    const colour=new Color(c),rgb=new Float32Array(n*3)
    for(let i=0;i<n;i++) colour.toArray(rgb,3*i)
    g.setAttribute('color',new Float32BufferAttribute(rgb,3))
    const tones=new Float32Array(n*2).fill(1), own=inks.get(c)??0
    for(let i=0;i<n;i++) tones[2*i]=own
    g.setAttribute('inkTone',new Float32BufferAttribute(tones,2))
    g.deleteAttribute('uv')
    if(!g.index) g.setIndex(Array.from({length:n},(_,i)=>i))
    this.pieces.push(g)
    return g
  }
  box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,a=0) {
    return this.add(c,block(x,y,z,w,h,d,a))
  }
  post(c:number,x:number,y:number,z:number,r:number,h:number,end=r,n=10) {
    return this.add(c,new CylinderGeometry(end,r,h,n).translate(x,y+h/2,z))
  }
  rod(c:number,a:Vec3,b:Vec3,r:number,end=r,n=6) {
    const v=new Vector3(...b).sub(new Vector3(...a))
    const g=new CylinderGeometry(end,r,v.length(),n)
    const rot=new Quaternion().setFromUnitVectors(up,v.clone().normalize())
    v.multiplyScalar(.5)
    return this.add(c,g.applyQuaternion(rot).translate(a[0]+v.x,a[1]+v.y,a[2]+v.z))
  }
  // A bough or a trunk in one curve, thinner towards its end.
  tube(c:number,points:readonly Vec3[],radius:(t:number)=>number,sides=12,steps=points.length*4) {
    const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p))), axis=new Vector3(), across=new Vector3(1,0,0), other=new Vector3()
    const rings=Array.from({length:steps+1},(_,j)=>{
      curve.getTangent(j/steps,axis)
      other.crossVectors(axis,across).normalize()
      across.crossVectors(other,axis).normalize()
      return {at:curve.getPoint(j/steps),a:across.clone(),b:other.clone(),r:radius(j/steps)}
    })
    const g=grid(sides,steps,(u,v)=>{
      const {at,a,b,r}=rings[Math.round(v*steps)], t=-u*2*Math.PI
      return at.clone().addScaledVector(a,r*Math.cos(t)).addScaledVector(b,r*Math.sin(t)).toArray()
    })
    const n=g.attributes.normal
    for(let j=0;j<=steps;j++) { const k=j*(sides+1), l=k+sides // close the seam
      const x=n.getX(k)+n.getX(l),y=n.getY(k)+n.getY(l),z=n.getZ(k)+n.getZ(l),d=Math.hypot(x,y,z)
      n.setXYZ(k,x/d,y/d,z/d)
      n.setXYZ(l,x/d,y/d,z/d)
    }
    return this.add(c,g)
  }
  oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number,n=8,a=0) {
    return this.add(c,new SphereGeometry(1,n,Math.ceil(n*.62)).scale(w,h,d).rotateY(a).translate(x,y,z))
  }
  ring(c:number,x:number,y:number,z:number,r:number,t:number,n=16) {
    return this.add(c,new TorusGeometry(r,t,5,n).rotateX(-Math.PI/2).translate(x,y,z))
  }
  turn(c:number,x:number,y:number,z:number,profile:number[][],n=16) {
    return this.add(c,new LatheGeometry(profile.map(([r,h])=>new Vector2(r,h)),n).translate(x,y,z))
  }
  join(part:Parts,m:Matrix4) {
    this.pieces.push(part.geometry().applyMatrix4(m))
  }
  geometry() {
    return mergeGeometries(this.pieces)
  }
}

const zero:Vec3=[0,0,0]
export class Build extends Parts {
  ctx:BakeContext
  rng:()=>number
  horizon=new Parts()
  solid=new Parts()
  constructor(ctx:BakeContext) {
    super()
    this.ctx=ctx
    this.rng=random(ctx.site.id)
  }
  surface(name:string,parts:Parts,position:Vec3=zero) {
    return {name,position,geometry:strokes(parts.geometry(),inks.size ? {strata:[0,1,0]} : {axis:[0,1,0]}),ink:0,tone:1}
  }
  show(name:string,parts:Parts,position:Vec3=zero) {
    this.ctx.mesh(this.surface(name,parts,position))
  }
  repeat(name:string,parts:Parts,matrices:Matrix4[]) {
    this.ctx.mesh(this.surface(name,parts),{repeated:true})
    this.ctx.place(name,matrices)
  }
  effect(name:string,parts:Parts,position:Vec3=zero) {
    this.ctx.mesh(this.surface(name,parts,position),{repeated:true,authored:true})
    this.ctx.place(name,[pose(...position)])
  }
  floor(c:number,x:number,y:number,z:number,w:number,h:number,d:number,a=0) {
    this.solid.add(c,this.box(c,x,y,z,w,h,d,a).clone())
  }
  finish() {
    const {site}=this.ctx
    this.show(site.anchors[site.id].landmark!,this)
    this.ctx.silhouette(this.surface('outline',this.horizon))
    this.ctx.collider('stone',this.solid.geometry())
  }
}
// Colours by ink: the first list has the first material of the site, and so on.
export const build=(make:(b:Build)=>void,stuff:readonly (readonly number[])[]=[]):Bake=>async ctx=>{
  inks=new Map(stuff.flatMap((list,i)=>list.map(c=>[c,i] as const)))
  const b=new Build(ctx)
  make(b)
  b.finish()
}

export function ramp(b:Build,c:number,a:Vec3,d:Vec3,width:number,depth=.32) {
  const from=new Vector3(...a), v=new Vector3(...d).sub(from)
  const yaw=Math.atan2(v.x,v.z)
  const angle=-Math.atan2(v.y,Math.hypot(v.x,v.z))
  const g=block(0,-depth,0,width,depth,v.length()).rotateX(angle).rotateY(yaw)
  const middle=from.addScaledVector(v,.5)
  g.translate(...middle.toArray())
  b.add(c,g)
  b.solid.add(c,g.clone())
}
