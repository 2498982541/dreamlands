import { bulk,flank } from '../creatures/shantak/clip.ts'
import { Euler, MathUtils, Vector3, type Vector3Like } from 'three'
import type { EventBus } from '../core/events.ts'
import { frames, type FrameId, type Vec3 } from '../core/frames.ts'
import type { Settings } from '../core/save.ts'
import type { Passage, Places } from '../routes/path.ts'
import { locations } from '../routes/places.ts'
import { cavern, crossing, door, flight, offset as beyond, ramp, stair } from '../routes/threshold/way.ts'
import { transferPoint, wade, type Contact } from './collision.ts'
import { gait, gaits, plants } from '../creatures/dreamer/gait.ts'
import type { Gesture } from './dreamer.ts'
import type { Residence } from '../core/routes.ts'
import { origin as cairn } from '../regions/sentinels/range.ts'
import { crest } from '../terrain/crest.ts'
import { docks, harbours, nearDock, nearestQuay, terrace } from '../terrain/decks.ts'
import { coastalSpeed, sailingSpeed, sailingTimes, soundings, voyage } from './navigation.ts'
import { Journey, turn } from './journey.ts'
import { openFooting, openWater, roadFooting } from './recovery.ts'
import { Deck } from '../vehicles/deck.ts'
import { gangway } from '../vehicles/galley.ts'
import { Homeward } from '../routes/sunset/homeward.ts'
import { Ride } from '../creatures/yak/ride.ts'
import { Brink } from '../regions/giant-quarry/brink.ts'
import { fleet, type Vehicle } from './vehicles.ts'

export const dt = 1/60
const ascent=18, descent=26
export type Mode = 'walk' | 'run' | 'mounted' | 'aboard' | 'flying' | 'free' | 'carried' | 'waking'
export const pace = { walk:gaits.stride.speed,run:gaits.run.speed,mounted:14,aboard:coastalSpeed,flying:55,free:55 }

export class Controls {
  forward = 0
  right = 0
  rise = 0
  yaw = 0
  pitch = 0
  sprint = false
  jump = false
  act = false
  depart = false
  wake = false
  unstick = false
  harbour = ''
  consume() {
    this.jump = this.act = this.depart = this.wake = this.unstick = false
    this.harbour = ''
  }
}

export interface World {
  routes: Passage[]
  find: Places
  contact: Contact
  residence: Residence
  events: EventBus
  visit?(frame: FrameId,p: Vector3): void
  schedule?(job: () => void): void
}

interface Flight {
  time:number
  peak:number
  jumped:boolean
  running:boolean
  edge?:Vec3
  yaw:number
  pitch:number
  facing:number
  returning:boolean
}

export interface TravelSave {
  mode: Mode
  yaw: number
  pitch: number
  facing: number
  vehicle: string | -1
  fleet?: { id: string; frame: FrameId; position: Vec3; yaw: number }[]
  harbour: string
  motion?: { grounded:boolean; gesture:Gesture; velocity:Vec3; time:number; speed:number; stride:number; bank:number
    wind:number; ground:string; rush:number; spread:number; wakeTime:number; fade:number; stuck:number; foothold:Vec3
    lastGround?:Vec3; flight?:Flight; lastBreak?:number; dark:boolean; buffer:number; landing:number; clipTime:number; lastPlant:number; aft?:number }
  deck?: ReturnType<Deck['snapshot']>
  ride?: ReturnType<Ride['snapshot']>
  brink?: {time:number[]; whirr:number}
  course?: Vec3[]
  diving?: string
  morning?: boolean
  shore?: Vec3
  transfer?: { from: Vector3Like; goal: Vector3Like; left: number; boarding: boolean; lip?: Vector3Like }
  journey?: { id: string; metres: number; reverse: boolean; speed: number; active: boolean; heading: number }
}

function atStation(v:Vehicle) {
  return v.frame==='surface' && v.yaw===v.stationYaw && v.position.equals(v.station)
}

// The galley over the drowned city leaves that water to whoever comes with a ship of their own.
const aside = 80

export class Simulation {
  world: World
  frame: FrameId
  position = new Vector3()
  velocity = new Vector3()
  yaw = 0
  pitch = 0
  facing = 0
  bank = 0
  time = 0
  speed = 0
  stride = 0
  wind = 0
  private attitude = new Euler()
  mode: Mode = 'walk'
  gesture: Gesture = 'idle'
  settings: Settings
  vehicles: Vehicle[]
  vehicle?: Vehicle
  harbour = ''
  journey?: Journey
  deck?: Deck
  ride: Ride
  brink = new Brink()
  homeward = new Homeward()
  rush = -1
  spread = 0
  wakeTime = 0
  morning = false
  fade = 0
  private shore?: Vector3
  private diving?: Vehicle
  private blend?: TravelSave['transfer']
  private goal = new Vector3()
  private previous = new Vector3()
  ground = 'stone'
  private stuck = 0
  private foothold = new Vector3()
  private lastGround?:Vec3
  private flight?:Flight
  clipTime = 0
  private landing = 0
  // Metres still to walk from the gangway to the foredeck.
  aft = 0
  private buffer = 0
  private lastPlant = -1
  dark = false
  private lastBreak?:number
  private breaking?:{tick:number; length:number}
  private waypoints: Vec3[] = []
  private gateRelease?: () => void

  constructor(world: World,settings: Settings,frame: FrameId,position: Vec3) {
    this.world = world
    this.settings = settings
    this.frame = frame
    this.position.set(...position)
    this.vehicles = fleet()
    this.ride = new Ride(this.vehicles)
  }

  get breakProgress() {
    return this.breaking && this.breaking.tick/this.breaking.length
  }

  get savedPosition() {
    return this.breaking && this.flight ? this.flight.edge! : this.position.toArray()
  }

