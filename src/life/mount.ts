import { Group, Vector3 } from 'three'
import type { RenderPose } from '../app/pose.ts'
import type { SiteDef } from '../core/site.ts'
import type { Resources } from '../render/resources.ts'
import { life } from '../render/extensions/life.ts'
import type { Ride } from '../creatures/yak/ride.ts'
import { height, origin } from '../regions/onyx-path/track.ts'
import type { Vehicle } from '../travel/vehicles.ts'
import { actor, type Actor } from './motion.ts'

export const actions=new WeakMap<Vehicle,(body:Actor)=>void>()

type Mount='zebra'|'yak'|'camel'

export async function stock(gpu:Resources,site:SiteDef,pose:RenderPose,kind:Mount,v:Vehicle,ride:Ride) {
  const family=kind==='zebra' ? 'zebra' : 'camel'
  const root=new Group(), saddle=new Vector3(), next=new Vector3()
  let b:Actor
  const dispose=await life(gpu).add(site,family,models=>{
    b=actor(models[kind],family)
    return [{body:b,move(){
      b.visible=root.visible && !(v===ride.animal && ride.phase==='gone')
      b.frame=v.frame
      actions.get(v)?.(b)
    }}]
  })
  root.name=kind
  function animate(time:number,speed:number) {
    const p=pose.vehicle===v ? pose.mount : v.position
    b.x=p.x
    b.y=p.y
    b.z=p.z
    b.yaw=(pose.vehicle===v ? pose.yaw : v.yaw)+Math.PI
    b.action=speed<.2 ? 'stand' : kind==='yak' && speed>3 ? 'bolt' :
      kind!=='zebra' || speed<2.5 ? 'walk' : speed<7 ? 'trot' : 'gallop'
    b.seconds=time
    b.pitch=0
    if(v===ride.animal && (ride.leading || ride.fleeing)) {
      const z=p.z-origin[2], dz=Math.cos(v.yaw)
      b.pitch=Math.atan((height(z+dz)-height(z-dz))*.5)
      b.action=ride.motion
      b.seconds=ride.time
      return
    }
    const clip=b.model.clips[b.action]
    const f=time%clip.seconds/clip.seconds*clip.length, j=Math.floor(f)
    saddle.fromArray(clip.seat[j]).lerp(next.fromArray(clip.seat[(j+1)%clip.length]),f-j)
    // GLB +Z faces travel -Z. The ride clip's origin is on the seat.
    saddle.x=-saddle.x
    saddle.z=-saddle.z
  }
  return {root,saddle,animate,dispose}
}
