import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'

export const rock=0, gold=4, black=5
const up=new Vector3(0,1,0), across=new Vector3(1,0,0)

export class Stone {
  private xyz:number[]=[]
  private normals:number[]=[]
  private flow:number[]=[]
  private chart:number[]=[]
  private tones:number[]=[]
  private kinds:number[]=[]

  tri(a:Vec3,b:Vec3,c:Vec3,tone:number,kind=rock) {
    const o=new Vector3(...a)
    const n=new Vector3(...b).sub(o).cross(new Vector3(...c).sub(o)).normalize()
    if(!n.lengthSq()) return
    const u=(Math.abs(n.y)>.86 ? across : up).clone().projectOnPlane(n).normalize(), v=new Vector3().crossVectors(n,u)
    for(const p of [a,b,c]) {
      this.xyz.push(...p)
      this.normals.push(...n)
      this.flow.push(...u,0)
      this.chart.push(u.dot(o.set(...p)),v.dot(o))
      this.tones.push(1,tone)
      this.kinds.push(0,kind)
    }
  }

  quad(a:Vec3,b:Vec3,c:Vec3,d:Vec3,tone:number,kind=rock) {
    this.tri(a,b,c,tone,kind)
    this.tri(a,c,d,tone,kind)
  }

  box(x: number,y: number,z: number,w: number,h: number,d: number,tone: number,kind=rock) {
    const a: Vec3=[x,y,z], b: Vec3=[x+w,y,z], c: Vec3=[x+w,y,z+d], e: Vec3=[x,y,z+d]
    const f: Vec3=[x,y+h,z], g: Vec3=[x+w,y+h,z], j: Vec3=[x+w,y+h,z+d], k: Vec3=[x,y+h,z+d]
    this.quad(a,b,g,f,tone,kind)
    this.quad(b,c,j,g,tone*.8,kind)
    this.quad(c,e,k,j,tone,kind)
    this.quad(e,a,f,k,tone*.8,kind)
    this.quad(f,g,j,k,tone,kind)
    this.quad(a,e,c,b,tone,kind)
  }

  // Dressed by men and set down in the pass, where little of the sky comes in.
  geometry() {
    const g=new BufferGeometry(), count=this.xyz.length/3
    for(const [name,data,size] of [
      ['position',this.xyz,3],['normal',this.normals,3],['flow',this.flow,4],['strokeUv',this.chart,2],
      ['inkTone',this.tones,2],['uv',this.kinds,2],
    ] as const) g.setAttribute(name,new Float32BufferAttribute(data,size))
    return g.setAttribute('color',new Float32BufferAttribute(Array.from({length:count},()=>[.1,.5,1]).flat(),3))
  }

  emit(ctx:BakeContext,name:string,position:Vec3=[0,0,0]) {
    const geometry=this.geometry().translate(-position[0],-position[1],-position[2])
    ctx.mesh({name,geometry,position,ink:1,tone:1})
  }
}

// The shader works in space, but every face needs a chart that never
// collapses. Any slanted projection will do.
export const slant=(x:number,y:number,z:number)=>[x*.7311+y*.4127+z*.2239,z*.8713-x*.1931+y*.5417] as const
export function attributes(g:BufferGeometry) {
  const p=g.attributes.position
  const chart=Array.from({length:p.count},(_,i)=>slant(p.getX(i),p.getY(i),p.getZ(i))).flat()
  return g.setAttribute('strokeUv',new Float32BufferAttribute(chart,2))
}

// The hull of a few points on a squeezed ball breaks like onyx does.
export function boulder(rng:()=>number,points:number,sky:number) {
  const hull=new ConvexGeometry(Array.from({length:points},(_,i)=>{
    const y=1-2*(i+.5)/points, a=i*2.4+rng()*1.3, r=Math.sqrt(1-y*y), k=.44+.13*rng()
    return new Vector3(r*Math.cos(a)*k,y*k,r*Math.sin(a)*k)
  }))
  const count=hull.attributes.position.count
  hull.setAttribute('color',new Float32BufferAttribute(Array.from({length:count},()=>[sky*.6,sky,1]).flat(),3))
  return attributes(hull)
}

export function scatter(ctx:BakeContext,name:string,geometry:BufferGeometry,matrices:Matrix4[],cellSize?:number) {
  ctx.mesh({name,geometry,position:[0,0,0],ink:0,tone:.6},{repeated:true,cellSize})
  ctx.place(name,matrices)
}