  snapshot(): TravelSave {
    const j = this.journey
    const moved = this.vehicles.flatMap(v =>
      atStation(v) ? [] :
        [{ id:v.id,frame:v.frame,position:v.position.toArray(),yaw:v.yaw }])
    return {
      mode:this.mode,yaw:this.yaw,pitch:this.pitch,facing:this.facing,harbour:this.harbour,
      motion:{
        grounded:this.world.contact.grounded,gesture:this.gesture,velocity:this.velocity.toArray(),time:this.time,
        speed:this.speed,stride:this.stride,bank:this.bank,wind:this.wind,ground:this.ground,
        rush:this.rush,spread:this.spread,wakeTime:this.wakeTime,fade:this.breaking ? 0 : this.fade,stuck:this.stuck,foothold:this.foothold.toArray(),
        lastGround:this.lastGround,flight:this.flight && {...this.flight},lastBreak:this.lastBreak,dark:!this.breaking && this.dark,
        buffer:this.buffer,landing:this.landing,clipTime:this.clipTime,lastPlant:this.lastPlant,aft:this.aft,
      },
      course:this.harbour && this.waypoints.length ? this.waypoints.slice() : undefined,
      diving:this.diving?.id,morning:this.morning,shore:this.shore?.toArray(),
      fleet:moved.length ? moved : undefined,vehicle:this.vehicle?.id ?? -1,
      deck:this.deck?.snapshot(),ride:this.ride.snapshot(),
      brink:{whirr:this.brink.whirr,time:this.brink.time.slice()},
      transfer:this.blend && {...this.blend},
      journey:j && {
        id:j.route.id,metres:j.distance,reverse:j.reverse,speed:j.speed,active:j.active || j.resuming,heading:j.heading,
      },
    }
  }

  restore(state: TravelSave) {
    this.mode = state.mode
    this.yaw = state.yaw
    this.facing = state.facing
    this.pitch = state.pitch
    if (state.motion) {
      const {grounded,velocity,foothold,flight,...pose} = state.motion
      this.world.contact.grounded = grounded
      this.velocity.set(...velocity)
      this.foothold.set(...foothold)
      Object.assign(this,pose)
      this.flight=flight && {...flight}
    }
    if (state.ride) Object.assign(this.ride,state.ride)
    if (state.brink) Object.assign(this.brink,{whirr:state.brink.whirr,time:state.brink.time.slice()})
    state.fleet?.forEach(saved => {
      const v = this.vehicles.find(v=>v.id===saved.id)!
      v.position.set(...saved.position)
      v.frame = saved.frame
      v.yaw = saved.yaw
    })
    this.morning = !!state.morning
    if (state.shore) this.shore = new Vector3(...state.shore)
    this.vehicle = this.vehicles.find(v=>v.id===state.vehicle)
    if (this.flight?.returning && this.flight.edge && !this.vehicle) this.returnToEdge(this.flight)
    this.diving = this.vehicles.find(v=>v.id===state.diving)
    if (state.course) {
      this.harbour = state.harbour
      this.waypoints = state.course.slice()
    } else if (state.harbour) this.plot(state.harbour)
    this.blend=state.transfer && {...state.transfer}
    if (state.journey) {
      const { id,metres,reverse,speed,heading,active } = state.journey
      const route = this.world.routes.find(r => r.id===id)!
      const j=this.journey=new Journey(route,reverse,this.world.residence,this.world.events)
      j.distance=metres
      j.sample()
      Object.assign(j,{speed,heading,resuming:active})
      if (active) j.open()
    }
    if (state.deck) {
      this.deck=this.journey?.deck ?? new Deck()
      this.deck.restore(state.deck)
    }
    if (state.mode==='waking') this.gateRelease=this.world.residence.pin('deeper-slumber')
    this.returnCarriers()
  }

  get authority() {
    return this.mode==='waking' ? 'wake' : this.shore ? 'waiting' : this.journey && !this.journey.active ? 'waiting' : this.journey ?
      this.journey.route.mode==='walk' ? 'path' : 'journey' : this.blend ? 'boarding' : 'player'
  }

  private returnCarriers() {
    for (const v of this.vehicles) {
      const distance=v.frame===this.frame ? v.position.distanceToSquared(this.position) : Infinity
      if (v.mode==='aboard') this.world.contact.moor(v,v!==this.vehicle && distance<60**2)
      if (distance<=300**2 || v===this.vehicle || this.ride.unavailable(v)) continue
      // The diver's ship waits overhead, and the sky ship at its quay while the traveller is up there.
      if (v===this.diving || v.position.y>7000 && v.frame===this.frame && this.position.y>7000) continue
      v.frame = 'surface'
      v.position.copy(v.station)
      if (v.home==='sunken-city' && this.vehicle?.mode==='aboard') v.position.x += aside
      v.yaw = v.stationYaw
    }
  }

  get shipPitch() {
    const j=this.journey
    return j?.active && j.route.mode==='aboard' && j.speed ?
      Math.asin(j.direction.y)*(j.deck ? .12 : .46)*MathUtils.smoothstep(j.route.length-j.distance,0,20) : 0
  }

  private forward(v:Vehicle,out:Vector3) {
    const k=1+this.aft/Deck.station.z
    return out.set(Deck.station.x*k,v.seat,Deck.station.z*k)
  }

  private passenger(v:Vehicle,out=this.position) {
    if (this.deck) {
      if (this.aft) this.forward(v,this.deck.feet)
      out.copy(this.deck.feet)
    }
    else if (v.mode==='aboard') this.forward(v,out)
    else out.set(0,v.seat,0)
    return out.applyEuler(this.attitude.set(this.shipPitch,v.yaw,this.bank,'YXZ')).add(v.position)
  }

  private placeVehicle() {
    const v = this.vehicle
    if (!v) return
    v.frame = this.frame
    v.yaw = this.facing
    v.position.copy(this.position).y -= v.seat
  }

  private beginBlend(from:Vector3,boarding=false,lip?:Vector3) {
    this.blend={from:from.clone(),goal:this.goal.clone(),left:1,boarding,lip}
    this.stop()
  }

  settle() {
    this.release('walk')
    this.gesture='idle'
    this.world.contact.grounded=true
  }

  private stop() {
    this.stuck=this.speed=this.bank=0
    this.lastGround=this.flight=undefined
    this.landing=this.buffer=0
    this.velocity.setScalar(0)
  }

  private release(mode:'walk'|'free'|'waking') {
    this.aft=0
    if (this.deck) this.facing+=this.deck.yaw
    const left=this.vehicle
    // A ship left past the brink, or high over land, has no sea to lie on; it is found at home again.
    if (left?.mode==='aboard' && left.frame==='surface' && !this.world.contact.terrain.water('surface',left.position.x,left.position.z)) {
      left.position.copy(left.station)
      left.yaw=left.stationYaw
    }
    this.mode=mode
    this.deck=this.vehicle=undefined
    this.harbour=''
    if (mode!=='free') this.stop()
    else {
      this.lastGround=this.flight=undefined
      this.landing=this.buffer=0
    }
  }

