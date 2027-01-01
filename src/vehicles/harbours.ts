import { Group, MathUtils, Vector3, type Object3D } from 'three'
import type { RenderPose } from '../app/pose.ts'
import { localToFrame } from '../core/coordinates.ts'
import type { Vec3 } from '../core/frames.ts'
import { berths } from '../regions/celephais/life.ts'
import { port } from '../regions/celephais/plan.ts'
import { docks } from '../terrain/decks.ts'
import type { Simulation } from '../travel/simulation.ts'
import { boat, kinds, type Boat } from './boats.ts'
import { galley, gangway } from './galley.ts'
import { seaMotion } from './water.ts'

const trade:Record<string,Boat[]> = {
  inganok:['merchant','fishing'], 'dylath-leen':['merchant','tender'], baharna:['merchant','shallop'],
  thran:['skiff','tender'], hlanith:['merchant','fishing'], sarkomand:['skiff'],
  xura:[], 'nameless-rock':[], 'ilek-vad':['merchant','shallop'], 'lelag-leng':['tender'], 'sona-nyl':['shallop','fishing'],
}

function moorings(root:Group,sim:Simulation) {
  // No two harbours share the near field. Reuse the five hulls along the coast.
  const models=kinds.map(boat)
  root.add(...models)
  const craft:{model:Group; position:Vector3; yaw:number}[]=[]
  function moor(kind:Boat,point:Vec3,yaw:number) {
    craft.push({model:models[kinds.indexOf(kind)],position:new Vector3(...point),yaw})
  }
  berths.forEach((p,i)=>moor(kinds[i],localToFrame(port,p),port.yaw+.12*Math.sin(i*6.3)))
  const {terrain}=sim.world.contact
  for (const {id,point,yaw,anchorage} of docks.values()) {
    if(id==='celephais') continue
    // Clear of the galley at anchor and of the view along the berth.
    const taken=[anchorage,point(0,38.5),point(0,-38.5)]
    for(const [i,kind] of (trade[id] ?? ['fishing','skiff']).entries()) {
      const side=i ? 1 : -1
      const spot=[[-28,48],[-45,64],[-28,-48],[-45,-64],[-70,40],[-70,-40]].map(([out,across])=>point(out,side*across))
        .find(([x,,z])=>(terrain.water('surface',x,z)?.depth ?? 0)>=2 && taken.every(([a,,b])=>Math.hypot(a-x,b-z)>28))
      if(!spot) continue
      taken.push(spot)
      const [x,,z]=spot
      moor(kind,[x,terrain.water('surface',x,z)!.level,z],yaw+side*.19)
    }
  }
  return (eye:Vector3,t:number)=>{
    for(let i=0;i<models.length;i++) models[i].visible=false
    if(sim.frame!=='surface') return
    for(let i=0;i<craft.length;i++){
      const {model,position,yaw}=craft[i]
      if(position.distanceToSquared(eye)>325**2) continue
      model.visible=true
      model.position.copy(position).sub(eye).y=terrain.water('surface',position.x,position.z)!.level-eye.y
      model.rotation.set(.024*Math.sin(t+i),yaw+.12*Math.sin(.27*t+i),.058*Math.cos(.88*t+i),'YXZ')
    }
  }
}

export function harbours(root:Group,sim:Simulation,pose:RenderPose,hero:Object3D) {
  // Ports are farther apart than the draw radius. A vessel can enter one
  // occupied berth while the local carrier swings round to the next.
  const gold=[galley(false),galley(false)], black=galley(true)
  const foam=seaMotion(), boats=moorings(root,sim)
  root.add(foam.mesh,black.root,gold[0].root,gold[1].root)
  function update(eye:Vector3) {
    const {time:t}=pose
    boats(eye,t)
    let slot=0
    gold[0].root.visible=gold[1].root.visible=black.root.visible=foam.mesh.visible=false
    if (sim.vehicle?.mode!=='aboard' || sim.frame!=='surface') foam.clear()
    for(let i=0;i<sim.vehicles.length;i++) {
      const v=sim.vehicles[i]
      if(v.mode!=='aboard' || v.frame!==sim.frame) continue
      const moving=v===sim.vehicle
      if(!moving && v.position.distanceToSquared(eye)>390**2) continue
      const dark=v.kind==='black', rig=dark?black:gold[slot++]
      const model=rig.root
      const yaw=moving?pose.yaw:v.yaw
      model.visible=true
      model.position.copy(moving?pose.mount:v.position).sub(eye)
      if(!moving && v.frame==='surface' && v.position.y<2) model.position.y=sim.world.contact.terrain.water(v.frame,v.position.x,v.position.z)!.level-eye.y
      model.rotation.set(moving?pose.pitch:0,yaw,moving?pose.bank:0,'YXZ')
      rig.ship.position.z=gangway(v.kind).offset
      rig.animate(t,moving?MathUtils.smoothstep(sim.speed,0,6)*(1-MathUtils.smoothstep(pose.mount.y,0,6)):0)
      if(!moving || sim.authority==='boarding') continue
      hero.rotation.set(pose.pitch,pose.facing,pose.bank,'YXZ')
      if(sim.frame!=='surface') continue
      const j=sim.journey, run=j?.deck ? j.distance-j.route.segments[1].start : -500
      foam.update(pose.mount.x,pose.mount.y,pose.mount.z,yaw,t,sim.speed,gangway(v.kind).hull,run)
      foam.mesh.position.copy(model.position)
    }
  }
  return { update }
}
