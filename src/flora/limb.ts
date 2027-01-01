import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Matrix3, Matrix4, Vector3 } from 'three'

export const v = (x=0,y=0,z=0) => new Vector3(x,y,z)
export const tau = Math.PI*2

export interface Lamp { at: Vector3; ink: readonly [number,number,number]; power: number; reach: number; size?: number }
export const phosphor=[.18,.95,.5] as const

export interface Limb {
  radius(t: number): number
  sides: number
  rings: number
  strands?: number // rounded cords twisted round one another
  depth?: number // how far the grooves cut in, share of the radius
  twist?: number // radians per metre
  tone?: number | ((t: number) => number)
  ink?: number
  knots?: number
  phase?: number
  flat?: number // squeeze across the first normal
  cap?: boolean
}

// U runs along a cord, V round the limb, so the cuts follow the grain.
export class Wood {
  xyz: number[] = []
  normal: number[] = []
  flow: number[] = []
  chart: number[] = []
  tone: number[] = []
  uv: number[] = []
  index: number[] = []
  colour: number[] = []

  vertex(p: Vector3,n: Vector3,t: Vector3,curve: number,u: number,w: number,ink: number,tone: number,glow=0,height=0) {
    this.xyz.push(p.x,p.y,p.z)
    this.normal.push(n.x,n.y,n.z)
    this.flow.push(t.x,t.y,t.z,Math.max(-1,Math.min(1,curve)))
    this.chart.push(u,w)
    this.tone.push(ink,Math.max(0,Math.min(1,tone)))
    this.uv.push(glow,height)
    return this.xyz.length/3-1
  }

  limb(path: Vector3[],shape: Limb) {
    const {radius,sides,rings,strands=0,depth=.2,twist=0,tone=.6,ink=0,knots=0,phase=0,flat=1,cap=false}=shape
    const curve=new CatmullRomCurve3(path,false,'centripetal')
    const length=curve.getLength()
    const mean=radius(.35)
    const centres: Vector3[]=[], along: Vector3[]=[], sideways: Vector3[]=[]
    for (let i=0;i<=rings;i++) {
      centres.push(curve.getPointAt(i/rings))
      along.push(curve.getTangentAt(i/rings))
    }
    // Carry the first normal along the path. A Frenet frame would flip where the limb sags.
    const seed=Math.abs(along[0].y)<.8 ? v(0,1,0) : v(1,0,0)
    let a=seed.clone().projectOnPlane(along[0]).normalize()
    for (let i=0;i<=rings;i++) {
      a=a.clone().projectOnPlane(along[i]).normalize()
      sideways.push(a)
    }
    const swell=(t: number,q: number)=> {
      const s=t*length
      const cord=strands ? Math.abs(Math.sin(strands*.5*(q+twist*s+phase)))**.62 : .5
      const lump=knots ? knots*Math.sin(q*2+s*1.13+phase*3)*Math.sin(s*.71+phase) : 0
      return { r:radius(t)*(1-depth+1.55*depth*cord+lump),cord }
    }
    const at=(i: number,q: number)=> {
      const t=i/rings, k=Math.max(0,Math.min(rings,i))
      const b=v().crossVectors(along[k],sideways[k]), {r}=swell(t,q)
      return centres[k].clone().addScaledVector(sideways[k],r*Math.cos(q)*flat).addScaledVector(b,r*Math.sin(q))
    }
    const base=this.xyz.length/3
    for (let i=0;i<=rings;i++) for (let j=0;j<=sides;j++) {
      const t=i/rings, q=tau*j/sides, p=at(i,q)
      const i0=Math.max(0,i-1), i1=Math.min(rings,i+1)
      const dq=at(i,q+.04).sub(at(i,q-.04)), ds=at(i1,q).sub(at(i0,q))
      const n=v().crossVectors(dq,ds).normalize().negate()
      // Right-handed frames point along the limb, so round and along gives the outside.
      if (n.dot(p.clone().sub(centres[i]))<0) n.negate()
      const s=t*length, {cord}=swell(t,q)
      const flow=ds.normalize().addScaledVector(dq.normalize(),-twist*radius(t)).projectOnPlane(n).normalize()
      this.vertex(p,n,flow,strands ? (cord-.55)*.95 : .1,s,(q+twist*s)*mean,ink,(typeof tone==='number' ? tone : tone(t))*(strands ? .42+.62*cord : 1))
    }
    for (let i=0;i<rings;i++) for (let j=0;j<sides;j++) {
      const k=base+i*(sides+1)+j, up=k+sides+1
      this.index.push(k,k+1,up,k+1,up+1,up)
    }
    if (cap) this.tip(base+rings*(sides+1),sides,centres[rings],along[rings],ink,typeof tone==='number' ? tone : tone(1))
    return curve
  }

  // Close an end with a shallow point.
  tip(ring: number,sides: number,centre: Vector3,out: Vector3,ink: number,tone: number) {
    const r=v().fromArray(this.xyz,ring*3).distanceTo(centre)
    const k=this.vertex(centre.clone().addScaledVector(out,r*.35),out,v(-out.y,out.x,0).normalize().lengthSq() ? v(-out.y,out.x,0).normalize() : v(1),0,0,0,ink,tone)
    const a=v().fromArray(this.xyz,ring*3).sub(centre).normalize(), b=v().crossVectors(out,a)
    const first=this.xyz.length/3
    for (let j=0;j<=sides;j++) {
      const p=v().fromArray(this.xyz,(ring+j)*3), d=p.clone().sub(centre)
      this.vertex(p,out,a,0,d.dot(a),d.dot(b),ink,tone)
    }
    for (let j=0;j<sides;j++) this.index.push(k,first+j,first+j+1)
  }

