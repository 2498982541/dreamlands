import { Frustum, Matrix4, Sphere, Vector3, type PerspectiveCamera } from 'three'
import { arc, walkers } from './range.ts'

export function night(hour:number) { return hour>=19 || hour<5 }

export class Watch {
  readonly offset = new Float32Array(arc.length)
  readonly risen = new Set<number>()
  step = 0
  moving = false
  private seen = new Set<number>()
  private frustum = new Frustum()
  private projection = new Matrix4()
  private sphere = new Sphere()
  private next = 0
  private gaze = new Vector3()
  private direction = new Vector3()
  private flyingNorth = false
  private locked = false
  private north = 0

  // Enclose both positions, the hand at full extension and the whole stride.
  visible(i:number,eye:Vector3,standing:boolean) {
    const s=arc[i]
    this.sphere.center.set(s.x,s.y+456*s.scale,s.z).sub(eye)
    this.sphere.radius=730*s.scale+110
    if (this.frustum.intersectsSphere(this.sphere)) return true
    if (!standing) return false
    this.sphere.center.set(s.x,860,s.z+480).sub(eye)
    this.sphere.radius=1360
    return this.frustum.intersectsSphere(this.sphere)
  }

  pace(hour:number,dt:number) {
    // At dawn freeze the pose until it can be exchanged out of sight.
    this.moving=night(hour) && this.risen.size>0
    if (this.moving) this.step+=dt*.45
  }

  update(camera:PerspectiveCamera,eye:Vector3,hour:number,air:boolean,northSpeed:number,dt:number) {
    this.projection.makeRotationFromQuaternion(camera.quaternion).transpose()
    this.frustum.setFromProjectionMatrix(this.projection.premultiply(camera.projectionMatrix),camera.coordinateSystem,camera.reversedDepth)
    if (air && night(hour) && Math.abs(eye.x+970)<3200 && northSpeed>1 && eye.y>120 && eye.z<150 && eye.z> -3100) this.flyingNorth=true
    if (!air || !night(hour) || eye.z>350) this.flyingNorth=false
    this.north-=dt
    for (const i of walkers) {
      if (this.risen.has(i)===this.flyingNorth || this.north>0 || this.visible(i,eye,true)) continue
      if (this.flyingNorth) this.risen.add(i)
      else this.risen.delete(i)
      this.north=4
      this.seen.clear()
      this.locked=false
      return i
    }
    this.direction.set(0,0,-1).applyQuaternion(camera.quaternion)
    // At the foot the camera can be inside a neighbour's bounding sphere
    // even with the original carving completely behind it.
    const alignment=this.direction.dot(this.gaze)
    if (this.locked && alignment<.8) return -1
    if (!this.seen.size || alignment>.8) {
      for (let i=0;i<arc.length;i++) {
        if (i===7 || this.risen.has(i) || !this.visible(i,eye,false)) continue
        if (!this.seen.size && !this.locked) this.gaze.copy(this.direction)
        this.seen.add(i)
        this.locked=false
      }
      return -1
    }
    if (alignment>=0) return -1
    for (let j=0;j<arc.length;j++) {
      const i=(j+this.next)%arc.length
      if (!this.seen.has(i) || this.visible(i,eye,false)) continue
      this.offset[i]=this.offset[i] ? 0 : i%2 ? -95 : 95
      this.next=i+1
      this.locked=true
      this.seen.clear()
      return i
    }
    return -1
  }
}
