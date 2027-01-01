import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { nearDock } from '../terrain/decks.ts'
import { tunnel } from '../routes/scenery.ts'
import { dt, type Simulation } from './simulation.ts'
import { turn } from './journey.ts'
import type { Actor } from '../life/motion.ts'
import { flank } from '../creatures/shantak/clip.ts'

export const shipArm={near:4.8,far:39}

export class Chase {
  private local = new Vector3()
  private focus = new Vector3()
  private back = new Vector3()
  private distance = 4.5
  private fov = 62
  private lift = 1.45
  private angle = -.12
  private offset = 0
  private framing = .045
  private watch = 0
  private interest = 0
  private timeout = 0
  private landmarks: Vector3[]

  constructor(landmarks: Vector3[]) { this.landmarks = landmarks }

  step(sim: Simulation,looking: boolean) {
    if (sim.breakProgress!==undefined && sim.breakProgress<1) {
      this.watch=MathUtils.damp(this.watch,.46,4,dt)
      return
    }
    this.watch=0
    const j = sim.journey
    const water = sim.mode==='aboard' || j?.route.mode==='aboard'
    const flying = sim.mode==='flying' || j?.route.mode==='flying'
    const stair = j?.route.id==='sarkomand'
    const stairwell = j?.route.mode==='walk'
    const gaunt = j?.route.id==='night-gaunts'
    const ship = sim.settings.travel.shipArm ?? shipArm.near
    const close = 1-MathUtils.smoothstep(ship,shipArm.near,shipArm.far)
    const walking = !water && !flying && (!j || stairwell) && !sim.vehicle && sim.mode!=='free'
    const arm = water ? ship : flying ? 22 : sim.mode==='mounted' ? 7 :
      sim.mode==='free' ? 6 : walking ? sim.settings.travel.arm ?? 4.5 : 10
    this.fov+=((walking ? 62 : water ? 50+12*close : 50)-this.fov)*.12
    this.timeout = looking ? 5 : this.timeout-dt
    let lift = 0
    if (this.timeout<=0 && !j && sim.frame==='surface') {
      for (let i=0; i<this.landmarks.length; i++) {
        const target = this.landmarks[i]
        const x = target.x-sim.position.x, z = target.z-sim.position.z
        const d = Math.hypot(x,z)
        if (d>6 && d<460 && -x*Math.sin(sim.yaw)-z*Math.cos(sim.yaw)>.84*d)
          lift = Math.max(lift,Math.min(.14,(target.y-sim.position.y)/d))
      }
    }
    if (this.timeout<=0 && !j && sim.frame==='underworld')
      lift = .25*MathUtils.smoothstep(-sim.position.y,1000,2500)
    const berth = !j && water && this.timeout<=0 && nearDock(sim.position.x,sim.position.z,16)
    if (berth) lift = MathUtils.lerp(.17,.06,close)
    if (walking && this.timeout<=0 && !j && sim.frame==='surface' && sim.speed>.2) {
      const p=sim.position
      const ahead=sim.world.contact.terrain.sample(sim.frame,p.x-6*Math.sin(sim.yaw),p.z-6*Math.cos(sim.yaw))
      if (ahead.hasGround && !ahead.excluded) lift+=MathUtils.clamp((ahead.height-p.y)*.11,0,.46)
    }
    this.interest += (lift-this.interest)*.04
    const fall = j?.active ? Math.asin(MathUtils.clamp(j.direction.y,-1,1)) : 0
    // High up the lands below belong in the picture, so look down past the hull.
    const high = j?.deck ? MathUtils.smoothstep(j.position.y,30,700)*(1-MathUtils.smoothstep(j.position.y,7000,7900)) : 0
    const slope = j?.route.id==='leap' ? .78 : j?.route.id==='ladder' ? .31 : stairwell ? 1 : gaunt ? .15 : flying ? .12 : water ? (.32+.38*close)*(1-high*.55) : .51
    this.angle += ((fall*slope)-(water ? .19-.10*close+.37*high*(1-.55*close) : flying ? j ? .48 : .24 : stair ? .14 : stairwell ? .084 : .12)-this.angle)*.078
    this.lift += ((water ? 2.7-.89*close : gaunt ? 2 : 1.45)-this.lift)*.12
    let azimuth = water ? MathUtils.lerp(.79,.24,close) : flying ? j ? 1.35 : .16 : gaunt ? .87 : 0
    if (!j && flying && sim.frame==='void') azimuth = .9
    if (berth) {
      // Look along the free side, not into the sail of a ship moored next to us.
      const room=(side:number) => {
        const a=berth.dock.yaw+side*azimuth, x=sim.position.x+arm*Math.sin(a), z=sim.position.z+arm*Math.cos(a)
        return Math.min(26,...sim.vehicles.filter(v => v.mode==='aboard' && v!==sim.vehicle && v.frame===sim.frame)
          .map(v => Math.hypot(v.position.x-x,v.position.z-z)))
      }
      azimuth = berth.dock.yaw-sim.yaw+(room(-1)>room(1) ? -azimuth : azimuth)
    }
    if (j?.route.id==='black-galley') {
      const lip = j.distance-j.route.segments[1].start
      azimuth += MathUtils.lerp(1.13,.62,close)*MathUtils.smoothstep(lip,-150,66)*(1-MathUtils.smoothstep(lip,180,530))
    }
    this.offset += turn(azimuth-this.offset)*.054
    this.framing += ((flying ? -.036 : water ? .039 : .045)-this.framing)*.1
    const y=this.focus.y
    this.focus.copy(sim.position)
    if (water && sim.vehicle) this.focus.lerp(j?.active ? j.position : sim.vehicle.position,1-close)
    this.focus.y += this.lift
    // Smooth stair risers only. Mouse rotation and horizontal tracking are direct.
    if (walking && sim.world.contact.grounded && !j && Math.abs(y-this.focus.y)<.55)
      this.focus.y=MathUtils.lerp(y,this.focus.y,.32)
    const az = sim.yaw+this.offset
    const el = MathUtils.clamp(sim.pitch+this.angle+this.interest,-1.48,1.48)
    this.back.set(Math.sin(az)*Math.cos(el),-Math.sin(el),Math.cos(az)*Math.cos(el))
    const corridor = j?.active ? tunnel(j.route).colliders : undefined
    const focus = j?.active ? this.local.copy(this.focus).add(j.segment.offset) : this.focus
    const {contact}=sim.world
    const previous=this.distance
    this.distance=contact.boom(sim.frame,focus,this.back,Math.max(previous,arm)+.45,corridor)
    if (walking || sim.mode==='free' || sim.mode==='mounted') {
      for (const body of contact.bodies) this.avoid(body)
      for (const v of sim.vehicles) {
        if (v.frame!==sim.frame || v===sim.vehicle || v.mode==='aboard') continue
        const big=v.kind==='shantak', length=big ? flank.half : .67
        for (let i=-1;i<=1;i++) this.limit(v.position.x+i*length*Math.sin(v.yaw),
          v.position.y+(big ? 3.3 : 1.2),v.position.z+i*length*Math.cos(v.yaw),big ? 2.6 : .85)
      }
    }
    // Start retracting before the near plane reaches the obstacle. Never ease through it.
    const target=Math.min(arm,Math.max(this.distance-.45,this.distance*.82))
    this.distance=Math.min(this.distance,MathUtils.damp(previous,target,target<previous ? 18 : 9,dt))
  }

  private avoid(b:Actor) {
    if (b.family==='people') {
      this.limit(b.x,b.y+1.44,b.z,.56)
      this.limit(b.x,b.y+.81,b.z,.53)
    } else this.limit(b.x,b.y+.32,b.z,.46*b.size)
  }

  private limit(x:number,y:number,z:number,r:number) {
    const centre=this.local.set(x,y,z).sub(this.focus)
    const t=centre.dot(this.back), room=r*r-centre.lengthSq()+t*t
    if (t>0 && room>0) this.distance=Math.min(this.distance,Math.max(.05,t-Math.sqrt(room)))
  }

  apply(sim: Simulation,camera: PerspectiveCamera,eye: Vector3) {
    camera.fov=this.fov
    eye.copy(this.focus).addScaledVector(this.back,this.distance)
    const pitch = Math.max(-1.5,-Math.asin(this.back.y)+this.framing-this.watch)
    camera.rotation.set(pitch,sim.yaw+this.offset,sim.bank*.16,'YXZ')
  }
}
