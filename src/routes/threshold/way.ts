import { CatmullRomCurve3, Vector3 } from 'three'
import type { FrameId, Vec3 } from '../../core/frames.ts'

// One continuous way: cavern, seven hundred steps, gate, the last stair and a
// hollow oak. The frame changes inside the oak, between two bends that hide
// both ends, so nothing but the origin moves under the traveller.
class Flight {
  curve: CatmullRomCurve3
  length: number
  top: number
  grade: number
  half: number
  private points: Vector3[]
  private step: number

  constructor(plan: number[][],top: number,half: number,grade?: number,bottom=0) {
    this.curve=new CatmullRomCurve3(plan.map(([x,z])=>new Vector3(x,0,z)),false,'centripetal')
    this.curve.arcLengthDivisions=1200
    this.length=this.curve.getLength()
    this.top=top
    this.half=half
    this.grade=grade ?? (top-bottom)/this.length
    this.points=this.curve.getSpacedPoints(Math.ceil(this.length*2))
    this.step=this.length/(this.points.length-1)
  }

  along(s: number) {
    const t=Math.min(1,Math.max(0,s/this.length)), p=this.curve.getPointAt(t), d=this.curve.getTangentAt(t)
    p.addScaledVector(d,s-t*this.length)
    p.y=this.top-this.grade*s
    return { p,d,right:new Vector3(-d.z,0,d.x) }
  }

  // side is positive on the right of whoever walks down.
  nearest(x: number,z: number) {
    const {points,step}=this
    let best=0, least=Infinity
    for (let i=0;i<points.length;i++) {
      const p=points[i], d=(p.x-x)**2+(p.z-z)**2
      if (d<least) { least=d; best=i }
    }
    const a=points[Math.max(0,best-1)], b=points[Math.min(points.length-1,best+1)], p=points[best]
    const dx=b.x-a.x, dz=b.z-a.z, l=Math.hypot(dx,dz)
    const s=best*step+((x-p.x)*dx+(z-p.z)*dz)/l
    return { s,side:(-(x-p.x)*dz+(z-p.z)*dx)/l,height:this.top-this.grade*s }
  }
}

export const tread=1.5 // one stride at walking pace
export const gate: Vec3=[0,-72,300]
export const door=314 // the leaves hang in this plane
export const cavern=26 // radius of the floor round the pillar
export const seventy={ rise:.3,length:42 }
export const flight=new Flight([[0,cavern],[0,40],[-17,74],[-44,112],[-52,150],[-34,186],[4,212],[17,240],[8,268],[0,284]],0,4.2,undefined,gate[1])
export const stair=new Flight([[0,318],[0,336],[7,360],[11,385],[5,409],[-4,426],[-5,441],[3,455],[2,468],[-8,481],[-18,495]],gate[1],3.4,.24)
export const rim=88, seam=126 // metres down the last stair: the roots close, the frame changes

export const arrival: Vec3=[65,0,-92] // in the wood's own metres
export const wood: Vec3=[-688,35.25,2703.44]
export const offset=new Vector3(...wood).add(new Vector3(...arrival)).sub(stair.along(stair.length).p)
const cut=stair.along(seam)

// The two planes lie apart, so that nobody flickers between frames while standing on the line.
export function crossing(frame: FrameId,p: Vector3): 1 | -1 | 0 {
  if (frame!=='threshold' && frame!=='surface') return 0
  const t=frame==='threshold' ? 0 : 1
  const x=p.x-t*offset.x-cut.p.x, y=p.y-t*offset.y-cut.p.y, z=p.z-t*offset.z-cut.p.z
  if (x*x+z*z>49 || Math.abs(y)>5) return 0
  const ahead=x*cut.d.x+z*cut.d.z
  if (!t && ahead>.25) return 1
  return t && ahead<-.25 ? -1 : 0
}

// A smooth ramp just under the nosings, so the body rises evenly over the high steps.
export function ramp(x: number,z: number) {
  const cave=Math.hypot(x,z)<=cavern+.4 ? 0 : -Infinity
  if (z<0) return Math.abs(x)<=3.2 && z>=-cavern-seventy.length ? Math.max(0,Math.min(seventy.length-6,-z-cavern))*seventy.rise : cave
  if (z>=door+4) {
    const {s,side,height}=stair.nearest(x,z)
    return Math.abs(side)<=stair.half && s<=stair.length+3 ? height : -Infinity
  }
  // The lowest steps lie on the terrace.
  const {s,side,height}=flight.nearest(x,z)
  if (s<0) return cave
  const floor=Math.hypot(x,z-300)<=17.5 ? gate[1] : cave
  return Math.abs(side)<=flight.half ? Math.max(height,gate[1]) : floor
}

// What the foot meets: worn treads that lean a little downhill.
const lean=.04
export function footfall(x: number,z: number) {
  const level=ramp(x,z), last=z>=door+4
  if (!last && (level===0 || level===gate[1])) return level
  const s=last ? stair.nearest(x,z).s : z<0 ? -z-cavern : flight.nearest(x,z).s
  if (z<0) return level+seventy.rise*(Math.floor(s)+.5-s)
  const f=s/tread-Math.floor(s/tread)-.5, {grade}=last ? stair : flight
  return level+(grade*tread-lean)*f
}