  // A sheet with its own chart in metres. normal points to the left of u along v.
  sheet(cols: number,rows: number,point: (u: number,v: number)=>Vector3,
    paint: (u: number,v: number,p: Vector3,n: Vector3)=>{tone:number;ink?:number;curve?:number;glow?:number;flow?:Vector3},scale=[1,1],flip=false,upright=false) {
    const base=this.xyz.length/3, e=1e-3
    for (let j=0;j<=rows;j++) for (let i=0;i<=cols;i++) {
      const u=i/cols, w=j/rows, p=point(u,w)
      const du=point(Math.min(1,u+e),w).sub(point(Math.max(0,u-e),w)), dv=point(u,Math.min(1,w+e)).sub(point(u,Math.max(0,w-e)))
      const n=v().crossVectors(du,dv)
      if (flip) n.negate()
      if (n.lengthSq()<1e-18) n.set(0,flip ? -1 : 1,0)
      n.normalize()
      const {tone,ink=0,curve=0,glow=0,flow=du}=paint(u,w,p,n)
      const t=flow.clone().projectOnPlane(n)
      if (t.lengthSq()<1e-12) t.set(1,0,0).projectOnPlane(n)
      if (t.lengthSq()<1e-12) t.set(0,0,1)
      const a=u*scale[0], b=w*scale[1]*(flip ? -1 : 1)
      this.vertex(p,n,t.normalize(),curve,upright ? b : a,upright ? -a : b,ink,tone,glow,0)
    }
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
      const k=base+j*(cols+1)+i, up=k+cols+1
      if (flip) this.index.push(k,up,k+1,k+1,up,up+1)
      else this.index.push(k,k+1,up,k+1,up+1,up)
    }
  }

  graft(other: Wood,m: Matrix4) {
    const base=this.xyz.length/3, p=v(), q=new Matrix3().getNormalMatrix(m)
    for (let i=0;i<other.xyz.length;i+=3) {
      this.xyz.push(...p.fromArray(other.xyz,i).applyMatrix4(m))
      this.normal.push(...p.fromArray(other.normal,i).applyMatrix3(q).normalize())
    }
    for (let i=0;i<other.flow.length;i+=4)
      this.flow.push(...p.fromArray(other.flow,i).transformDirection(m),other.flow[i+3])
    for (const key of ['chart','tone','uv'] as const) for (const x of other[key]) this[key].push(x)
    for (const i of other.index) this.index.push(base+i)
  }

  // Light that is not of the frame: fungi, the flame, the gap of the gate. Stored
  // as e/(1+e) in the vertex colour.
  shade(lamps: readonly Lamp[]) {
    const p=v(), n=v(), d=v()
    for (let i=0;i<this.xyz.length;i+=3) {
      p.fromArray(this.xyz,i)
      n.fromArray(this.normal,i)
      const e=[0,0,0]
      for (const {at,ink,power,reach,size=.3} of lamps) {
        const r=d.subVectors(at,p).lengthSq()
        if (r>reach*reach) continue
        const x=Math.sqrt(r), edge=1-x/reach
        const k=power*(.22+.78*Math.max(0,d.dot(n)/Math.max(x,.05)))*edge*edge/(r+size)
        for (let c=0;c<3;c++) e[c]+=ink[c]*k
      }
      this.colour.push(...e.map(x=>x/(1+x)))
    }
    return this
  }

  get triangles() { return this.index.length/3 }

  geometry(pivot=v()) {
    const {normal,index}=this, xyz=this.xyz.map((x,i)=>x-pivot.getComponent(i%3))
    // Drop collapsed faces and any whose winding disagrees with the shading.
    const keep: number[]=[], a=v(), b=v(), c=v(), n=v()
    const p=(i: number,to: Vector3)=>to.set(...xyz.slice(3*i,3*i+3).map(x=>Math.round(x*512)/512) as [number,number,number])
    for (let i=0;i<index.length;i+=3) {
      const [x,y,z]=index.slice(i,i+3)
      p(x,a); p(y,b).sub(a); p(z,c).sub(a)
      const face=b.cross(c)
      if (face.lengthSq()<1e-10) continue
      const facing=[x,y,z].map(k=>face.dot(n.fromArray(normal,3*k)))
      if (Math.max(...facing)<0) keep.push(x,z,y)
      else if (Math.max(...facing)>0) keep.push(x,y,z)
    }
    const g=new BufferGeometry()
    for (const [name,data,size] of [['position',xyz,3],['normal',normal,3],['flow',this.flow,4],
      ['strokeUv',this.chart,2],['inkTone',this.tone,2],['uv',this.uv,2]] as const)
      g.setAttribute(name,new Float32BufferAttribute(data,size))
    if (this.colour.length) g.setAttribute('color',new Float32BufferAttribute(this.colour,3))
    return g.setIndex(keep)
  }
}
