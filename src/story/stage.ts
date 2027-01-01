import { MathUtils } from 'three'
import { Ride } from '../creatures/yak/ride.ts'
import { Brink } from '../regions/giant-quarry/brink.ts'
import type { Passage } from '../routes/path.ts'
import type { Simulation } from '../travel/simulation.ts'
import type { Vehicle } from '../travel/vehicles.ts'
import type { Chapter } from './chapters.ts'

export function aim({at,look,pitch}:Chapter) {
  const x=look[0]-at[0],y=look[1]-at[1],z=look[2]-at[2]
  return {yaw:Math.atan2(-x,-z),pitch:pitch??MathUtils.clamp(Math.atan2(y,Math.hypot(x,z)),-.4,.4)}
}

// How far along a passage the given time brings it.
function reach(route:Passage,seconds:number) {
  let metres=0
  for(let t=0;t<seconds && metres<route.length;t+=.5) {
    const part=route.segments.findLast(s=>s.start<=metres)!
    metres+=part.speed((metres-part.start)/part.length)*.5
  }
  return Math.min(metres,route.length)
}

// Takes a passage up in the middle, as if the traveller had been on it all along.
function cast(sim:Simulation,{route:id,seconds}:NonNullable<Chapter['passage']>,v?:Vehicle) {
  const route=sim.world.routes.find(r=>r.id===id)!
  const diving=route.mode==='dive'
  if(v && route.mode==='flying') {
    sim.vehicle=v
    sim.mode=v.mode
  }
  sim.depart({kind:'passage',route,reverse:false,distance:0,
    ship:route.mode==='aboard' ? v : undefined,diving:diving ? v : undefined})
  const j=sim.journey!
  j.distance=reach(route,seconds)
  j.sample()
  j.speed=j.segment.speed(j.fraction)
  sim.frame=j.segment.frame
  sim.position.copy(j.position)
  sim.facing=sim.yaw=j.heading
  sim.pitch=0
  if(!v || diving) return
  v.frame=sim.frame
  v.yaw=j.heading
  v.position.copy(j.position).y-=route.mode==='aboard' ? 2 : v.seat
}

// Sets the scene of a chapter, whatever went before.
export function stage(sim:Simulation,c:Chapter) {
  const {yaw,pitch}=aim(c)
  sim.relocate(c.frame,c.at,yaw,pitch)
  for(const v of sim.vehicles) {
    v.frame='surface'
    v.position.copy(v.station)
    v.yaw=v.stationYaw
  }
  sim.ride=new Ride(sim.vehicles)
  sim.brink=new Brink()
  sim.rush=-1
  sim.fade=0
  sim.dark=sim.morning=false
  sim.gesture='idle'
  if(c.mount) {
    const m=sim.vehicles.find(v=>v.id===c.mount!.id)!
    m.position.set(...c.mount.at)
    m.yaw=c.mount.yaw
  }
  const v=c.vehicle ? sim.vehicles.find(v=>v.id===c.vehicle)! : undefined
  if(c.passage) cast(sim,c.passage,v)
  else if(v) {
    sim.vehicle=v
    sim.mode=v.mode
    v.frame=c.frame
    v.yaw=yaw
    v.position.copy(sim.position).y-=v.seat
  }
}