  interaction() {
    if (this.authority!=='player' || this.settings.travel.free || this.ride.leading) return
    const passage=this.passage()
    // At the lower quay the ship has several courses. F alone takes the gangway.
    const path=passage && passage.route.id!=='threshold' && (passage.reverse || passage.route.mode!=='aboard')
      ? passage : undefined
    const {vehicle:v,frame,position,world:{contact}}=this
    if (v) {
      if (path && (path.route.mode==='dive'||path.route.mode==='flying'||path.route.id==='leap')) return path
      const afloat=v.mode==='aboard'
      const berth=afloat && nearDock(v.position.x,v.position.z)
      if (afloat && !berth) return
      if (this.deck && this.deck.feet.lengthSq()>4) return {kind:'deck' as const,vehicle:v}
      const goal=v.position.clone()
      const clearance=v.kind==='shantak' ? 2.9 : 1.5
      for (const side of berth ? [0] : [clearance,-clearance]) {
        if (berth) goal.set(...berth.shore)
        else {
          goal.copy(v.position)
          goal.x+=Math.cos(v.yaw)*side
          goal.z-=Math.sin(v.yaw)*side
        }
        const height=contact.support(frame,goal)
        if (Math.abs(v.position.y-height)>1.5) continue
        const water=contact.terrain.water(frame,goal.x,goal.z)
        if (water && water.level-height>wade) continue
        goal.y=height
        const lip=contact.crossing(v,goal)
        if (contact.transfer(frame,this.gate,goal,lip))
          return {kind:afloat?'leave' as const:'dismount' as const,vehicle:v,goal,lip}
      }
      return
    }
    let nearest=path?.distance ?? Infinity
    let transfer
    for (const vehicle of this.vehicles) {
      if (vehicle.frame!==frame || this.ride.unavailable(vehicle)) continue
      const p=vehicle.position,d=position.distanceTo(p)
      if (d>=nearest || d>=(vehicle.kind==='shantak' ? 7.5 : 5)) continue
      const ship=vehicle.mode==='aboard'
      if (ship) {
        const water=contact.terrain.water(frame,p.x,p.z)
        if (frame!=='surface' || !water || Math.abs(water.level-p.y)>.2) continue
      }
      const goal=p.clone().setY(p.y+vehicle.seat)
      const lip=contact.crossing(vehicle,position)
      if (!contact.transfer(frame,position,goal,lip)) continue
      transfer={kind:ship?'board' as const:'mount' as const,vehicle,goal,lip}
      nearest=d
    }
    return transfer ?? path
  }

  private interact() {
    const action=this.interaction()
    if (!action) return
    if (action.kind==='passage') return this.depart(action)
    const v=action.vehicle
    if (v.mode==='aboard') {
      if (this.vehicle) {
        this.bank=0
        this.passenger(v)
      }
      this.world.contact.moor(v,true)
    }
    if (action.kind==='deck') return this.release('walk')
    this.goal.copy(action.goal)
    this.beginBlend(this.position,!this.vehicle,action.lip)
    this.vehicle=v
    this.diving=undefined
    this.deck=undefined
  }

  private transfer() {
    const b=this.blend!
    b.left = Math.max(0,b.left-dt/.82)
    if (this.journey?.route.mode==='aboard') {
      const v=this.vehicle!
      v.position.lerpVectors(b.from,b.goal,MathUtils.smoothstep(1-b.left,0,1))
      v.yaw=this.facing
      this.passenger(v)
    } else transferPoint(this.position,b.from,b.goal,1-b.left,b.lip)
    this.gesture = 'climb'
    if (b.left) return
    this.blend=undefined
    if (this.journey) return
    if (b.boarding) {
      const v = this.vehicle!
      this.facing = v.yaw
      this.mode = v.mode
      if (v.mode==='aboard') this.aft=-Deck.station.z
    } else this.release('walk')
  }

  // Where courses and the gangway are reckoned from: aboard, the traveller stands well forward of it.
  private get gate() {
    const v=this.vehicle
    return v?.mode==='aboard' ? v.position.clone().setY(v.position.y+v.seat) : this.position
  }

  private passage() {
    if (this.authority!=='player') return
    const {frame,gate:position,vehicles}=this
    let best
    for (const route of this.world.routes) {
      const reverse=route.reversible && frame===route.to.frame &&
        this.goal.set(...route.segments.at(-1)!.exit.position).distanceTo(position)<5
      if (!reverse && frame!==route.from.frame) continue
      if (!reverse) this.goal.set(...route.segments[0].entry.position)
      const distance=this.goal.distanceTo(position)
      // The bird hangs over the gulf with nothing to steer by: leap from wherever it has strayed.
      const anywhere=route.id==='leap' && this.mode==='flying'
      const reach=route.mode==='dive' && !reverse ? 10 : 5
      if (distance>reach && !anywhere || best && distance>=best.distance) continue
      if ((route.mode==='flying' || route.id==='leap') && this.mode!=='flying') continue
      let ship,diving
      if (route.mode==='aboard') {
        ship=reverse ? vehicles.find(v=>v.home===route.from.site && v.mode==='aboard') : this.vehicle
        if (ship?.mode!=='aboard' || ship.home!==route.from.site || ship.position.distanceTo(this.goal)>5) continue
        // The sky quay adjoins the deck. Cast off from inside its rails.
        if (reverse && Math.abs(position.x-ship.position.x)>Deck.halfWidth) continue
      }
      if (route.mode==='dive') {
        if (!reverse && this.mode!=='aboard') continue
        if (reverse) {
          this.goal.set(...route.segments[0].entry.position)
          diving=this.diving ?? vehicles.find(v=>v.mode==='aboard' && v.frame===frame && v.position.distanceTo(this.goal)<5)
          if (!diving) continue
        }
      }
      best={kind:'passage' as const,route,reverse,distance,ship,diving}
    }
    return best
  }

  depart(path=this.passage()) {
    if (!path) return
    const {route,reverse,ship,diving}=path
    if (ship) {
      this.vehicle=ship
      this.facing=ship.yaw
    }
    if (diving) this.diving=diving
    this.journey=new Journey(route,reverse,this.world.residence,this.world.events)
  }

  // The preview's ship or carriage is gone. Keep sound walking saves, including elevated streets.
  resumeWalker() {
    const {frame,position:p,world:{contact}}=this
    if (frame!=='surface' || this.settings.travel.free) return
    const ground=contact.support(frame,p)
    if (Math.abs(p.y-ground)<=.5 && (contact.terrain.water(frame,p.x,p.z)?.level ?? -Infinity)-ground<=wade) return
    p.copy(contact.shore(frame,p,nearestQuay(p.x,p.z)))
  }

