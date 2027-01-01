import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../../core/frames.ts'
import { random } from '../../../core/random.ts'
import type { Material, Surface } from './parts.ts'

export type P = Vec3
export const tau = Math.PI*2
export const sides = [-1,1]
export const ivory = 'marble', shade = 'marble-shade', blue = 'turquoise', gilt = 'gold', brass = 'bronze'
export const palette: Record<Material, number> = {
  marble: 0xfff4e4, 'marble-shade': 0xa29cbc, turquoise: 0x039ca8, tile: 0x047b8f, gold: 0xffb523,
  bronze: 0xab6227, onyx: 0x365389, 'rose-crystal': 0xff779d, timber: 0x66301f, 'cloth-red': 0xf81f29,
  'cloth-saffron': 0xff8912, 'cloth-blue': 0x1959aa, glass: 0x213655, leaf: 0x2f7542, blossom: 0xfd3563,
}

class Plane {
  points: number[] = []
  indices: number[] = []
  flow: number[] = []
  chart: number[] = []
  colour: number[] = []
  tone: number[] = []

  geometry() {
    const g = new BufferGeometry()
    g.setIndex(this.indices)
    g.setAttribute('position',new Float32BufferAttribute(this.points,3))
    g.setAttribute('flow',new Float32BufferAttribute(this.flow,4))
    g.setAttribute('strokeUv',new Float32BufferAttribute(this.chart,2))
    g.setAttribute('inkTone',new Float32BufferAttribute(this.tone,2))
    g.setAttribute('color',new Float32BufferAttribute(this.colour,3))
    g.computeVertexNormals()
    return g
  }
}

export class Model {
  private planes = new Map<Material, Plane>()
  private instances: Surface[] = []
  private pose = new Matrix4()
  rand: () => number

  constructor(seed: string) {
    this.rand = random(seed)
  }

  surfaces(): Surface[] {
    return [...Array.from(this.planes, ([material, p]) => ({ material, geometry: p.geometry() })), ...this.instances]
  }

  at(x: number, y: number, z: number, yaw: number, draw: () => void) {
    const before = this.pose
    this.pose = before.clone().multiply(new Matrix4().makeRotationY(yaw).setPosition(x,y,z))
    draw()
    this.pose = before
  }

  repeat(surface: Surface, x: number, y: number, z: number, scale: number) {
    const matrix = this.pose.clone().multiply(new Matrix4().makeScale(scale,scale,scale).setPosition(x,y,z))
    this.instances.push({ ...surface, matrix })
  }

  // Integrate along each rib and across the mean girth, with a cut on the back.
  patch(m: Material, nu: number, nv: number, point: (u: number,v: number) => P, colour = palette[m], bend = 0) {
    if (!this.planes.has(m)) this.planes.set(m,new Plane())
    const p = this.planes.get(m)!
    const first = p.points.length/3, stride = nu+1
    const c = new Color(colour)
    const points: Vector3[] = []
    for (let j=0; j<=nv; j++) for (let i=0; i<=nu; i++)
      points.push(new Vector3(...point(i/nu,j/nv)).applyMatrix4(this.pose))
    let v = 0
    for (let j=0; j<=nv; j++) {
      let u = 0
      if (j) for (let i=0; i<=nu; i++) {
        const k = j*stride+i
        v += points[k].distanceTo(points[k-stride])/stride
      }
      for (let i=0; i<=nu; i++) {
        const k = j*stride+i, a = first+k, b = a+stride, pos = points[k]
        const t = points[i<nu ? k+1 : k].clone().sub(points[i ? k-1 : k]).normalize()
        if (i) u += pos.distanceTo(points[k-1])
        p.points.push(...pos)
        p.flow.push(...t,bend)
        p.chart.push(u,v)
        const r = this.rand()
        if (m===ivory) p.colour.push(.93+.07*r,.90+.06*r,.88-.05*r)
        else p.colour.push(...c)
        p.tone.push(0,.93+.07*this.rand())
        if (j<nv && i<nu) {
          if (!pos.equals(points[k+stride])) p.indices.push(a,a+1,b)
          if (!points[k+1].equals(points[k+stride+1])) p.indices.push(a+1,b+1,b)
        }
      }
    }
  }

  quad(m: Material, a: P, b: P, c: P, d: P, colour = palette[m]) {
    this.patch(m,1,1,(u,v) => v ? u ? c : d : u ? b : a,colour)
  }

  box(m: Material, x: number, y: number, z: number, w: number, h: number, d: number, colour = palette[m]) {
    const l=x-w/2, r=x+w/2, b=y-h/2, t=y+h/2, f=z+d/2, k=z-d/2
    const face = (a: P,e: P,c: P,g: P) => h>w
      ? this.quad(m,e,c,g,a,colour) : this.quad(m,a,e,c,g,colour)
    face([l,b,f],[r,b,f],[r,t,f],[l,t,f])
    face([r,b,k],[l,b,k],[l,t,k],[r,t,k])
    face([r,b,f],[r,b,k],[r,t,k],[r,t,f])
    face([l,b,k],[l,b,f],[l,t,f],[l,t,k])
    this.quad(m,[l,t,f],[r,t,f],[r,t,k],[l,t,k],colour)
    this.quad(m,[l,b,k],[r,b,k],[r,b,f],[l,b,f],colour)
  }

  turn(m: Material, x: number, z: number, profile: number[][], n = 16, colour = palette[m]) {
    this.patch(m,profile.length-1,n,(u,v) => {
      const [y,r] = profile[Math.round(u*(profile.length-1))]
      return [x+r*Math.sin(tau*v),y,z-r*Math.cos(tau*v)]
    },colour,.5)
  }

  disc(m: Material, x: number, y: number, z: number, r: number, h: number, n = 16) {
    this.turn(m,x,z,[[y,0],[y,r],[y+h,r],[y+h,0]],n)
  }

  oval(m: Material, x: number, y: number, z: number, w: number, h: number, d: number, n = 8, colour = palette[m]) {
    this.patch(m,Math.ceil(n/2),n,(u,v) => {
      const a = Math.PI*u, r = u===1 ? 0 : Math.sin(a)
      return [x+w*r*Math.sin(tau*v), y-h*Math.cos(a), z-d*r*Math.cos(tau*v)]
    },colour,.8)
  }

  rod(m: Material, a: P, b: P, r: number, n = 5, end = r) {
    const start = new Vector3(...a), dir = new Vector3(...b).sub(start)
    const x = new Vector3(0,0,1)
    if (Math.abs(dir.z)>.9*dir.length()) x.set(0,1,0)
    x.cross(dir).normalize()
    const y = x.clone().cross(dir).normalize()
    this.patch(m,1,n,(u,v) => {
      const s = u ? end : r
      return start.clone().addScaledVector(dir,u).addScaledVector(x,s*Math.cos(tau*v))
        .addScaledVector(y,s*Math.sin(tau*v)).toArray()
    },palette[m],.6)
  }
}
