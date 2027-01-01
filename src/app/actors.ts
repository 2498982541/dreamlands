import { seat } from '../creatures/shantak/clip.ts'
import { Group, MathUtils, Vector3, type Scene } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { interiors } from '../routes/interiors.ts'
import type { FrameId } from '../core/frames.ts'
import type { SiteDef } from '../core/site.ts'
import type { Resources } from '../render/resources.ts'
import type { FrameUniforms } from '../render/uniforms.ts'
import { scenery } from '../routes/scenery.ts'
import { sky } from '../routes/sky.ts'
import { groundCover } from '../flora/cover.ts'
import { planting } from '../life/ground.ts'
import { footing } from '../creatures/dreamer/floor.ts'
import { mounts } from '../creatures/mounts.ts'
import { harbourLife } from '../life/harbours.ts'
import { life } from '../render/extensions/life.ts'
import type { createWorld } from '../terrain/index.ts'
import { gaunt } from '../travel/models.ts'
import { release, Shapes, upload } from '../travel/shapes.ts'
import type { Simulation } from '../travel/simulation.ts'
import type { dreamer } from '../travel/dreamer.ts'
import type { RenderPose } from './pose.ts'
import { painted } from '../vehicles/paint.ts'
import { harbours } from '../vehicles/harbours.ts'
import { sites } from '../stream/registry.ts'
import { seaAir } from '../routes/celephais-serannian/weather.ts'

function hall(name: string,half: number,h: number,length: number) {
  const s = new Shapes()
  for (const side of [-1,1]) {
    const x = side*half
    s.grid(1,1,0x685063,(u,v) => [x,h*v,-length*u])
    s.grid(1,1,0x363042,(u,v) => [x*u,h+(1-u)*.4*half,-length*v])
    for (const z of [0,-length]) {
      s.rod(0x54445a,[x,0,z],[x,h,z],.5,.4)
      s.rod(0xd5a662,[x,h,z],[0,h+.4*half,z],.28)
      s.oval(0xffcb61,[x-side*.56,2.1,z],[.23,.48,.23])
    }
  }
  return s.mesh(name)
}

function portal() {
  const s = new Shapes()
  s.oval(0x605870,[0,-.36,0],[9,.36,9],28)
  for (const side of [-1,1]) {
    const x = side*3.5
    s.rod(0x53435c,[x,0,0],[x,6.2,0],.51,.38,8)
    s.rod(0xc6954e,[x,5.92,0],[x,6.25,0],.67,.53)
    s.oval(0xffc362,[x,6.49,0],[.32,.57,.32])
  }
  return s.mesh('landing')
}