  private drift() {
    const { frame,position,world } = this
    const refuge = frame==='surface' ? nearestQuay(position.x,position.z) :
      world.find(frame==='moon' ? 'moon-city' : 'gug-city')
    this.release('walk')
    this.shore = world.contact.shore(frame,position,refuge)
  }

  unstick() {
    if (this.authority!=='player' || this.breaking || this.flight?.returning || this.homeward.sleep>=0) return
    const {frame,position:p,world:{contact,find},vehicle:v}=this
    if (v?.mode==='aboard') {
      const ships=this.vehicles.filter(o=>o!==v && o.mode==='aboard' && o.frame===frame).map(o=>o.position)
      this.shore=openWater(contact,v.position,v.yaw,gangway(v.kind).hull,this.waypoints,ships)
      if (this.shore) this.stop()
      return
    }
    if (frame==='void') {
      // There is no ground in this frame. Restore the mount at the current position.
      this.vehicle=this.vehicles.find(o=>o.home==='kadath')!
      this.mode='flying'
      this.stop()
      this.placeVehicle()
      this.shore=p.clone()
      return
    }
    const refuge=frame==='surface' ? nearestQuay(p.x,p.z) : frame==='sunset' ? terrace :
      find(frame==='threshold' ? 'deeper-slumber' : frame==='moon' ? 'moon-city' : 'gug-city')
    const last=this.lastGround ?? this.foothold.toArray()
    const target=(frame==='surface' && roadFooting(contact,p)) ||
      openFooting(contact,frame,p,[last,refuge])
    if (!target) return
    this.release('walk')
    this.diving=undefined
    this.shore=target
  }

  // Behind the black: a mount left hanging in the air comes down beside the traveller.
  private alight() {
    const {frame,position,world:{contact}}=this
    for (const v of this.vehicles) {
      if (v.mode==='aboard' || v.frame!==frame || atStation(v) || this.ride.unavailable(v) ||
          v.position.y-contact.support(frame,v.position)<2) continue
      const spot=openFooting(contact,frame,position,[])
      if (spot) v.position.copy(spot)
    }
  }

  // Sets the traveller down anywhere: flying where free flight is on, on foot (and falling) where not.
  relocate(frame:FrameId,position:Vec3,yaw:number,pitch:number) {
    this.release(this.settings.travel.free ? 'free' : 'walk')
    this.stop()
    this.homeward.sleep=-1
    this.journey?.release()
    this.gateRelease?.()
    this.journey=this.blend=this.diving=this.shore=this.gateRelease=this.breaking=undefined
    this.world.contact.grounded=false
    this.frame=frame
    this.position.set(...position)
    this.yaw=this.facing=yaw
    this.pitch=pitch
  }

  wake() {
    const j=this.journey
    this.release('waking')
    if (this.dark) this.fade=0
    this.dark=false
    this.shore=undefined
    this.journey=undefined
    this.blend=undefined
    this.diving=undefined
    this.wakeTime = 1
    j?.release()
    this.gateRelease ??= this.world.residence.pin('deeper-slumber')
  }

  private waking() {
    if (this.fade>0 && this.frame==='sunset') {
      this.fade = Math.min(1,this.fade+dt/2)
      if (this.fade<1) return
    } else this.fade = Math.max(0,this.fade-dt)
    this.gesture = 'wake'
    if (!this.world.residence.collisionReady('deeper-slumber')) return
    if (this.wakeTime===1) {
      this.position.set(...this.world.find('deeper-slumber'))
      this.facing = this.yaw = Math.PI // the light in the gate
      this.pitch = 0
    }
    this.frame = 'threshold'
    this.wakeTime = Math.max(0,this.wakeTime-dt)
    if (!this.wakeTime) {
      this.fade = 0
      this.gateRelease!()
      this.gateRelease = undefined
      this.mode = this.settings.travel.free ? 'free' : 'walk'
    }
  }

  // Walk from the last stair into the wood, or back. Everything keeps its place
  // relative to the walker while the origin changes.
  private cross() {
    const {position:p}=this, way=crossing(this.frame,p)
    if (!way) return
    if (!this.world.residence.collisionReady(way>0 ? 'enchanted-wood' : 'deeper-slumber')) {
      p.copy(this.previous)
      this.velocity.setScalar(0)
      return
    }
    this.frame = way>0 ? 'surface' : 'threshold'
    p.addScaledVector(beyond,way)
    this.foothold.addScaledVector(beyond,way)
    this.lastGround = undefined
  }

  activate(j: Journey) {
    if (!j.open()) return false
    if (!j.resuming) {
      j.depart()
      const kind=j.route.mode, ship=kind==='aboard' && this.vehicle!
      this.goal.copy(j.position)
      if (ship) {
        if (j.reverse) {
          this.goal.copy(ship.position)
          j.deck!.feet.subVectors(this.position,ship.position).applyAxisAngle(this.previous.set(0,1,0),-ship.yaw)
        } else this.goal.y-=2
        if (j.deck) this.deck=j.deck=this.deck ?? j.deck
      }
      this.beginBlend(ship ? ship.position : this.position)
      this.harbour = ''
      this.mode = kind==='walk' ? 'walk' : 'carried'
      if (kind==='dive' && !j.reverse) this.diving = this.vehicle
      if (kind!=='aboard' && kind!=='flying') { this.vehicle = undefined; this.deck=undefined }
    }
    return true
  }

