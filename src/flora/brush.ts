import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import { step, strokePeriod } from '../core/mesh.ts'
import { random } from '../core/random.ts'

export const tau = Math.PI * 2
export const v = (x=0,y=0,z=0) => new Vector3(x,y,z)
export const radial = (a: number, r: number, y=0) => v(r*Math.sin(a),y,r*Math.cos(a))
const snap = (p: Vector3) => p.clone().divideScalar(step).round().multiplyScalar(step)
const pigment = new Color()

// More distant cuts form the heart of the crown even in the nearest view.
export class Brush {
  rng: () => number
  layer = 0
  position: number[] = []
  normal: number[] = []
  flow: number[] = []
  chart: number[] = []
  colour: number[] = []
  tag: number[] = []
  indices: number[][] = [[],[],[],[]]

  constructor(seed: string) { this.rng = random(seed) }

  private point(p: Vector3, n: Vector3, t: Vector3, u: number, w: number, ink: number, tone: number, k: number) {
    this.position.push(p.x,p.y,p.z)
    this.normal.push(n.x,n.y,n.z)
    this.flow.push(t.x,t.y,t.z,k)
    this.chart.push(u,w)
    pigment.setHex(ink).multiplyScalar(tone)
    this.colour.push(Math.min(1,pigment.r),Math.min(1,pigment.g),Math.min(1,pigment.b))
    this.tag.push(this.layer,0)
  }

  cut(a: Vector3, b: Vector3, c: Vector3, ink: number, tone=1, axis=b.clone().sub(a)) {
    const p=snap(a), q=snap(b), r=snap(c)
    const n=v().crossVectors(q.clone().sub(p),r.clone().sub(p))
    if (!n.lengthSq()) return
    n.normalize()
    const t=axis.clone().projectOnPlane(n).normalize(), h=v().crossVectors(n,t)
    const i=this.position.length/3
    this.indices[this.layer].push(i,i+1,i+2)
    for (const x of [p,q,r]) this.point(x,n,t,x.dot(t),x.dot(h),ink,tone,0)
  }

  // The transported frame keeps the grain running round a bent bough.
  branch(spine: Vector3[], radii: number[], ink: number, sides: number, twist=.16, phase=1) {
    let across=v(), length=0
    const wrap=tau*radii[0]
    const width=phase===1 ? wrap : Math.round(wrap/strokePeriod)*strokePeriod
    for (let j=0; j<spine.length; j++) {
      const p=spine[j], r=radii[j], start=this.position.length/3
      const t=spine[Math.min(j+1,spine.length-1)].clone().sub(spine[Math.max(j-1,0)]).normalize()
      if (j===0) across=Math.abs(t.x)<.8 ? v(1) : v(0,0,1)
      else length+=p.distanceTo(spine[j-1])
      across.projectOnPlane(t).normalize().applyAxisAngle(t,twist*phase)
      for (let i=0; i<=sides; i++) {
        const angle=tau*i/sides, n=across.clone().applyAxisAngle(t,angle)
        const ridge=1+.08*Math.sin(5*angle+2*j*phase)
        this.point(snap(p.clone().addScaledVector(n,r*ridge)),n,t,length,i*width/sides,ink,
          .83+.17*Math.sin(3*angle+.4*j*phase),.45)
        if (!i || !j) continue
        const k=start+i, a=k-sides-1
        this.indices[this.layer].push(a-1,a,k,a-1,k,k-1)
      }
    }
  }

  // Offset alternate parallels so the silhouette stays round with few rings.
  globe(p:Vector3, w:number, h:number, sides:number, colours:number[], yaw:number) {
    const stride=sides+1, steps=colours.length-1
    for (let j=0;j<=steps;j++) {
      const lat=Math.PI*(j/steps-.5), y=Math.sin(lat), r=Math.cos(lat)
      for(let i=0;i<=sides;i++) {
        const u=(i+(j%2)*.5)*tau/sides, a=yaw+u
        const q=snap(p.clone().add(radial(a,r*w,h*y)))
        const n=radial(a,r/w,y/h).normalize(), t=radial(a+tau/4,1)
        const k=this.position.length/3
        this.point(q,n,t,u*w,lat*h,colours[j],.99+.16*y,.6)
        if (!i || !j) continue
        const l=k-stride
        if (j<steps) this.indices[this.layer].push(l-1+(j%2),k,k-1)
        if (j>1) this.indices[this.layer].push(l-1,l,k-(j%2))
      }
    }
  }

  leaf(p:Vector3, axis:Vector3, normal:Vector3, length:number, width:number, ink:number) {
    const t=axis.projectOnPlane(normal).normalize(), side=v().crossVectors(normal,t)
    const i=this.position.length/3
    const corner=(u:number,w:number,tone:number)=>{
      const q=p.clone().addScaledVector(t,u*length).addScaledVector(side,w*width)
      this.point(snap(q),normal,t,u*length,w*width,ink,tone,.22)
    }
    const pinch=.14*Math.sin(p.y*13+p.z*7)
    corner(-.5,-.16,.72)
    corner(.25+pinch,-.56,1.05)
    corner(.5,.13,1.28)
    corner(-.19+pinch,.49,.93)
    this.indices[this.layer].push(i,i+1,i+2,i,i+2,i+3)
  }

  mass(p: Vector3, w: number, h: number, d: number, ink: number, sides=5, rough=.24) {
    const r=this.rng, start=tau*r()
    const tip=p.clone().add(v(w*(r()-.5)*.53,h,d*(r()-.5)*.44))
    const base=p.clone().add(v(0,-h*.83))
    const rim=Array.from({length:sides},(_,j)=>{
      const a=start+tau*j/sides
      return p.clone().add(v(Math.sin(a)*w,(r()-.5)*h,Math.cos(a)*d).multiplyScalar(1+rough*(r()-.5)))
    })
    for (let i=0;i<sides;i++) {
      const a=rim[i], b=rim[(i+1)%sides]
      this.cut(a,b,tip,ink,.82+.45*r(),tip.clone().sub(a))
      this.cut(b,a,base,ink,.44+.3*r(),a.clone().sub(base))
    }
  }

  blade(p: Vector3, end: Vector3, width: number, ink: number, curl=.2) {
    const t=end.clone().sub(p), a=Math.atan2(t.x,t.z)
    const m=p.clone().lerp(end,.57).add(v(0,width*curl))
    const offset=radial(a+tau/4,width)
    const l=m.clone().sub(offset), r=m.clone().add(offset)
    this.cut(l,end,p,ink,.85,t)
    this.cut(p,end,r,ink,1.14,t)
  }

  geometry() {
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(this.position,3))
    g.setAttribute('normal',new Float32BufferAttribute(this.normal,3))
    g.setAttribute('flow',new Float32BufferAttribute(this.flow,4))
    g.setAttribute('strokeUv',new Float32BufferAttribute(this.chart,2))
    g.setAttribute('color',new Float32BufferAttribute(this.colour,3))
    g.setAttribute('uv',new Float32BufferAttribute(this.tag,2))
    g.setIndex(this.indices.flat())
    return g
  }
}
