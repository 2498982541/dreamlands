import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { step } from '../../core/mesh.ts'
import { random } from '../../core/random.ts'

// What the painter lays on a face. The code travels in the first texture coordinate.
export const stuff={plaster:0,tile:1,glass:2,rubble:3,ashlar:4,timber:5,thatch:6,paving:7,leaf:8,shingle:9,lamp:10,field:11}
export type Stuff=keyof typeof stuff
export const ink={
  oak:0x4a3226, beam:0x5d4030, weathered:0x8a7257, stone:0xa39a8c, dark:0x7b7570, pale:0xc9bda5, tile:0xa9532f, ridge:0x9c3d26,
  glass:0x3a4a5c, iron:0x2d2a30, leaf:0x3f6b2c, moss:0x6c7a3a, straw:0xc79a4c, brick:0xa4543a, pot:0xc65a33,
}

// Slivers that the packing lattice would fold over are left out.
const snap=(a:Vector3)=>a.clone().divideScalar(step).round()
const area=new Vector3()
function sound(a:Vector3,b:Vector3,c:Vector3,n:Vector3) {
  const p=snap(a),q=snap(b).sub(p),r=snap(c).sub(p)
  return area.crossVectors(q,r).dot(n)>24
}
const colour=new Color(), u=new Vector3(), v=new Vector3(), n=new Vector3(), w=new Vector3()

export class Shell {
  private points:number[]=[]
  private normals:number[]=[]
  private colours:number[]=[]
  private flows:number[]=[]
  private chart:number[]=[]
  private codes:number[]=[]
  private tones:number[]=[]
  private index:number[]=[]
  private pose=new Matrix4()
  private site=new Matrix4()
  private warp:(p:Vector3)=>void=()=>{}
  rng:()=>number
  run:Vec3|undefined // courses that keep level whatever the first edge does
  constructor(seed:string) { this.rng=random(seed) }

  get triangles() { return this.index.length/3 }

  // Old houses lean. The bend is applied to the whole house, before it is set in the street.
  stand(site:Matrix4,warp:(p:Vector3)=>void,draw:()=>void) {
    this.site=site
    this.warp=warp
    draw()
    this.site=new Matrix4()
    this.warp=()=>{}
  }
  within(m:Matrix4,draw:()=>void) {
    const old=this.pose
    this.pose=old.clone().multiply(m)
    draw()
    this.pose=old
  }
  turned(x:number,yaw:number) { return new Matrix4().makeRotationY(yaw).setPosition(x,0,0) }
  at(x:number,y:number,z:number,yaw:number,draw:()=>void) {
    this.within(new Matrix4().makeRotationY(yaw).setPosition(x,y,z),draw)
  }

  // Counterclockwise from outside. The first edge gives the run of beams and tile courses.
  // A round thing hands over its own normals, one to a corner.
  poly(corners:Vec3[],tint:number,kind:Stuff='plaster',seed=this.rng(),gain=1,round?:Vec3[]) {
    const p=corners.map(c=>{
      const q=new Vector3(...c).applyMatrix4(this.pose)
      this.warp(q)
      return q.applyMatrix4(this.site)
    })
    n.setScalar(0)
    for(let i=2;i<p.length;i++) n.add(v.subVectors(p[i-1],p[0]).cross(w.subVectors(p[i],p[0])))
    if(n.lengthSq()<1e-9) return
    n.normalize()
    if(this.run) u.set(...this.run).transformDirection(this.pose).transformDirection(this.site)
    else u.subVectors(p[1],p[0])
    if(u.lengthSq()<1e-9) u.subVectors(p[2],p[1])
    u.addScaledVector(n,-u.dot(n)).normalize()
    v.crossVectors(n,u)
    const first=this.points.length/3
    colour.setHex(tint).multiplyScalar(gain)
    const tone=.92+.08*this.rng()
    for(const [i,q] of p.entries()) {
      this.points.push(q.x,q.y,q.z)
      if(round) w.set(...round[i]).transformDirection(this.pose).transformDirection(this.site)
      else w.copy(n)
      this.normals.push(w.x,w.y,w.z)
      this.colours.push(Math.min(1,colour.r),Math.min(1,colour.g),Math.min(1,colour.b))
      this.flows.push(u.x,u.y,u.z,0)
      this.chart.push(q.dot(u),q.dot(v))
      this.codes.push(stuff[kind],seed)
      this.tones.push(0,tone)
    }
    for(let i=2;i<p.length;i++) if(sound(p[0],p[i-1],p[i],n)) this.index.push(first,first+i-1,first+i)
  }
  quad(a:Vec3,b:Vec3,c:Vec3,d:Vec3,tint:number,kind?:Stuff,seed?:number,gain?:number,round?:Vec3[]) { this.poly([a,b,c,d],tint,kind,seed,gain,round) }

