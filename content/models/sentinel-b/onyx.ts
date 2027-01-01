import { BufferGeometry, Float32BufferAttribute, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { sat, type Stone } from './stone.ts'
import { fracture } from './rock.ts'

// Bake the occlusion before splitting normals. The two sides of a break share its stain.
export function weather({vertices,indices}:Stone){
  const surface=new BufferGeometry()
  surface.setAttribute('position',new Float32BufferAttribute(vertices.flatMap(p=>p.toArray()),3))
  surface.setIndex(indices)
  surface.computeVertexNormals()
  const bvh=new MeshBVH(surface)
  const directions=Array.from({length:28},(_,i)=>{
    const y=2*(i+.5)/28-1,r=Math.sqrt(1-y*y),a=i*2.399963
    return new Vector3(r*Math.sin(a),y,r*Math.cos(a))
  })
  const ray=new Ray(), n=new Vector3()
  return vertices.map((p,i)=>{
    n.fromBufferAttribute(surface.getAttribute('normal'),i)
    ray.origin.copy(p).addScaledVector(n,.25)
    let sky=0,all=0
    for(const dir of directions){
      const w=n.dot(dir)
      if(w<=0) continue
      all+=w
      ray.direction.copy(dir)
      const hit=bvh.raycastFirst(ray,0,.12,170)
      sky+=w*(hit?sat(hit.distance/170):1)
    }
    const {x,y,z}=p
    const bedding=fracture(x/94,(y+.11*x-.23*z)/17,z/83)
    let t=(.1+.9*(sky/all)**1.65)*(.69+.2*n.y+.14*bedding)
    const eyeX=Math.abs(Math.abs(x)-46)-22
    const hollow=(eyeX/11)**2+((y-573-.31*eyeX)/8)**2
    if(z>63 && z<93 && Math.abs(x)<89) t*=1-.96*sat((1.45-hollow)*1.6)
    return t
  })
}
