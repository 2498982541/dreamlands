import { Float32BufferAttribute, Vector3, type BufferGeometry, type Matrix4 } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Vec3 } from '../../core/frames.ts'
import { Paint } from '../hatheg-kla/paint.ts'

// The materials of the village in the order of the lists in plan.ts. A colour of the model names its stuff.
const stuff:readonly (readonly number[])[]=[
  [0xffe1b7,0xdfa87b,0xccb792,0xf2c294],
  [0xc89857,0xc99752,0xb87942,0xab8348,0xddaa63,0xd9a861,0xffdb86,0x8a5e3b,0x996538,0x926034,0xaa7247],
  [0x90847a,0xad9380,0x857973,0xa6978c,0x807b7b,0xc3aa8f,0xb19374,0x9b8479],
  [0x907361,0x73544a,0xac8d6e],
  [0xa54f32],
  [0x845735],
]
export const wood=6
const inks=new Map(stuff.flatMap((list,i)=>list.map(c=>[c,i] as const)))
const n=new Vector3(), u=new Vector3(), v=new Vector3(), p=new Vector3(), up=new Vector3(0,1,0)

// Walls with level courses, thatch that runs down the roof, soft folds instead of facets.
export class Croft extends Paint {
  private codes:number[]=[]
  override tri(a:Vec3,b:Vec3,c:Vec3,rgb:number,light=1) {
    super.tri(a,b,c,rgb,light)
    const code=inks.get(rgb)??wood
    this.codes.push(code,code,code)
  }
  override add(other:Croft,m:Matrix4) {
    super.add(other,m)
    this.codes.push(...other.codes)
  }
  override geometry(scale=1):BufferGeometry {
    const g=toCreasedNormals(super.geometry(scale),.62), {position,flow,strokeUv}=g.attributes, tones=new Float32Array(position.count*2)
    for(let i=0;i<position.count;i+=3) {
      p.fromBufferAttribute(position,i)
      n.subVectors(u.fromBufferAttribute(position,i+1),p).cross(v.fromBufferAttribute(position,i+2).sub(p)).normalize()
      if(Math.abs(n.y)>.97) u.set(1,0,0).projectOnPlane(n).normalize()
      else u.crossVectors(up,n).normalize()
      v.crossVectors(n,u)
      for(let k=i;k<i+3;k++) {
        p.fromBufferAttribute(position,k)
        strokeUv.setXY(k,p.dot(u)*scale,p.dot(v)*scale)
        flow.setXYZW(k,u.x,u.y,u.z,0)
        tones.set([this.codes[k],1],2*k)
      }
    }
    return g.setAttribute('inkTone',new Float32BufferAttribute(tones,2)) as BufferGeometry
  }
}