  private traverse(j: Journey,c: Controls) {
    if (!j.active && !this.activate(j)) return
    const change = turn(j.heading-this.facing)
    this.facing += MathUtils.clamp(change,-dt*3,dt*3)
    this.bank += (MathUtils.clamp(.33*change,-.45,.45)-this.bank)*.12
    if (this.blend) {
      this.transfer()
      if (j.route.mode!=='aboard') this.placeVehicle()
      this.yaw += turn(this.facing-this.yaw)*.09
      return
    }
    const heading = j.heading
    const arrived = j.advance(dt,c.forward,c.sprint)
    this.yaw += turn(j.heading-heading)
    this.frame = j.segment.frame
    this.velocity.copy(j.direction).multiplyScalar(j.speed)
    this.position.copy(j.position)
    this.speed = Math.abs(j.speed)
    this.wind = j.wind
    if (j.route.mode==='walk') {
      this.ground='stone'
      if (Math.abs(j.direction.y)>.75) this.gesture=this.speed<.1 ? 'idle' : 'climb'
      else this.pace(j.speed*Math.hypot(j.direction.x,j.direction.z),true)
    } else this.gesture =
      j.route.mode==='aboard' ? 'rail' : j.route.mode==='flying' ? 'ride' : 'fall'
    if (j.route.mode==='aboard') {
      const v=this.vehicle!
      v.frame=this.frame
      v.yaw=this.facing
      const lift=1-MathUtils.smoothstep(j.distance-j.route.segments[1].start,0,40)
      const afloat=j.deck ? 1-MathUtils.smoothstep(j.position.y,2,7) : +(j.distance<j.route.segments[1].start)
      const heave=afloat ? this.world.contact.terrain.water(this.frame,j.position.x,j.position.z)!.level*afloat : 0
      const sky=j.deck ? 1-MathUtils.smoothstep(j.route.length-j.distance,0,104) : 1-lift
      const shift=j.deck ? -gangway(v.kind).offset*sky : 0
      v.position.set(Math.sin(v.yaw)*shift,heave-2+(2-v.seat)*sky,Math.cos(v.yaw)*shift).add(j.position)
      if (j.deck) this.gesture=this.aft ? 'walk' : j.deck.step(c,this.yaw-this.facing,j.distance,dt)
      else {
        // Back to the gangway before she ties up.
        const ashore=-Deck.station.z*(1-MathUtils.smoothstep(j.route.length-j.distance,0,60))
        if (ashore>this.aft) { this.aft=ashore; this.gesture='walk' }
      }
      if (arrived) this.bank=0
      this.passenger(v)
    } else if (j.reverse && j.route.mode==='dive' && !this.settings.travel.free) {
      const v=this.diving!
      this.passenger(v,this.goal)
      this.position.lerp(this.goal,1-MathUtils.smoothstep(j.distance,0,6))
    } else this.placeVehicle()
    if (!arrived) return
    this.journey = undefined
    this.velocity.setScalar(0)
    if (j.reverse && j.route.mode==='dive') {
      this.vehicle=this.diving
      this.diving=undefined
      this.facing=this.vehicle!.yaw
    }
    if (this.settings.travel.free) this.release('free')
    else if (j.route.mode==='flying' || j.reverse && (j.deck || j.route.mode==='dive')) this.mode=this.vehicle!.mode
    else this.release('walk')
    j.release()
    this.world.events.emit('event',{ site:j.route.id,name:'arrival' })
  }

  private plot(id: string) {
    this.harbour = id
    const order=this.waypoints=[]
    const v=this.vehicle!, dock=docks.get(id)!
    const berth=v.home!==id && dock.visitor ? dock.visitor : dock.home
    const {terrain}=this.world.contact, {hull}=gangway(v.kind)
    const ships=this.vehicles.filter(o=>o!==v && o.mode==='aboard' && o.frame==='surface').map(o=>o.position)
    const plan=voyage({terrain,hull,ships,chart:this.soundings()},v.position.clone(),berth)
    const schedule = this.world.schedule
    const run = () => {
      if (this.waypoints!==order || this.harbour!==id) return
      const until = performance.now()+2.2
      do {
        const result = plan.next()
        if (result.done) {
          this.waypoints = result.value
          if (!this.waypoints.length) this.harbour = ''
          return
        }
      } while (!schedule || performance.now()<until)
      schedule(run)
    }
    if (schedule) schedule(run)
    else run()
  }

  private clearBerth(id: string) {
    const d = docks.get(id)!
    if (d.visitor) return
    const moored = this.vehicles.find(v => v!==this.vehicle && v.mode==='aboard' && v.frame==='surface' &&
      Math.hypot(v.position.x-d.x,v.position.z-d.z)<2)
    if (!moored) return
    this.world.contact.moor(moored,false)
    const [x,,z] = d.anchorage
    moored.position.set(x,this.world.contact.terrain.water('surface',x,z)!.level,z)
    moored.yaw = d.yaw
  }

  private plant(strength:number,side:number,reach:number) {
    if (this.time-this.lastPlant<.3-1e-8) return
    const c=Math.cos(this.facing), s=Math.sin(this.facing)
    const foot=this.goal.copy(this.position)
    foot.x+=side*c-reach*s
    foot.z-=side*s+reach*c
    this.ground=this.journey ? 'stone' : this.world.contact.surface(this.frame,foot)
    this.world.events.emit('footstep',{ground:this.ground,strength})
    this.lastPlant=this.time
  }

  private pace(signed:number,powered:boolean) {
    const speed=this.speed=Math.abs(signed)
    if (speed<.1) { this.gesture='idle'; return }
    const name=gait(speed), clip=gaits[name]
    const run=name==='run'
    this.gesture=run ? 'run' : 'walk'
    const before=this.stride/(2*Math.PI)
    const {walk,stride,run:fast}=gaits
    const rate=speed<walk.speed ? speed/(walk.speed*walk.seconds) : speed<stride.speed ?
      MathUtils.lerp(1/walk.seconds,1/stride.seconds,MathUtils.smoothstep(speed,walk.speed,stride.speed)) :
      MathUtils.lerp(1/stride.seconds,1/fast.seconds,MathUtils.smoothstep(speed,stride.speed,fast.speed))
    const after=before+Math.sign(signed)*dt*rate
    this.stride=after*2*Math.PI
    if (!powered) return
    for (const phase of plants) {
      if (Math.floor(before-phase)!==Math.floor(after-phase))
        this.plant(run ? 1.13 : 1,phase ? .055 : -.055,clip.reach)
    }
  }

  private airborne(supported:boolean) {
    const {yaw,pitch,facing,frame,velocity:v,previous:p}=this
    return this.flight={
      time:0,peak:p.y,jumped:false,running:Math.hypot(v.x,v.z)>2,
      // A crag too narrow to stand on again: back to where one last stood well.
      edge:supported ? this.world.contact.stepBack(frame,p,v) ?? (this.lastGround && Math.hypot(p.x-this.lastGround[0],p.z-this.lastGround[2])<16 ? this.lastGround : undefined) : undefined,
      yaw,pitch,facing,returning:false,
    }
  }

