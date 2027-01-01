import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { step } from '../../core/mesh.ts'
import { drop, pick, scatter, seat, slabs, stones, pebbles, type Bed } from './rocks.ts'

export const inputs=['src/regions/_kit-rock/{mass,rocks}.ts']
const tau=2*Math.PI
const zero:Vec3=[0,0,0]
const {sin,cos,abs}=Math
type Patch=(u:number,v:number)=>Vec3

// The bedding planes climb at a shallow angle through several adjacent spurs.
// At a joint one side shears away, leaving the upper bed unsupported.
export function shelf(x:number) {
  const t=x-Math.floor(x)
  return Math.min(1,t*5)-t
}

export class Mass {
  private xyz:number[]=[]
  private faces:number[]=[]
  private chart:number[]=[]

  patch(cols:number,rows:number,point:Patch) {
    const start=this.xyz.length/3
    const stride=cols+1
    let t=0
    const a=new Vector3(),b=new Vector3()
    for(let j=0;j<=rows;j++) {
      let s=0
      for(let i=0;i<=cols;i++) {
        const k=start+j*stride+i
        a.fromArray(point(i/cols,j/rows))
        if(i) s+=a.distanceTo(b.fromArray(this.xyz,3*(k-1)))
        else if(j) t+=a.distanceTo(b.fromArray(this.xyz,3*(k-stride)))
        this.xyz.push(...a)
        this.chart.push(s,t)
        if(i && j) this.faces.push(k-stride-1,k-stride,k-1,k-1,k-stride,k)
      }
    }
  }

  // Build both sides of a high ridge as one continuous skin. Long views
  // down a defile would otherwise draw every overlapping spur to the horizon.
  ridge(cols:number,crest:(u:number,t:number)=>Vec3,width:number,seed:number) {
    const [x,,z]=crest(0,0), [a,,b]=crest(1,0)
    const angle=Math.atan2(b-z,a-x)
    this.patch(cols,36,(u,v)=>{
      const k=1-2*v, t=1-abs(k)
      const [x,y,z]=crest(u,t)
      const f=u*cols, phase=seed+f*.43+.7*t
      const joint=abs(sin(phase+.44*sin(2.1*phase)+.42*t))+.48*abs(cos(f*1.64+seed+t))
      const lip=shelf(6.4*t+.21*sin(phase)+.24*joint)
      const w=width*(.46+.39*joint+.31*lip+.091*sin(3*phase+t))*Math.sign(k)
        *Math.min(1,f/5,(cols-f)/5)*abs(k)**.41
      return [x-w*sin(angle),y+.11*w*cos(phase),z+w*cos(angle)]
    })
  }

  // A steep spur. The big flutes split into smaller joint faces. The cap
  // slopes back into the hill instead of ending in a point or a flat disc.
  spur(x:number,y:number,z:number,w:number,h:number,d:number,lean:number,seed:number,n=16) {
    const a0=seed*1.73
    const ring=(u:number,t:number):Vec3=>{
      const a=tau*u, c=cos(a), s=sin(a)
      const joint=a*3+a0+.31*t
      const fold=abs(sin(joint+.48*sin(a*4+seed)))+.45*abs(cos(a*7+seed-t*.87))
      const rim=1-.48*t+.16*shelf(3.6*t+.32*s+.11*c+seed)+.053*sin(19*t+a*4)
      const r=rim*(.69+fold*.32+.061*sin(13*a+seed))
      return [x+w*(s*r+lean*t),y+h*(t+.087*s-.094*c+.041*sin(a*4+seed)),z+d*(c*r-.23*t)]
    }
    this.patch(n,9,(u,v)=>ring(u,[-.55,-.11,.12,.29,.33,.54,.72,.77,.96,1][Math.round(v*9)]))
    this.patch(n,1,(u,t)=>t?[x+w*(lean-.11),y+h*1.11,z-.27*d]:ring(u,1))
  }

  geometry(scale=1) {
    const xyz=Float32Array.from(this.xyz,x=>Math.round(x/scale/step)*step)
    const g=new BufferGeometry().setIndex(this.faces)
    g.setAttribute('position',new Float32BufferAttribute(xyz,3))
    g.computeVertexNormals()
    // A narrow fold can turn past all three averaged normals. Split just
    // that facet so the crevice has a clean lip even after quantisation.
    const p=g.attributes.position,n=g.attributes.normal
    const a=new Vector3(),b=new Vector3(),c=new Vector3(),d=new Vector3()
    const points=Array.from(xyz),normals=Array.from(n.array),uv=this.chart.slice(),index:number[]=[]
    for(let j=0;j<this.faces.length;j+=3) {
      a.fromBufferAttribute(p,this.faces[j])
      b.fromBufferAttribute(p,this.faces[j+1]).sub(a).cross(c.fromBufferAttribute(p,this.faces[j+2]).sub(a))
      if(!b.lengthSq()) continue
      b.normalize()
      for(let i=j;i<j+3;i++) {
        const k=this.faces[i]
        if(d.fromBufferAttribute(n,k).dot(b)>=.18) { index.push(k); continue }
        index.push(points.length/3)
        points.push(p.getX(k),p.getY(k),p.getZ(k))
        normals.push(...b)
        uv.push(this.chart[k*2],this.chart[k*2+1])
      }
    }
    return g.setIndex(index).setAttribute('position',new Float32BufferAttribute(points,3))
      .setAttribute('normal',new Float32BufferAttribute(normals,3)).setAttribute('strokeUv',new Float32BufferAttribute(uv,2))
  }

  emit(ctx:BakeContext,name:string,scale=4) {
    const geometry=this.geometry(scale)
    ctx.mesh({name,geometry,position:zero,ink:0,tone:1},{repeated:true,authored:true})
    ctx.place(name,[new Matrix4().makeScale(scale,scale,scale)])
  }
}

export class Talus {
  private bed:Bed={}
  rng:()=>number
  ground:(x:number,z:number)=>number
  constructor(rng:()=>number,ground:(x:number,z:number)=>number) { this.rng=rng; this.ground=ground }
  stone(x:number,z:number,w:number) {
    const {ground,rng}=this
    const name=pick(w>.8?slabs:w>.18?stones:pebbles,rng)
    const n=new Vector3(ground(x-.5,z)-ground(x+.5,z),1,ground(x,z-.5)-ground(x,z+.5)).normalize()
    drop(this.bed,name,seat(name,x,ground(x,z)-.09*w,z,w,rng,n.toArray()))
  }
  emit(ctx:BakeContext) {
    scatter(ctx,this.bed,{prefix:'debris-',cellSize:80,tint:.72})
  }
}
