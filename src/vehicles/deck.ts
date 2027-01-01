import { MathUtils, Vector3 } from 'three'
import { Contact } from '../travel/collision.ts'
import { flat } from '../terrain/index.ts'
import type { Controls } from '../travel/simulation.ts'
import type { Gesture } from '../travel/dreamer.ts'
import { rigs } from '../travel/vehicles.ts'
import { gangway } from './galley.ts'

// In the moving frame, the origin is the aisle at the boarding gate. The
// carrier stays on the spline while the passenger steps against the actual GLB.
export class Deck {
  static readonly halfWidth=2.26
  // Forward of the mainmast on both hulls, so the close camera looks past it.
  static readonly station={x:.65,z:-10}
  feet = new Vector3(Deck.station.x,rigs.galley.seat,Deck.station.z)
  yaw = 0
  speed = 0
  stride = 0
  focus = 0
  private rest = 0
  private velocity = new Vector3()
  private before = new Vector3()
  private contact = new Contact(flat,[{
    frame:'threshold',origin:[0,0,0],yaw:0,radius:27,colliders:[gangway('galley').collider],
  }])

  snapshot() {
    const {yaw,speed,stride,focus,feet,velocity,contact}=this
    return {yaw,speed,stride,focus,feet:feet.toArray(),fall:velocity.y,grounded:contact.grounded}
  }

  restore({feet,fall,grounded,...pose}:ReturnType<Deck['snapshot']>) {
    this.feet.set(...feet)
    this.velocity.y=fall
    this.contact.grounded=grounded
    Object.assign(this,pose)
  }

  step(c:Controls,az:number,metres:number,dt:number):Gesture {
    const enter=MathUtils.smoothstep(metres,12,28)
    const {feet:p,velocity:v}=this
    const sin=Math.sin(az), cos=Math.cos(az)
    const fall=v.y-9.81*dt
    v.set(c.right*cos-c.forward*sin,0,-c.right*sin-c.forward*cos)
    v.clampLength(0,1).multiplyScalar(enter*(c.sprint?4.5:3.2))
    this.before.copy(p)
    v.y=fall
    this.contact.move('threshold',p,v,dt,false)
    // The embarkation gate is open in the model.
    p.x=MathUtils.clamp(p.x,-Deck.halfWidth,Deck.halfWidth)
    this.speed=Math.hypot(p.x-this.before.x,p.z-this.before.z)/dt
    this.stride+=dt*this.speed*3.28
    const rail=Math.abs(p.x)>2.02
    if(this.speed>.12) this.yaw=Math.atan2(-v.x,-v.z)
    else if(rail) this.yaw=-Math.sign(p.x)*Math.PI*.5
    // Whoever stops walking and leaves the rail soon sees the ship whole again.
    this.rest=c.forward||c.right||rail ? 0 : this.rest+dt
    if(c.forward||c.right) this.focus=Math.min(1,this.focus+dt*.76*enter)
    else if(this.rest>7) this.focus=Math.max(0,this.focus-dt*.2)
    return this.speed>.12?'walk':rail?'rail':'idle'
  }
}
