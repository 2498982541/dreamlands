import { Vector3 } from 'three'
import { localToFrame } from '../../core/coordinates.ts'
import { axis, gate, height, origin, point } from '../../regions/onyx-path/track.ts'
import type { Simulation } from '../../travel/simulation.ts'
import type { Vehicle } from '../../travel/vehicles.ts'

const urg=new Vector3(...localToFrame({origin,yaw:0},point(gate,1.65)))
type Phase='idle'|'ridden'|'leading'|'balk'|'led'|'cry'|'bolt'|'gone'

export class Ride {
  animal:Vehicle
  phase:Phase='idle'
  left=0
  chime=0
  speed=0
  time=0

  constructor(vehicles:Vehicle[]) {
    this.animal=vehicles.find(v=>v.home==='inganok' && v.kind==='yak')!
  }

  get leading() { return this.phase==='leading' || this.phase==='balk' || this.phase==='led' }
  get fleeing() { return this.phase==='cry' || this.phase==='bolt' }
  unavailable(v:Vehicle) { return v===this.animal && (this.fleeing || this.phase==='gone') }
  get motion() {
    return this.left>0 ? 'balk' : this.phase==='bolt' || this.speed>6 ? 'bolt' : this.speed>.16 ? 'walk':'stand'
  }

  snapshot() {
    const {phase,left,chime,speed,time}=this
    return {phase,left,chime,speed,time}
  }

  step(sim:Simulation,dt:number) {
    const {animal:v}=this, p=v.position, feet=sim.position
    const mounted=sim.mode==='mounted' && sim.vehicle===v
    if (!sim.vehicle && sim.frame==='surface' && feet.distanceToSquared(urg)<18**2 &&
        (this.phase==='gone' || p.equals(v.station))) {
      p.copy(urg)
      v.yaw=0
      this.phase='idle'
      this.chime=0
    }
    if (this.phase==='gone' || this.phase==='idle' && !mounted) return
    const {events}=sim.world
    const signal=(name:string)=>events.emit('event',{site:this.fleeing?'giant-quarry':'onyx-path',name})
    const z=feet.z-origin[2], x=feet.x-origin[0]
    if (mounted && this.phase!=='ridden') {
      this.phase='ridden'
      signal('mounted')
    }
    if (mounted && z<=125 && z>-10 && Math.abs(x-axis(z))<6) {
      sim.mode='walk'
      sim.vehicle=undefined
      feet.y-=v.seat
      sim.velocity.clampLength(0,3.2)
      this.phase='leading'
      signal('leading')
    }
    if (this.leading && (sim.authority!=='player' || sim.mode==='free' || z>129 || Math.abs(x-axis(z))>8)
        || this.phase==='ridden' && !mounted) {
      this.phase='idle'
      this.left=0
      return
    }
    if (this.phase==='leading' && z<72) {
      this.phase='balk'
      this.left=2
      signal('balk')
    }
    if (this.leading && z<=0) {
      this.phase='cry'
      this.left=.84
      signal('cry')
      events.emit('sound',{site:'giant-quarry',name:'yak-cry'})
    }
    this.speed=sim.speed
    if (this.leading || this.fleeing) {
      const t=p.z-origin[2]
      if (this.left>0) {
        this.left=Math.max(0,this.left-dt)
        if (!this.left) {
          this.phase=this.phase==='cry' ? 'bolt' : 'led'
          if (this.fleeing) signal('bolt')
        }
      }
      if (this.phase==='balk') sim.velocity.clampLength(0,.38)
      const follow=this.left ? Math.min(t,z+4.1) : z+2.74
      const to=this.fleeing ? t-(this.left?0:18*dt) : Math.min(t+dt*4.5,Math.max(t-dt*9,follow))
      this.speed=Math.hypot(axis(to)-axis(t),to-t)/dt
      v.yaw=Math.atan((axis(to+.6)-axis(to-.6))/1.2)
      p.set(origin[0]+axis(to)+(this.fleeing?.39:0),origin[1]+height(to),origin[2]+to)
      if (to<-165) {
        signal('gone')
        this.phase='gone'
      }
    }
    this.time+=dt*(this.motion==='walk'?this.speed/1.2:1)
    this.chime+=this.speed*dt
    if (this.chime>13 && sim.frame==='surface' && p.distanceToSquared(feet)<40**2) {
      this.chime=0
      events.emit('sound',{site:'onyx-path',name:'silver'})
    }
  }
}
