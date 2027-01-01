import { Euler, MathUtils, Vector3 } from 'three'
import type { startGame } from '../app/game.ts'
import { Journey } from '../travel/journey.ts'
import { dt } from '../travel/simulation.ts'
import { gangway } from '../vehicles/galley.ts'
import { degrees, type Shot, type track } from './shots.ts'

export type Game=Awaited<ReturnType<typeof startGame>>
export async function action(s:Shot,game:Game,path:ReturnType<typeof track>) {
  const {sim,models,pose}=game, actor=s.traveller
  models.hero.visible=!!actor
  await models.populate()
  models.animals.visible=s.animals!==false || !!actor
  const line=actor && 'at' in actor ? actor : undefined
  const start=line && path.point(line.at), end=line?.to && path.point(line.to)
  const span=(line?.end??s.seconds)-(line?.start??0)
  const length=end ? start!.distanceTo(end) : 0
  let j:Journey|undefined
  let first=0
  const samples:{distance:number; speed:number; heading:number}[]=[]
  if (actor && 'passage' in actor) {
    const route=sim.world.routes.find(r=>r.id===actor.passage)!
    j=sim.journey=new Journey(route,false,sim.world.residence,sim.world.events)
    await game.stream.ready()
    j.resuming=true
    if (!j.open()) throw Error('Cannot open '+route.id)
    sim.deck=j.deck
    sim.vehicle=sim.vehicles.find(v=>v.home===route.from.site && v.mode===route.mode)
    // Build once at game cadence. Every shutter sample can then seek independently.
    const mark=route.segments[actor.segment??0].start
    first=actor.from/dt
    while(j.distance<mark || samples.length<first+s.seconds/dt+2) {
      samples.push({distance:j.distance,speed:j.speed,heading:j.heading})
      if (j.distance<mark) first=samples.length+actor.from/dt
      j.advance(dt,1,false)
    }
    if (first<0) throw Error(s.id+' starts before departure')
  } else if (line?.ride) sim.vehicle=sim.vehicles.find(v=>v.kind===line.ride)!
  const v=sim.vehicle, attitude=new Euler()
  if (s.follow && !actor || s.follow==='ship' && v?.mode!=='aboard' || s.follow==='shantak' && v?.kind!=='shantak')
    throw Error(s.id+' missing subject')
  // The camera of a follow shot keeps the heading the subject had when the take began.
  let heading:number|undefined
  return (t:number)=>{
    // The shutter opens a little before the first frame; no clip has a pose before its start.
    sim.time=pose.time=Math.max(0,(s.elapsed??0)+t)
    sim.frame=path.frame
    if (j) {
      const at=Math.max(0,first+t/dt),i=Math.floor(at),a=samples[i],b=samples[i+1]
      j.distance=MathUtils.lerp(a.distance,b.distance,at-i)
      j.sample()
      j.speed=sim.speed=MathUtils.lerp(a.speed,b.speed,at-i)
      sim.facing=j.heading=MathUtils.lerp(a.heading,b.heading,at-i)
      sim.frame=j.segment.frame
      sim.velocity.copy(j.direction).multiplyScalar(j.speed)
      sim.position.copy(j.position)
      sim.gesture=j.route.mode==='walk'?'walk':'fall'
      sim.wind=j.wind
      sim.stride=j.distance*3.28
    } else if (line) {
      const u=MathUtils.clamp((t-(line.start??0))/span,0,1)
      sim.position.copy(start!)
      if (end) sim.position.lerp(end,u)
      sim.facing=line.yaw!==undefined ? degrees(line.yaw) : end ? Math.atan2(start!.x-end.x,start!.z-end.z) : 0
      sim.speed=u>0 && u<1 ? length/span : 0
      sim.gesture=sim.speed ? 'walk' : 'idle'
      sim.stride=u*length*3.28
    }
    if (v) {
      sim.mode=v.mode
      sim.spread=+(v.kind==='shantak')
      v.yaw=sim.facing
      v.frame=sim.frame
      v.position.copy(sim.position)
      if (v.mode==='aboard') {
        if (j) {
          const sky=j.deck ? 1-MathUtils.smoothstep(j.route.length-j.distance,0,104) :
            MathUtils.smoothstep(j.distance-j.route.segments[1].start,0,40)
          const afloat=j.deck ? 1-MathUtils.smoothstep(j.position.y,2,7) : +(j.distance<j.route.segments[1].start)
          const shift=j.deck ? -gangway(v.kind).offset*sky : 0
          const water=afloat ? game.terrain.water(sim.frame,v.position.x,v.position.z)!.level*afloat : 0
          v.position.add(new Vector3(Math.sin(v.yaw)*shift,water-2+(2-v.seat)*sky,Math.cos(v.yaw)*shift))
        }
        sim.gesture='rail'
      } else {
        if (j) v.position.y-=v.seat
        sim.gesture='ride'
      }
      pose.mount.copy(v.position)
      pose.yaw=v.yaw
      pose.pitch=sim.shipPitch
      sim.position.set(0,v.seat,0).applyEuler(attitude.set(pose.pitch,v.yaw,0,'YXZ')).add(v.position)
    }
    pose.position.copy(sim.position)
    pose.facing=sim.facing
    pose.stride=sim.stride
    pose.vehicle=v
    pose.journey=j
    if (j) pose.offset.copy(j.segment.offset)
    heading??=sim.facing
    const camera=path.camera(Math.max(0,t),s.follow && s.follow!=='traveller' ? pose.mount : pose.position,heading)
    if (!actor) pose.position.copy(sim.position.copy(camera.eye))
    return {...camera,frame:sim.frame}
  }
}