export async function actors(scene: Scene,gpu: Resources,site: SiteDef,sim: Simulation,pose: RenderPose,
  hero: ReturnType<typeof dreamer>,restoring:boolean) {
  const terrain=sim.world.contact.terrain as Awaited<ReturnType<typeof createWorld>>
  const floor=footing(sim,pose,terrain)
  const {fields,buildings}=planting(terrain,Object.values(sites).filter(s=>!s.id.startsWith('_')))
  const animals=new Group()
  let vehicles:Awaited<ReturnType<typeof mounts>>['rigs']=[]
  let residents:Promise<()=>void>|undefined
  async function populate() {
    const [fleet,remove]=await Promise.all([mounts(gpu,site,sim,pose),harbourLife(gpu,site,sim)])
    for (const [i,v] of fleet.rigs.entries()) if (v && sim.vehicles[i].kind!=='shantak') animals.add(v.root)
    await upload(animals,gpu,site,painted())
    for (const rig of fleet.rigs) if (rig && !rig.root.parent) animals.add(rig.root)
    vehicles=fleet.rigs
    return ()=>{ fleet.dispose(); remove() }
  }
  const [removeCover]=await Promise.all([
    groundCover(gpu,scene,site,fields,buildings,sim.position.toArray(),sim.frame),
    restoring && (residents=populate()),
  ])
  sim.world.contact.fend=removeCover.fend
  const wings=gaunt(), atmosphere=sky()
  life(gpu).watch(pose.position,sim.world.contact.bodies)
  const root = new Group()
  const ships = harbours(root,sim,pose,hero.root)
  const portals: { frame: FrameId; pos: Vector3; model: ReturnType<typeof portal> }[] = []
  const doors = interiors(sim.world.find)
  for (const [name,door] of Object.entries(doors)) {
    const pos = new Vector3(...door.entry)
    const model = hall(name,door.width,door.height,door.entry[2]-door.exit[2])
    portals.push({ frame:door.frame,pos,model })
    root.add(model)
  }
  const paths = sim.world.routes.map(route => {
    const model = scenery(route)
    root.add(model)
    for (const pose of [route.segments[0].entry,route.segments.at(-1)!.exit]) {
      const entry = pose===route.segments[0].entry
      const frame = entry ? route.from.frame : route.to.frame
      const pos = new Vector3(...pose.position)
      if (entry && (route.mode==='aboard' || route.mode==='dive' || route.id==='night-gaunts')) continue
      // The quay of the sky and the slab in the wood are built.
      if (!entry && (route.to.site==='serannian' || route.to.site==='enchanted-wood')) continue
      // The bird hangs over the gulf. Whoever leaves its back leaps.
      // The marble terrace is its own end of the leap.
      if (frame==='void' || frame==='sunset') continue
      if (route.mode==='flying') pos.y -= seat
      if (portals.some(other => other.frame===frame && other.pos.distanceTo(pos)<1)) continue
      const marker = portal()
      marker.name = (entry ? route.from : route.to).name
      marker.rotation.y = Math.atan2(-pose.forward[0],-pose.forward[2])
      portals.push({ frame,pos,model:marker })
      root.add(marker)
    }
    return { route,model }
  })
  for (const { pos,model,frame } of portals) {
    sim.world.contact.solids.push({
      frame,origin:pos.toArray(),yaw:model.rotation.y,radius:25,colliders:[new MeshBVH(model.geometry)],
    })
  }
  root.add(wings.root)
  await Promise.all([upload(root,gpu,site,painted()),upload(hero.root,gpu,site,hero.factory),
    upload(atmosphere.dome,gpu,site,atmosphere.factory)])
  root.add(hero.root,atmosphere.dome,animals)
  scene.add(root)

  const deck = new Vector3(), previous=pose.position.clone()
  let paced=0
  function update(eye: Vector3,u: FrameUniforms) {
    const { journey:j,frame } = sim
    const { position:p,time:t } = pose
    if (frame==='surface' || frame==='threshold' && Math.hypot(p.x,p.z-300)>9) residents??=populate()
    const route = j?.active ? j.route : undefined
    hero.root.position.copy(p).sub(eye)
    hero.root.rotation.set(0,pose.facing,pose.bank*.35,'YXZ')
    const dx=p.x-previous.x, dz=p.z-previous.z
    const distance=Math.hypot(dx,dz)
    const air=sim.mode==='free' && !j
    const action=air ? 'glide' : sim.gesture
    const walking=action==='idle' || action==='walk' || action==='run' || action.startsWith('land')
    const passenger=j?.deck
    const metres=passenger ? (passenger.stride-paced)/3.28 : action==='climb' ? p.y-previous.y : distance*(j && j.speed<0 ? -1 : 1)
    const speed=passenger ? passenger.speed : sim.speed
    const cycle=action==='walk' || action==='run' ? pose.stride/(2*Math.PI) : sim.clipTime+t-sim.time
    const seated=hero.animate(action,t,Math.abs(metres)<2 ? metres : 0,speed,sim.wind,sim.wakeTime,
      walking && !passenger ? floor : undefined,passenger || action==='climb' ? undefined : cycle)
    paced=passenger?.stride ?? 0
    previous.copy(p)
    ships.update(eye)
    const foot=hero.root.position
    u.uDreamer.value.set(foot.x,foot.y,foot.z,+(walking || !!passenger))
    for (let i=0; i<vehicles.length; i++) {
      const v = sim.vehicles[i], rig = vehicles[i]
      if (!rig) continue
      const moving = v===sim.vehicle
      rig.root.visible = v.frame===frame && (moving || !route && v.position.distanceTo(eye)<520)
      if (!rig.root.visible) continue
      rig.root.position.copy(moving ? pose.mount : v.position).sub(eye)
      const pitch = moving && j ? Math.asin(MathUtils.clamp(j.direction.y,-1,1))*.2 : 0
      rig.root.rotation.set(pitch,moving ? pose.yaw : v.yaw,moving ? pose.bank : 0,'YXZ')
      rig.animate(t,moving ? sim.speed : 0,pose.stride)
      if(moving && rig.saddle && seated) {
        deck.copy(rig.saddle).applyQuaternion(rig.root.quaternion).add(rig.root.position)
        hero.root.position.lerp(deck,seated)
        hero.root.quaternion.slerp(rig.root.quaternion,seated)
      }
    }
    wings.root.visible = route?.id==='night-gaunts'
    if (wings.root.visible) {
      const f = j!.progress
      wings.root.position.copy(hero.root.position)
      wings.root.position.y += 7*(1-MathUtils.smoothstep(f,0,.002))+31*MathUtils.smoothstep(f,.96,.992)
      wings.root.rotation.y = pose.facing
      wings.animate(t)
    }
    for (const { model,pos,frame:layer } of portals) {
      model.visible = frame===layer && pos.distanceToSquared(eye)<1800**2 &&
        (!route || route.id==='cats' || route.id==='koth' || route.mode==='walk' && pos.distanceToSquared(p)<30**2)
      if (model.visible) model.position.copy(pos).sub(eye)
    }
    for (const item of paths) {
      item.model.visible = item.route===route && !(route.id==='cats' && frame==='moon')
      if (item.model.visible) item.model.position.copy(eye).add(j!.segment.offset).negate()
    }
    atmosphere.dome.visible = !!route && !j?.deck
    if (j?.active && !j.deck) atmosphere.set(u,j)
    if (frame==='surface') seaAir(u,!!j?.deck)
    hero.styles.copy(u.uRealm.value)
  }

  return { update,doors,hero:hero.root,animals,populate:()=>residents??=populate(),async dispose() {
    removeCover()
    if (residents) (await residents)()
    release(root)
  } }
}