  private leaveFlight() {
    const {frame,position:p,world:{contact}}=this
    this.release('walk')
    // Nothing out there to land on: the shantak takes the dreamer up again.
    if (frame==='void') {
      this.vehicle=this.vehicles.find(v=>v.home==='kadath')!
      this.mode='flying'
      this.placeVehicle()
      return
    }
    contact.grounded=false
    let q=contact.below(frame,p)
    if (q && p.y-Math.max(q.y,contact.terrain.water(frame,p.x,p.z)?.level ?? -Infinity)<=40) return
    if (!q && frame==='surface' && p.z<crest(p.x)) {
      q=contact.below(frame,new Vector3(p.x,16000,crest(p.x)+30))
    }
    if (!q && frame==='sunset') q=new Vector3(...terrace)
    if (!q && frame==='threshold') {
      // The stairs wind, so look for the nearest tread of the way itself.
      const way=p.z<door+4 ? flight : stair
      const at=p.z<-cavern ? new Vector3(0,0,Math.max(-47,p.z)) :
        way.along(MathUtils.clamp(way.nearest(p.x,p.z).s,0,way.length)).p
      q=contact.below(frame,at.setY(ramp(at.x,at.z)+1.5))
      if (!q) return this.wake()
    }
    if (!q || (contact.terrain.water(frame,q.x,q.z)?.level ?? -Infinity)>q.y) this.drift()
    else this.shore=q
    this.dark=true
  }

  get falling() { return !!this.flight && this.velocity.y<0 }

  get airRush() {
    const gain=this.breaking ? 1-MathUtils.smoothstep(this.breaking.tick,-12,12) : 1
    return this.falling ? -this.velocity.y/18*gain : this.wind
  }

  private returnToEdge(f:Flight) {
    this.position.set(...f.edge!)
    this.facing=f.facing
    this.yaw=f.yaw
    this.pitch=f.pitch
    if (this.vehicle) {
      this.vehicle.position.copy(this.position)
      this.vehicle.yaw=f.facing
    }
    this.release('walk')
    this.gesture='idle'
    this.world.contact.grounded=true
  }

  private breakDream() {
    const {tick,length}=this.breaking!
    // Let the traveller fall out of the shot before the words appear.
    if (tick<length) {
      if (tick===0) this.world.events.emit('sound',{site:'dreamer',name:'dream-break'})
      if (!this.world.contact.grounded) {
        this.velocity.y=Math.max(-65,this.velocity.y-descent*dt)
        this.world.contact.move(this.frame,this.position,this.velocity,dt,false,true,undefined,this.flight!.jumped)
      }
      this.fade=MathUtils.smoothstep(tick,length-12,length)
    } else {
      if (tick===length) this.returnToEdge(this.flight!)
      this.fade=1-MathUtils.smoothstep(tick-length,30,66)
      if (!this.fade) {
        this.breaking=undefined
        this.dark=false
      }
    }
  }

  private locomotion(supported:boolean,powered:boolean) {
    const {position:p,world:{contact}}=this
    const speed=this.speed=Math.hypot(p.x-this.previous.x,p.z-this.previous.z)/dt
    if (this.vehicle) this.gesture='ride'
    if (!contact.grounded && !this.flight) this.airborne(supported)
    const f=this.flight
    if (f) {
      f.time+=dt
      f.peak=Math.max(f.peak,p.y)
      const drop=f.peak-p.y
      if (drop>40) f.returning=true
      if (f.returning) {
        this.dark=true
        if (!this.vehicle) this.gesture='fall'
        if (f.edge && !this.vehicle) {
          const repeat=this.lastBreak!==undefined && this.time-this.lastBreak<30
          this.lastBreak=this.time
          this.breaking={tick:-18,length:repeat ? 72 : 144}
          return
        }
        this.fade=Math.min(1,this.fade+dt*2.5)
        if (this.fade<1) return
        if (f.edge) this.returnToEdge(f)
        else this.leaveFlight()
        return
      }
      if (!contact.grounded) {
        if (this.vehicle) return
        if (f.jumped && f.time<.98) {
          const taking=f.time<=.067
          this.gesture=taking ? f.running ? 'takeoffRun' : 'takeoff' : f.running ? 'airRun' : 'air'
          this.clipTime=f.time-(taking ? 0 : .067)
        } else this.gesture='fall'
        return
      }
      this.flight=undefined
      if (!this.vehicle && (f.jumped || drop>.32)) {
        const run=speed>2
        this.gesture=run ? 'landRun' : 'land'
        this.landing=drop>5 ? .32 : .23
        this.clipTime=0
        this.plant(1.14+Math.min(1,drop/16)+(drop>5 ? .38 : 0),0,run ? .14 : 0)
        return
      }
    }
    if (this.vehicle) return
    if (this.landing>0) {
      this.clipTime+=dt
      if (this.clipTime<this.landing) return
      this.landing=0
      this.stride=this.gesture==='landRun' ? this.clipTime/gaits.run.seconds*2*Math.PI : 0
    }
    this.pace(speed,powered)
  }

