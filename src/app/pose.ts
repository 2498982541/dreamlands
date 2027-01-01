import { MathUtils, Quaternion, Vector3, type PerspectiveCamera } from 'three'
import type { Chase } from '../travel/camera.ts'
import type { Simulation } from '../travel/simulation.ts'
import type { Vehicle } from '../travel/vehicles.ts'
import { turn, type Journey } from '../travel/journey.ts'

export class RenderPose {
  position = new Vector3()
  eye = new Vector3()
  rotation = new Quaternion()
  offset = new Vector3()
  facing = 0
  bank = 0
  time = 0
  stride = 0
  pitch = 0
  mount = new Vector3()
  yaw = 0
  vehicle?: Vehicle
  journey?: Journey

  read(sim: Simulation,chase: Chase,camera: PerspectiveCamera) {
    chase.apply(sim,camera,this.eye)
    this.rotation.copy(camera.quaternion)
    this.position.copy(sim.position)
    this.facing = sim.facing+(sim.deck?.yaw ?? 0)
    this.bank = sim.bank
    this.time = sim.time
    this.stride = sim.stride
    this.pitch = sim.shipPitch
    this.journey = sim.journey
    if (sim.journey) this.offset.copy(sim.journey.segment.offset)
    this.vehicle = sim.vehicle
    if (sim.vehicle) {
      this.mount.copy(sim.vehicle.position)
      this.yaw = sim.vehicle.yaw
    }
  }

  shift(by: Vector3,sign: number) {
    this.position.addScaledVector(by,sign)
    this.eye.addScaledVector(by,sign)
  }

  interpolate(old: RenderPose,t: number) {
    if (this.journey && old.journey===this.journey) {
      this.offset.sub(old.offset)
      this.position.add(this.offset)
      this.mount.add(this.offset)
      this.eye.add(this.offset)
    } else this.offset.setScalar(0)
    this.position.lerp(old.position,t).sub(this.offset)
    this.eye.lerp(old.eye,t).sub(this.offset)
    this.rotation.slerp(old.rotation,t)
    this.facing += turn(old.facing-this.facing)*t
    this.bank = MathUtils.lerp(this.bank,old.bank,t)
    this.time = MathUtils.lerp(this.time,old.time,t)
    this.stride = MathUtils.lerp(this.stride,old.stride,t)
    this.pitch = MathUtils.lerp(this.pitch,old.pitch,t)
    if (this.vehicle && this.vehicle===old.vehicle) {
      this.mount.lerp(old.mount,t).sub(this.offset)
      this.yaw += turn(old.yaw-this.yaw)*t
    }
  }
}
