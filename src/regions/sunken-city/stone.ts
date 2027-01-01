import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Matrix4,
  Quaternion, SphereGeometry, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Vec3 } from '../../core/frames.ts'
import { tau } from './plan.ts'

export const chalk=0xe5dab8,stone=0x999e94,slate=0x485d67,gold=0xe1af60,patina=0x518c87,
  basalt=0x465058,black=0x1a212b,weed=0x747635
export const sides=[-1,1]
export const place=(x:number,y:number,z:number,yaw=0,sx=1,sy=sx,sz=sx)=>
  new Matrix4().makeRotationY(yaw).scale(new Vector3(sx,sy,sz)).setPosition(x,y,z)
export const box=(x:number,y:number,z:number,w:number,h:number,d:number)=>
  new BoxGeometry(w,h,d).translate(x,y+h/2,z)
export const drum=(r:number,a:number,b:number,n=24,top=r)=>
  new CylinderGeometry(top,r,b-a,n).translate(0,(a+b)/2,0)
export const oval=(x:number,y:number,z:number,a:number,b:number,c:number,n=10)=>
  new SphereGeometry(1,n,Math.max(4,n/2)).scale(a,b,c).translate(x,y,z)

export function rod(a:Vec3,b:Vec3,r:number,end=r,n=8) {
  const d=new Vector3(...b).sub(new Vector3(...a))
  const g=new CylinderGeometry(end,r,d.length(),n)
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),d.normalize()))
  return g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
}

export function sheet(w:number,h:number,point:(i:number,j:number)=>Vec3) {
  const p=[],idx=[]
  for(let j=0;j<=h;j++) for(let i=0;i<=w;i++) {
    const a=p.length/3
    p.push(...point(i,j))
    if(i*j) idx.push(a-w-2,a-w-1,a-1,a-1,a-w-1,a)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(p,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export type Ring=[y:number,rx:number,rz?:number,z?:number,x?:number]
export function turn(rows:Ring[],n=24,angle=tau,phase=0) {
  return sheet(n,rows.length-1,(i,j)=>{
    const [y,r,s=r,z=0,x=0]=rows[j],a=phase+i*angle/n
    return [x+r*Math.sin(a),y,z+s*Math.cos(a)]
  })
}

export function hoop(r:number,y:number,w:number,h:number,n=48) {
  return turn([[y,r-w],[y,r],[y+h,r],[y+h,r-w],[y,r-w]],n)
}

// Small gaps between the last joints and the lintel let the edge crumble.
export function vault(span:number,rise:number,thick:number,depth:number,n=12) {
  return sheet(n,4,(i,j)=>{
    const a=i*Math.PI/n, t=j===1||j===2?thick:0
    return [(span+t)*Math.cos(a),(rise+t)*Math.sin(a),j===1||j===0||j===4?depth/2:-depth/2]
  })
}

export class Work {
  pieces:BufferGeometry[]=[]
  solids:BufferGeometry[]=[]
  add(g:BufferGeometry,c:number,solid=false) {
    if(solid) this.solids.push(g.clone())
    const rgb=new Color(c)
    const a=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<a.length;i+=3) rgb.toArray(a,i)
    g.deleteAttribute('uv')
    g.setAttribute('color',new Float32BufferAttribute(a,3))
    if(!g.index) g.setIndex(Array.from({length:a.length/3},(_,i)=>i))
    this.pieces.push(g)
    return g
  }
  join() { return mergeGeometries(this.pieces) }
}

export function joinSolids(pieces:BufferGeometry[]) {
  for(const g of pieces) {
    g.deleteAttribute('uv')
    g.deleteAttribute('normal')
  }
  return mergeGeometries(pieces)
}