  private steer(c: Controls) {
    const { contact } = this.world
    const p = this.position, v = this.velocity, m = this.mode
    if (this.shore || m==='carried' || m==='waking') return
    const air = m==='free' || m==='flying', aboard = m==='aboard'
    const cos = Math.cos(this.yaw), sin = Math.sin(this.yaw)
    const forward = c.forward*(air ? Math.cos(this.pitch) : 1)
    const goal = this.goal.set(c.right*cos-forward*sin,air ? c.rise+c.forward*Math.sin(this.pitch) : 0,
      -c.right*sin-forward*cos)
    if (aboard) {
      if (c.harbour) this.plot(c.harbour)
      else if (c.forward || c.right) this.harbour = ''
      if (this.harbour && this.waypoints.length) {
        goal.set(...this.waypoints[0]).sub(this.vehicle!.position).y = 0
        if (goal.length()<(this.waypoints.length===1 ? .005 : .65)) {
          this.waypoints.shift()
          // An approaching vessel may still cross the anchorage before the final leg.
          if (this.waypoints.length===1) this.clearBerth(this.harbour)
          if (!this.waypoints.length) this.harbour = ''
          goal.setScalar(0)
        }
      }
    }
    const demand = goal.lengthSq()>.01
    if (this.diving && p.y>=0) this.diving=undefined
    const walking = !air && !aboard && !this.diving
    const water = walking && contact.terrain.water(this.frame,p.x,p.z)
    const lift = this.vehicle?.seat ?? 0
    const body = this.vehicle?.kind==='shantak' ? bulk : undefined
    const depth = water ? Math.max(0,water.level-p.y+lift) : 0
    // The Oukranos needs more braking room to keep the full keel inside each bend.
    const river = p.y>3 || this.harbour && this.waypoints[0]?.[1]>0
    const cruise = !aboard ? pace[m] : river ? (this.harbour ? 20 : pace.aboard) :
      (this.cruise??=sailingSpeed(contact.terrain))(p.x,p.z)
    const limit = this.harbour ? Math.min(cruise,Math.sqrt((river ? 12 : 14)*goal.length())) : cruise*(1-.62*Math.min(1,depth/wade))
    const foot=walking && !this.vehicle
    if (this.harbour) goal.normalize()
    goal.clampLength(0,1).multiplyScalar(limit)
    const vy = v.y
    if (!air) v.y = 0
    if (this.flight && !demand && (this.flight.jumped || depth===0 && this.ground!=='planks')) goal.copy(v)
    // A short drop from a gangway still needs braking room on the receiving deck.
    const control=this.flight ? !demand && !this.flight.jumped ? 7 : 1.9 : 16
    goal.sub(v).clampLength(0,dt*(air ? 34 : aboard ? 8 : control))
    v.add(goal)
    if (!air) {
      const gravity=foot && this.flight ? (vy>0 ? ascent : descent) : frames[this.frame].gravity
      v.y=Math.max(-65,vy-gravity*dt)
    }
    let change = v.x*v.x+v.z*v.z>.01 ? turn(Math.atan2(-v.x,-v.z)-this.facing) : 0
    // Keep the hull parallel to the quay while moving out of the berth.
    if (aboard && (!demand || nearDock(this.vehicle!.position.x,this.vehicle!.position.z,45))) change = 0
    if (this.harbour && this.waypoints.length) {
      const [next,beyond]=this.waypoints
      if (river && beyond && !nearDock(p.x,p.z,30)) {
        const x=next[0]-p.x,z=next[2]-p.z
        const dx=beyond[0]-next[0],dz=beyond[2]-next[2]
        const look=Math.max(0,1-Math.hypot(x,z)/gangway(this.vehicle!.kind).hull.bow)*Math.hypot(x,z)/Math.hypot(dx,dz)
        const reverse=this.harbour==='thran'?1:-1
        change=turn(Math.atan2(-reverse*(x+look*dx),-reverse*(z+look*dz))-this.facing)* .035
      }
      const dock = docks.get(this.harbour)!
      const distance = Math.hypot(dock.x-p.x,dock.z-p.z)
      if (this.waypoints.length===1 || dock.id==='celephais' && distance<75 || dock.id==='thran' && distance<45) change = turn(dock.yaw-this.facing)
    }
    const heading = this.facing+MathUtils.clamp(change,-dt*5,dt*5)
    this.bank += ((air ? MathUtils.clamp(change,-.62,.62) : aboard ? .043*Math.sin(this.time*1.07) : 0)-this.bank)*.08
    this.wind = .05*Math.sin(this.time*.84)+.24*this.bank
    this.previous.copy(p)
    if (aboard) {
      v.y = 0
      const deck = this.vehicle!
      this.facing = deck.yaw = contact.sail(deck.position,v,dt,deck.yaw,heading,gangway(deck.kind).hull)
      deck.position.y = contact.terrain.water('surface',deck.position.x,deck.position.z)!.level
      this.passenger(deck)
      this.gesture = this.aft ? 'walk' : 'rail'
    } else {
      this.facing = heading
      p.y -= lift
      const ground = contact.ground(this.frame,p)
      this.ground = ground.ground
      // A restored walker at the waterline has no previous contact tick.
      if (walking && p.y===ground.height) contact.grounded = true
      if (!ground.excluded && p.y<ground.height-1) { this.wake(); return }
      const vz = v.z
      if (air && this.frame==='surface' && ground.nightfall) {
        const distance = crest(p.x)-p.z
        v.z -= 3*ground.nightfall
        if (distance>2500 && v.z<0) v.z *= Math.max(0,(3000-distance)/500)
      }
      if (walking) this.flank()
      const supported=contact.grounded
      if (foot) {
        this.buffer=c.jump && depth<=.5 ? .12 : Math.max(0,this.buffer-dt)
        const grace=this.flight?.edge && !this.flight.jumped && this.flight.time<=.1
        if (this.buffer && depth<=.5 && (supported || grace)) {
          const f=this.flight ?? this.airborne(true)
          f.jumped=true
          f.time=0
          this.landing=this.buffer=0
          contact.grounded=false
          v.y=Math.sqrt(2*ascent*1.1)-ascent*dt/2
        }
      }
      contact.move(this.frame,p,v,dt,air,walking,body,this.flight?.jumped)
      if (walking) {
        this.previous.y-=lift
        this.locomotion(supported,demand)
        this.previous.y+=lift
        const local = contact.terrain.water(this.frame,p.x,p.z)
        if (!this.flight?.returning && local && local.level-p.y>wade+1e-6) {
          this.drift()
          return
        }
        if (contact.grounded && (ground.normal[1]>.8 || p.y>ground.height+.3 || ground.excluded) &&
            (!this.lastGround || this.goal.set(...this.lastGround).distanceToSquared(p)>1) &&
            this.foothold.distanceToSquared(p)>.25 && !contact.enclosed(this.frame,p,false,true)) this.lastGround=p.toArray()
      }
      if (air && this.frame==='surface' && ground.nightfall) {
        p.z = Math.max(p.z,crest(p.x)-3000)
        v.z = vz
      }
      if (this.vehicle) p.y += lift
      if (!walking) this.gesture = this.vehicle ? 'ride' : air || v.y<-3 ? 'fall' : v.lengthSq()<.04 ? 'idle' : 'walk'
      this.placeVehicle()
    }
    if (!foot) this.speed = p.distanceTo(this.previous)/dt
    if (!demand || contact.held || air && this.frame==='surface' && p.z<=crest(p.x)-2999 ||
        this.foothold.distanceToSquared(p)>.25) {
      this.foothold.copy(p)
      this.stuck = 0
    } else this.stuck += dt
    const bounds = frames[this.frame].bounds
    if (!this.flight && (p.y<bounds[0] || p.y>=bounds[1])) this.wake()
    else if (this.stuck>=.6 && !aboard) {
      this.stuck = 0
      if (walking && depth>.6 && nearDock(p.x,p.z,90)) { this.drift(); return }
      this.previous.copy(p).y -= lift
      if (contact.enclosed(this.frame,this.previous,air,walking,body)) {
        const ground=contact.retreat(this.frame,this.previous,v,this.lastGround)
        if (ground) {
          this.release('walk')
          p.copy(ground)
          contact.grounded=true
        } else this.wake()
      }
    }
  }

