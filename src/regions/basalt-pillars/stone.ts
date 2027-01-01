import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'

const rock=0, block=2, ground=3
const up = new Vector3(0,1,0), across = new Vector3(1,0,0), north = new Vector3(0,0,-1)

export class Stone {
  xyz: number[] = []
  normals: number[] = []
  flow: number[] = []
  chart: number[] = []
  tones: number[] = []
  uv: number[] = []
  private indices: number[] = []
  private bed = new Map<Vec3,number>()

  // edges rises to .45 at an upper edge that catches the light.
  tri(a: Vec3,b: Vec3,c: Vec3,tone: number,kind=rock,edges=[0,0,0]) {
    const o = new Vector3(...a)
    const n = new Vector3(...b).sub(o).cross(new Vector3(...c).sub(o)).normalize()
    if (!n.lengthSq()) return
    const seed = kind===ground ? north : Math.abs(n.y)>.86 ? across : up
    const u = seed.clone().projectOnPlane(n).normalize(), v = new Vector3().crossVectors(n,u)
    for (const [i,p] of [a,b,c].entries()) {
      // A single chart lets the LOD simplifier collapse the interior of the
      // road while locking the edges against the cliff and the precipice.
      const shared = kind===ground ? this.bed.get(p) : undefined
      if (shared!==undefined) {
        this.indices.push(shared)
        continue
      }
      this.indices.push(this.xyz.length/3)
      if (kind===ground) this.bed.set(p,this.xyz.length/3)
      this.xyz.push(...p)
      this.normals.push(...n)
      this.flow.push(...u,0)
      // Keep the cut continuous across the small changes of grade in the path.
      if (kind===ground) this.chart.push(-p[2],-p[0])
      else this.chart.push(u.dot(o.set(...p)),v.dot(o))
      this.tones.push(1,tone)
      this.uv.push(p[1],kind+edges[i])
    }
  }

  quad(a: Vec3,b: Vec3,c: Vec3,d: Vec3,tone: number,kind=rock,[i,j,k,l]=[0,0,0,0]) {
    this.tri(a,b,c,tone,kind,[i,j,k])
    const o=new Vector3(...a), n=new Vector3(...b).sub(o).cross(new Vector3(...c).sub(o))
    const flat=kind===block && n.lengthSq()>0 && Math.abs(new Vector3(...d).sub(o).dot(n.normalize()))<1e-6
    if (!flat) { this.tri(a,c,d,tone,kind,[i,k,l]); return }
    // A dressed face needs four corners, not six.
    const at=this.xyz.length/3
    this.indices.push(at-3,at-1,at)
    this.xyz.push(...d)
    this.normals.push(...this.normals.slice(-3))
    this.flow.push(...this.flow.slice(-4))
    const u=new Vector3(...this.flow.slice(-4,-1)), v=new Vector3().crossVectors(n,u)
    o.set(...d)
    this.chart.push(u.dot(o),v.dot(o))
    this.tones.push(1,tone)
    this.uv.push(d[1],kind+l)
  }

  geometry() {
    const g = new BufferGeometry()
    for (const [name,data,size] of [
      ['position',this.xyz,3],['normal',this.normals,3],['flow',this.flow,4],['strokeUv',this.chart,2],
      ['inkTone',this.tones,2],['uv',this.uv,2],
    ] as const) g.setAttribute(name,new Float32BufferAttribute(data,size))
    return g.setIndex(this.indices)
  }
}