  // Sides are letters of the faces to draw: f b l r t u (front, back, left, right, top, under).
  box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,kind:Stuff='timber',sides='fblrtu') {
    const l=x-w/2,r=x+w/2,b=y,t=y+h,f=z+d/2,k=z-d/2, s=this.rng(), g=.86+.28*this.rng()
    const tall=h>w
    const face=(a:Vec3,e:Vec3,c:Vec3,o:Vec3)=>tall&&kind==='timber'?this.quad(e,c,o,a,tint,kind,s,g):this.quad(a,e,c,o,tint,kind,s,g)
    if(sides.includes('f')) face([l,b,f],[r,b,f],[r,t,f],[l,t,f])
    if(sides.includes('b')) face([r,b,k],[l,b,k],[l,t,k],[r,t,k])
    if(sides.includes('r')) face([r,b,f],[r,b,k],[r,t,k],[r,t,f])
    if(sides.includes('l')) face([l,b,k],[l,b,f],[l,t,f],[l,t,k])
    if(sides.includes('t')) this.quad([l,t,f],[r,t,f],[r,t,k],[l,t,k],tint,kind,s,g*1.08)
    if(sides.includes('u')) this.quad([l,b,k],[r,b,k],[r,b,f],[l,b,f],tint,kind,s,g*.8)
  }

  // A beam lying on a wall that faces +Z, from a to b, standing proud of it.
  beam(ax:number,ay:number,bx:number,by:number,z:number,width=.17,depth=.07,tint=ink.oak) {
    const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy),a=-dy/l*width/2,b=dx/l*width/2,f=z+depth,s=this.rng(),g=.8+.4*this.rng()
    const p:Vec3[]=[[ax-a,ay-b,f],[bx-a,by-b,f],[bx+a,by+b,f],[ax+a,ay+b,f]]
    this.quad(p[0],p[1],p[2],p[3],tint,'timber',s,g)
    // The relief of a thin brace is less than its painted edge.
    if(depth<=.05) return
    this.quad([p[0][0],p[0][1],z],[p[1][0],p[1][1],z],p[1],p[0],tint,'timber',s,g*.8)
    this.quad(p[3],p[2],[p[2][0],p[2][1],z],[p[3][0],p[3][1],z],tint,'timber',s,g)
  }

  rod(a:Vec3,b:Vec3,r:number,tint:number,kind:Stuff='timber',end=r,sides=6) {
    const start=new Vector3(...a), dir=new Vector3(...b).sub(start), l=dir.length()
    const x=new Vector3(Math.abs(dir.y)>.9*l?1:0,Math.abs(dir.y)>.9*l?0:1,0).cross(dir).normalize(), y=dir.clone().cross(x).normalize()
    const at=(i:number,t:number)=>{
      const s=t?end:r, c=2*Math.PI*i/sides
      return start.clone().addScaledVector(dir,t).addScaledVector(x,s*Math.cos(c)).addScaledVector(y,s*Math.sin(c)).toArray()
    }
    const seed=this.rng(), g=.9+.2*this.rng()
    const out=(i:number)=>new Vector3().addScaledVector(x,Math.cos(2*Math.PI*i/sides)).addScaledVector(y,Math.sin(2*Math.PI*i/sides)).toArray()
    for(let i=0;i<sides;i++) {
      const a=out(i),b=out(i+1)
      this.quad(at(i,0),at(i+1,0),at(i+1,1),at(i,1),tint,kind,seed,g,[a,b,b,a])
    }
  }

  // Rings of [height, radius], from the foot upwards.
  turn(x:number,z:number,rings:readonly (readonly [number,number])[],tint:number,kind:Stuff,sides=12,phase=0) {
    const seed=this.rng()
    const at=(i:number,[y,r]:readonly [number,number]):Vec3=>{
      const a=phase+2*Math.PI*i/sides
      return [x+r*Math.sin(a),y,z+r*Math.cos(a)]
    }
    const g=.92+.16*this.rng()
    for(let j=1;j<rings.length;j++) {
      const [y0,r0]=rings[j-1],[y1,r1]=rings[j], l=Math.hypot(y1-y0,r1-r0)
      const out=(i:number):Vec3=>{ const a=phase+2*Math.PI*i/sides; return [Math.sin(a)*(y1-y0)/l,(r0-r1)/l,Math.cos(a)*(y1-y0)/l] }
      for(let i=0;i<sides;i++)
        this.quad(at(i,rings[j-1]),at(i+1,rings[j-1]),at(i+1,rings[j]),at(i,rings[j]),tint,kind,seed,g,sides>5?[out(i),out(i+1),out(i+1),out(i)]:undefined)
    }
  }

  blob(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,kind:Stuff='leaf',n=6,m=4) {
    const at=(i:number,j:number):Vec3=>{
      const a=2*Math.PI*i/n+.5*j, b=Math.PI*j/m, s=Math.sin(b)
      return [x+w*s*Math.sin(a),y-h*Math.cos(b),z+d*s*Math.cos(a)]
    }
    const g=.85+.3*this.rng(), s=this.rng()
    const out=(p:Vec3):Vec3=>[(p[0]-x)/w/w,(p[1]-y)/h/h,(p[2]-z)/d/d]
    const face=(...p:Vec3[])=>this.poly(p,tint,kind,s,g,p.map(out))
    for(let j=0;j<m;j++) for(let i=0;i<n;i++) {
      if(j) face(at(i,j),at(i+1,j),at(i,j+1))
      if(j<m-1) face(at(i+1,j),at(i+1,j+1),at(i,j+1))
    }
  }

  geometry() {
    const g=new BufferGeometry()
    g.setIndex(this.index)
    for(const [name,data,size] of [['position',this.points,3],['normal',this.normals,3],['color',this.colours,3],
      ['flow',this.flows,4],['strokeUv',this.chart,2],['uv',this.codes,2],['inkTone',this.tones,2]] as const)
      g.setAttribute(name,new Float32BufferAttribute(data,size))
    return g
  }
}