  // Walk round a standing shantak, never through it.
  private flank() {
    const {position:p,velocity:v}=this
    for (const bird of this.vehicles) {
      if (bird.kind!=='shantak' || bird===this.vehicle || bird.frame!==this.frame || Math.abs(bird.position.y-p.y)>5) continue
      const s=Math.sin(bird.yaw), c=Math.cos(bird.yaw), dx=p.x-bird.position.x, dz=p.z-bird.position.z
      const along=MathUtils.clamp(dx*s+dz*c,-flank.half,flank.half)
      const x=dx-along*s, z=dz-along*c, d=Math.hypot(x,z), inward=-(v.x*x+v.z*z)/d
      if (d>0 && d<flank.radius && inward>0) {
        v.x+=inward*x/d
        v.z+=inward*z/d
      }
    }
  }

  private shantaks() {
    const riding=this.vehicle?.mode==='flying' && this.gesture==='ride'
    this.spread=MathUtils.damp(this.spread,Number(riding),4,dt)
    if (this.frame!=='surface') return
    const x=this.position.x-cairn[0], z=this.position.z-cairn[2]
    if (this.rush<0) {
      // Awake on the open plain, not yet behind the quarry's wall.
      if (z>=1240 || z<=-1700 || x>=(z>860 ? 60 : 1800) || x<=-3800) return
      this.world.events.emit('sound',{site:'sentinels',name:'wing-rush'})
      this.rush=0
    }
    const t=this.rush
    const name=!t ? 'wing-rush' : t<2 && t+dt>=2 ? 'phosphorescence' : t<7 && t+dt>=7 ? 'flight' : ''
    if (name) this.world.events.emit('event',{site:'sentinels',name})
    this.rush+=dt
  }

  step(c: Controls) {
    this.time += dt
    if (this.breaking) {
      this.breaking.tick++
      this.breakDream()
      c.consume()
      return
    }
    const {waveTime}=this.world.contact.terrain
    if(waveTime) waveTime.value=this.time
    this.pitch = MathUtils.clamp(this.pitch+c.pitch,-1.43,1.43)
    if (c.wake && this.mode!=='waking') this.wake()
    if (c.unstick) this.unstick()
    this.aft=Math.max(0,this.aft-dt*pace.walk)
    if (this.mode==='free' && !this.settings.travel.free && !this.journey) this.leaveFlight()
    if (this.shore) {
      this.fade = Math.min(1,this.fade+dt*2)
      if (this.fade===1) {
        if (this.vehicle?.mode==='aboard') {
          this.vehicle.position.copy(this.shore)
          this.passenger(this.vehicle)
          if (this.harbour) this.plot(this.harbour)
          this.gesture='rail'
        } else {
          this.position.copy(this.shore)
          this.world.contact.grounded=this.mode!=='flying'
          this.gesture=this.vehicle ? 'ride' : 'idle'
          if (!this.vehicle) this.alight()
        }
        this.shore = undefined
      }
      c.consume()
      return
    }
    if (this.mode!=='waking' && !this.flight?.returning) {
      this.fade = Math.max(0,this.fade-dt*2)
      if (!this.fade) this.dark=false
    }
    if (this.homeward.step(this,dt)) {
      c.consume()
      return
    }
    if (c.depart) this.depart()
    if (this.mode==='waking') this.waking()
    else if (this.journey) this.traverse(this.journey,c)
    else if (this.blend) this.transfer()
    else {
      if (this.settings.travel.free) {
        if (this.mode!=='free') this.release('free')
      } else if (!this.vehicle) this.mode = c.sprint ? 'run' : 'walk'
      if (c.act && this.mode!=='free') this.interact()
      if (!this.blend) this.steer(c)
      if (this.mode==='walk' || this.mode==='run') this.cross()
    }
    this.ride.step(this,dt)
    this.brink.step(this,dt)
    this.shantaks()
    this.returnCarriers()
    this.world.visit?.(this.frame,this.position)
    if (!this.breaking && this.fade<1) this.yaw += c.yaw
    if (this.vehicle && !this.flight) this.stride += dt*this.speed*3.28
    c.consume()
  }

  dispose() {
    this.harbour = ''
    this.journey?.release()
    this.gateRelease?.()
  }

  get destination() {
    const j=this.journey
    return j?.route.mode==='aboard' ? (j.reverse ? j.route.from : j.route.to).site : this.harbour
  }

  get sailing() {
    return this.mode==='aboard' && this.authority==='player' && !this.settings.travel.free
  }

  private cruise?:ReturnType<typeof sailingSpeed>
  private chart?:ReturnType<typeof soundings>
  private times?:{from:Vector3;estimate:ReturnType<typeof sailingTimes>}
  soundings() {
    return this.chart??=soundings(this.world.contact.terrain)
  }

  destinations(visited:Set<string>) {
    if (!this.sailing) return []
    const ship=this.vehicle!, {position}=ship, {x,z}=position
    const here=nearDock(x,z)?.dock.id
    // Asked again at every press of H: kept until the ship has moved on.
    if(!this.times || this.times.from.distanceToSquared(position)>40**2) this.times={from:position.clone(),
      estimate:sailingTimes(this.world.contact.terrain,this.soundings(),position.clone())}
    const {estimate}=this.times
    const list=harbours.filter(id=>id!==here).map(id=>{
      const dock=docks.get(id)!
      const distance=Math.hypot(x-dock.x,z-dock.z)
      const known=!!locations.get(id)!.scene || visited.has(id)
      return {id,distance,known,seconds:estimate(ship.home!==id && dock.visitor ? dock.visitor : dock.home),passage:false}
    }).sort((a,b)=>Number(b.known)-Number(a.known) || a.distance-b.distance)
    const path=this.passage()
    if (path?.route.mode==='aboard' && !path.reverse) {
      let seconds=0
      for (const segment of path.route.segments)
        for (let i=0;i<100;i++) seconds+=segment.length/100/segment.speed((i+.5)/100)
      list.unshift({id:path.route.to.site,distance:0,known:true,seconds,passage:true})
    }
    return list
  }

  nextHarbour(visited:Set<string>,current:string,step:number) {
    const options=this.destinations(visited)
    const index=current ? options.findIndex(h=>h.id===current) : step>0 ? -1 : 0
    return options[MathUtils.euclideanModulo(index+step,options.length)]
  }
}
